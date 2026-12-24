import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const failures = [];
const htmlFiles = fs.readdirSync(root).filter(name => name.endsWith(".html"));

for (const file of htmlFiles) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  const scripts = [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  scripts.forEach((match, index) => {
    const attributes = match[1].toLowerCase();
    const code = match[2].trim();
    if (!code || /\bsrc\s*=/.test(attributes)) return;
    if (/application\/(ld\+json|json)/.test(attributes)) return;
    try {
      new Function(code);
    } catch (error) {
      failures.push(file + " inline script " + (index + 1) + ": " + error.message);
    }
  });
}

if (failures.length) {
  console.error("Inline JavaScript syntax errors:");
  failures.forEach(error => console.error(" - " + error));
  process.exitCode = 1;
} else {
  console.log("Inline JavaScript syntax passed for " + htmlFiles.length + " HTML pages.");
}
