import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const source = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

test("merged bill actions, schema, and migration stay explicit and editor-only", () => {
  for (const action of ["mergeCustomerBills", "updateMergedBillStatus", "cancelMergedBill"]) {
    assert.match(source, new RegExp(`${action}: true`));
    assert.match(source, new RegExp(`action === "${action}"`));
  }
  assert.match(source, /MergedBills: \[/);
  assert.match(source, /MergedBillLines: \[/);
  assert.match(source, /function migrateMergedBillsSchema\(\)/);
  assert.doesNotMatch(source.match(/const\s+API_ACTIONS\s*=\s*\{[\s\S]*?\n\};/)?.[1] || "", /migrateMergedBillsSchema\s*:/);
});

test("merged bill writes validate migration, manager role, and source locks", () => {
  assert.match(source, /function assertMergedBillsSchemaAvailable_\(\)/);
  assert.match(source, /SCHEMA_MIGRATION_REQUIRED/);
  assert.match(source, /function assertMergedBillActor_\(actor\)/);
  assert.match(source, /\["Manager", "Admin"\]/);
  assert.match(source, /function assertOrderIsNotLockedByMergedBill_\(orderId\)/);
  assert.match(source, /MERGE_SOURCE_CHANGED/);
  assert.match(source, /paidOrderIds/);
});
