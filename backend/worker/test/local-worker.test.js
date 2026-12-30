import test from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";

const wrangler = "node_modules/.bin/wrangler";
const port = 8791;
const base = `http://127.0.0.1:${port}`;

test("Worker runs in workerd with local D1 binding and migration", async () => {
  execFileSync(wrangler, ["d1", "migrations", "apply", "eme-local", "--local"], {
    stdio: "pipe",
    env: process.env,
  });

  const child = spawn(wrangler, [
    "dev", "--local", "--ip", "127.0.0.1", "--port", String(port),
    "--inspector-port", "0",
    "--var", "RATE_LIMIT_KEY_SECRET:local-only-test-secret-for-worker-integration-2026",
  ], { stdio: ["ignore", "pipe", "pipe"], env: process.env });

  let stdout = "";
  let stderr = "";
  child.stdout?.on("data", (chunk) => { stdout += chunk.toString(); });
  child.stderr?.on("data", (chunk) => { stderr += chunk.toString(); });

  try {
    let ready = false;
    for (let i = 0; i < 40; i += 1) {
      if (child.exitCode !== null) throw new Error(`Wrangler exited before becoming ready (code ${child.exitCode}).\\n${stdout}\\n${stderr}`);
      try {
        const response = await fetch(`${base}/health`);
        if (response.status === 200) {
          const body = await response.json();
          assert.equal(body.status, "ok");
          ready = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    assert.equal(ready, true, `Local Worker did not start in time.\\n${stdout}\\n${stderr}`);

    const protectedResponse = await fetch(`${base}/api/me`, {
      headers: { "CF-Connecting-IP": "127.0.0.1" },
    });
    assert.equal(protectedResponse.status, 401);

    const preflight = await fetch(`${base}/api/me`, {
      method: "OPTIONS",
      headers: { Origin: "https://evil.example" },
    });
    assert.equal(preflight.status, 403);
  } finally {
    child.kill("SIGTERM");
  }
});
