#!/usr/bin/env python3
"""Validate the EME D1 migration against SQLite using synthetic test data."""
import sqlite3
from pathlib import Path

migration = Path("migrations/0001_initial.sql")
if not migration.is_file():
    raise SystemExit("Missing migrations/0001_initial.sql")

db = sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys = ON")
db.executescript(migration.read_text(encoding="utf-8"))

expected = {"learner_profiles", "lesson_progress", "bookmarks", "assessment_attempts"}
actual = {row[0] for row in db.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
)}
assert expected <= actual, f"Missing tables: {expected - actual}"

indexes = {row[0] for row in db.execute(
    "SELECT name FROM sqlite_master WHERE type='index'"
)}
expected_indexes = {
    "idx_lesson_progress_user_updated",
    "idx_bookmarks_user_created",
    "idx_assessment_attempts_user_submitted",
}
assert expected_indexes <= indexes, f"Missing indexes: {expected_indexes - indexes}"

db.execute(
    "INSERT INTO learner_profiles VALUES (?, ?, ?, ?, ?)",
    ("synthetic-alice", "Alice", "en", "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z"),
)
db.execute(
    "INSERT INTO lesson_progress VALUES (?, ?, ?, ?, ?, ?, ?)",
    ("p1", "synthetic-alice", "motor-basics", "completed",
     "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z"),
)
db.execute(
    "INSERT INTO bookmarks VALUES (?, ?, ?, ?)",
    ("b1", "synthetic-alice", "motor-basics", "2026-01-01T00:00:00Z"),
)
db.execute(
    "INSERT INTO assessment_attempts VALUES (?, ?, ?, ?, ?, ?)",
    ("a1", "synthetic-alice", "basic-electrical", 8, 10, "2026-01-01T00:00:00Z"),
)

def must_reject(sql, values, label):
    try:
        db.execute(sql, values)
    except sqlite3.IntegrityError:
        return
    raise AssertionError(f"Constraint failed to reject {label}")

must_reject(
    "INSERT INTO learner_profiles VALUES (?, ?, ?, ?, ?)",
    ("synthetic-bad", "Bad", "xx", "t", "t"), "unsupported language",
)
must_reject(
    "INSERT INTO lesson_progress VALUES (?, ?, ?, ?, ?, ?, ?)",
    ("p2", "synthetic-alice", "motor-basics", "completed", None, "t", "t"),
    "completed progress without completed_at",
)
must_reject(
    "INSERT INTO lesson_progress VALUES (?, ?, ?, ?, ?, ?, ?)",
    ("p3", "synthetic-alice", "motor-basics", "completed", "t", "t", "t"),
    "duplicate user/resource progress",
)
must_reject(
    "INSERT INTO bookmarks VALUES (?, ?, ?, ?)",
    ("b2", "synthetic-alice", "motor-basics", "t"),
    "duplicate user/resource bookmark",
)
must_reject(
    "INSERT INTO assessment_attempts VALUES (?, ?, ?, ?, ?, ?)",
    ("a2", "synthetic-alice", "bad-score", 11, 10, "t"),
    "score greater than total questions",
)
print("D1 migration checks passed: 4 tables, 3 indexes, valid inserts, and 5 constraint rejection tests.")
