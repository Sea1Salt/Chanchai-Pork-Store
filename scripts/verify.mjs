import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";

const nodeCommand = process.execPath;
const checks = [
  ["git", ["diff", "--check"]],
  [nodeCommand, ["--test"]],
  [nodeCommand, ["scripts/verify-contracts.mjs"]],
  [nodeCommand, ["scripts/verify-apps-script.mjs"]],
  [nodeCommand, ["scripts/verify-security.mjs"]],
  [nodeCommand, [path.join("node_modules", "vite", "bin", "vite.js"), "build"]],
];

for (const [command, args] of checks) {
  console.log(`\n> ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, { stdio: "inherit", shell: false });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}

console.log("\nAll Pork POS verification gates passed.");
