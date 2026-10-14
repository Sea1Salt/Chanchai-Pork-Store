import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  AUTH_DATA_ACTIONS,
  isReadDataAction,
  POS_ACTION_ROLES,
} from "../server/repositories/contract.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contract = JSON.parse(fs.readFileSync(path.join(root, "contracts/actions.json"), "utf8"));
const frontendApi = fs.readFileSync(path.join(root, "src/services/posApi.js"), "utf8");

const contractActions = Object.keys(contract.actions || {}).sort();
const serverActions = [...new Set([...AUTH_DATA_ACTIONS, ...Object.keys(POS_ACTION_ROLES)])].sort();
const frontendActions = [...frontendApi.matchAll(/request\(\s*["']([A-Za-z0-9]+)["']/g)]
  .map((match) => match[1])
  .sort();

assertSameSet("contract and server action registries", contractActions, serverActions);

const missingFrontendContracts = frontendActions.filter((action) => !contract.actions[action]);
if (missingFrontendContracts.length > 0) {
  fail(`Frontend uses unregistered actions: ${missingFrontendContracts.join(", ")}`);
}

for (const [action, roles] of Object.entries(POS_ACTION_ROLES)) {
  const contractRoles = contract.actions[action]?.roles || [];
  assertSameSet(`roles for ${action}`, [...roles].sort(), [...contractRoles].sort());
}

for (const action of contractActions) {
  const expectedReadOnly = Boolean(contract.actions[action].readOnly);
  if (isReadDataAction(action) !== expectedReadOnly) {
    fail(`Read/write classification differs for ${action}`);
  }
}

console.log(`Contract verification passed for ${contractActions.length} actions.`);

function assertSameSet(label, left, right) {
  if (JSON.stringify(left) === JSON.stringify(right)) return;
  const onlyLeft = left.filter((item) => !right.includes(item));
  const onlyRight = right.filter((item) => !left.includes(item));
  fail(`${label} differ. Only first: [${onlyLeft.join(", ")}]. Only second: [${onlyRight.join(", ")}].`);
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
