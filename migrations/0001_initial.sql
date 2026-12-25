-- EME D1 migration 0001: learner-owned learning records
-- Local prototype only; use synthetic data. Auth tables belong to the chosen auth library.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS learner_profiles (
 user_id TEXT PRIMARY KEY NOT NULL,
 display_name TEXT NOT NULL DEFAULT '' CHECK(length(display_name) <= 80),
 preferred_language TEXT NOT NULL DEFAULT 'en' CHECK(preferred_language IN ('en','om')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS lesson_progress (
 id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL,
 resource_key TEXT NOT NULL CHECK(length(resource_key) BETWEEN 1 AND 160),
 status TEXT NOT NULL CHECK(status IN ('not_started','in_progress','completed')),
 completed_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 UNIQUE(user_id, resource_key),
 CHECK((status='completed' AND completed_at IS NOT NULL) OR (status<>'completed' AND completed_at IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_updated ON lesson_progress(user_id, updated_at);
CREATE TABLE IF NOT EXISTS bookmarks (
 id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL,
 resource_key TEXT NOT NULL CHECK(length(resource_key) BETWEEN 1 AND 160),
 created_at TEXT NOT NULL, UNIQUE(user_id, resource_key)
);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_created ON bookmarks(user_id, created_at);
CREATE TABLE IF NOT EXISTS assessment_attempts (
 id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL,
 assessment_key TEXT NOT NULL CHECK(length(assessment_key) BETWEEN 1 AND 160),
 score INTEGER NOT NULL CHECK(score >= 0), total_questions INTEGER NOT NULL CHECK(total_questions > 0),
 submitted_at TEXT NOT NULL, CHECK(score <= total_questions)
);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user_submitted ON assessment_attempts(user_id, submitted_at);
