import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = fs.readFileSync(path.join(root, "apps-script/Code.gs"), "utf8");

new vm.Script(source, { filename: "apps-script/Code.gs" });

const apiActionsMatch = source.match(/const\s+API_ACTIONS\s*=\s*\{([\s\S]*?)\n\};/);
if (!apiActionsMatch) fail("API_ACTIONS was not found.");

const editorOnly = [
  "backupDatabase",
  "cleanupOrderLoadTestData",
  "cleanupReceivingLoadTestData",
  "cleanupTestData",
  "migrateCustomerCategorySchema",
  "migrateCustomerCustomProductsSchema",
  "migrateMergedBillsSchema",
  "migrateOrderPaymentsSchema",
  "migrateDatabase",
  "migratePorkReceiptsSchema",
  "migrateProductCategorySchema",
  "migrateSellerPins",
  "seedOrderLoadTestData",
  "seedReceivingLoadTestData",
  "setAppToken",
  "setPinPepper",
  "setupDatabase",
  "verifyCustomerCategorySchema",
  "verifyOrderLoadTestData",
  "verifyReceivingLoadTestData",
];

for (const action of editorOnly) {
  if (new RegExp(`^\\s*${action}\\s*:`, "m").test(apiActionsMatch[1])) {
    fail(`Editor-only function ${action} must not be exposed through API_ACTIONS.`);
  }
}

console.log("Apps Script syntax and maintenance-action boundary passed.");

function fail(message) {
  console.error(message);
  process.exit(1);
}
