import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
  .split("\0")
  .filter(Boolean);

const trackedEnvironmentFiles = tracked.filter((file) => /(^|\/)\.env(?:\.|$)/.test(file) && file !== ".env.example");
if (trackedEnvironmentFiles.length > 0) {
  fail(`Tracked environment files are not allowed: ${trackedEnvironmentFiles.join(", ")}`);
}

const publicFiles = [
  "index.html",
  "vite.config.js",
  ...walkTextFiles(path.join(root, "src")),
  ...walkTextFiles(path.join(root, "public")),
].map((file) => path.relative(root, file).replaceAll("\\", "/"));
const serverSecretNames = /GOOGLE_SCRIPT_TOKEN|SESSION_SECRET|PORK_POS_APP_TOKEN|PIN_PEPPER_PROPERTY/;

for (const file of publicFiles) {
  const absolute = path.join(root, file);
  if (!fs.existsSync(absolute) || fs.statSync(absolute).isDirectory()) continue;
  const contents = fs.readFileSync(absolute, "utf8");
  if (serverSecretNames.test(contents)) fail(`Server-only secret name appears in public code: ${file}`);
}

console.log(`Security boundary verification passed for ${publicFiles.length} public files.`);

function walkTextFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  const allowedExtensions = new Set([".css", ".html", ".js", ".jsx", ".json", ".md", ".ts", ".tsx"]);
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkTextFiles(absolute));
    else if (allowedExtensions.has(path.extname(entry.name).toLowerCase())) files.push(absolute);
  }
  return files;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
