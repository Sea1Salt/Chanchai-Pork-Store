import fs from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

function loadFunction(name) {
  const context = loadContext();
  return vm.runInContext(name, context);
}

function loadContext() {
  const context = vm.createContext({
    Utilities: {
      DigestAlgorithm: { SHA_256: "SHA_256" },
      Charset: { UTF_8: "UTF_8" },
      computeDigest(_algorithm, value) {
        return Array.from(createHash("sha256").update(String(value), "utf8").digest())
          .map((byte) => (byte > 127 ? byte - 256 : byte));
      },
    },
  });
  new vm.Script(source).runInContext(context);
  return context;
}

function createSheet(headers, rows = []) {
  const values = [headers.slice(), ...rows.map((row) => row.slice())];
  const writes = [];
  return {
    values,
    writes,
    getLastRow() { return values.length; },
    getLastColumn() { return values[0]?.length || 0; },
    getRange(row, column, rowCount = 1, columnCount = 1) {
      return {
        getValues() {
          return Array.from({ length: rowCount }, (_, rowOffset) =>
            Array.from({ length: columnCount }, (_, columnOffset) =>
              values[row - 1 + rowOffset]?.[column - 1 + columnOffset] ?? ""
            )
          );
        },
        setValue(value) {
          if (!values[row - 1]) values[row - 1] = [];
          values[row - 1][column - 1] = value;
          writes.push({ row, column, value });
        },
      };
    },
  };
}

test("customer category normalization collapses whitespace, enforces length, and neutralizes formulas", () => {
  const sanitizeCategory = loadFunction("sanitizeCustomerCategory_");
  assert.equal(sanitizeCategory("  ร้าน   กะเพรา\nเจ๊ยิ้ง  "), "ร้าน กะเพรา เจ๊ยิ้ง");
  assert.equal(sanitizeCategory("=IMPORTXML()"), "'=IMPORTXML()");
  assert.equal(sanitizeCategory(""), "");
  assert.equal(sanitizeCategory("ก".repeat(80)), "ก".repeat(80));
  assert.throws(
    () => sanitizeCategory("ก".repeat(81)),
    (error) => error.code === "TEXT_TOO_LONG"
  );
});

test("customer validation distinguishes omitted category from an explicit blank category", () => {
  const validateCustomer = loadFunction("validateCustomer_");
  const base = { id: "TST-C001", name: "ลูกค้าทดสอบ" };
  const omitted = validateCustomer(base);
  const blank = validateCustomer({ ...base, category: "   " });
  assert.equal(Object.prototype.hasOwnProperty.call(omitted, "category"), false);
  assert.equal(blank.category, "");
});

test("legacy customer rows are returned with an empty category", () => {
  const toPublicCustomer = loadFunction("toPublicCustomer_");
  assert.deepEqual(
    { ...toPublicCustomer({ id: "TST-C001", name: "ลูกค้าเดิม" }) },
    { id: "TST-C001", name: "ลูกค้าเดิม", category: "" }
  );
});

test("customer upsert preserves an existing category when an older client omits the field", () => {
  const context = loadContext();
  context.__sheet = {};
  context.__existing = [{ id: "TST-C001", category: "ร้านกะเพรา" }];
  context.__written = null;
  vm.runInContext(`
    withScriptLock_ = (callback) => callback();
    getSheet_ = () => __sheet;
    ensureSheetHeaders_ = () => {};
    readObjects_ = () => __existing;
    upsertRow_ = (sheetName, keyName, data) => {
      __written = { sheetName, keyName, data };
      return { ok: true, id: data.id };
    };
  `, context);

  const upsertCustomer = vm.runInContext("upsertCustomer_", context);
  const result = upsertCustomer({ customer: { id: "TST-C001", name: "ลูกค้าทดสอบ" } });
  assert.equal(context.__written.data.category, "ร้านกะเพรา");
  assert.equal(result.entityType, "Customers");
});

test("customer upsert stores an empty category for a new legacy-client customer", () => {
  const context = loadContext();
  context.__sheet = {};
  context.__existing = [];
  context.__written = null;
  vm.runInContext(`
    withScriptLock_ = (callback) => callback();
    getSheet_ = () => __sheet;
    ensureSheetHeaders_ = () => {};
    readObjects_ = () => __existing;
    upsertRow_ = (sheetName, keyName, data) => {
      __written = { sheetName, keyName, data };
      return { ok: true, id: data.id };
    };
  `, context);

  const upsertCustomer = vm.runInContext("upsertCustomer_", context);
  upsertCustomer({ customer: { id: "TST-C002", name: "ลูกค้าใหม่" } });
  assert.equal(context.__written.data.category, "");
});

test("customer upsert clears a category when an update explicitly sends blank", () => {
  const context = loadContext();
  context.__sheet = {};
  context.__existing = [{ id: "TST-C003", category: "ร้านหมูกระทะ" }];
  context.__written = null;
  vm.runInContext(`
    withScriptLock_ = (callback) => callback();
    getSheet_ = () => __sheet;
    ensureSheetHeaders_ = () => {};
    readObjects_ = () => __existing;
    upsertRow_ = (sheetName, keyName, data) => {
      __written = { sheetName, keyName, data };
      return { ok: true, id: data.id };
    };
  `, context);

  const upsertCustomer = vm.runInContext("upsertCustomer_", context);
  upsertCustomer({ customer: { id: "TST-C003", name: "ลูกค้าเดิม", category: "  " } });
  assert.equal(context.__written.data.category, "");
});

test("customer category migration appends only the category header and is idempotent", () => {
  const migrate = loadFunction("migrateCustomerCategorySchemaOnSheet_");
  const legacyHeaders = ["id", "name", "address", "note", "active", "customPrices", "savedProducts", "savedCustomProducts"];
  const originalRow = ["TST-C001", "ลูกค้า", "ที่อยู่", "note", true, "{}", "[]", "[]"];
  const sheet = createSheet(legacyHeaders, [originalRow]);

  const first = migrate(sheet);
  assert.equal(first.sheet, "Customers");
  assert.equal(first.rows, 1);
  assert.equal(first.rowsBefore, 1);
  assert.equal(first.rowsAfter, 1);
  assert.equal(first.changed, true);
  assert.equal(first.schemaBefore, "legacy");
  assert.equal(first.schemaAfter, "migrated");
  assert.equal(first.dataUnchanged, true);
  assert.match(first.fingerprintBefore, /^[a-f0-9]{64}$/);
  assert.equal(first.fingerprintAfter, first.fingerprintBefore);
  assert.deepEqual(sheet.writes, [{ row: 1, column: 9, value: "category" }]);
  assert.deepEqual(sheet.values[1], originalRow);

  const second = migrate(sheet);
  assert.equal(second.sheet, "Customers");
  assert.equal(second.rows, 1);
  assert.equal(second.rowsBefore, 1);
  assert.equal(second.rowsAfter, 1);
  assert.equal(second.changed, false);
  assert.equal(second.schemaBefore, "migrated");
  assert.equal(second.schemaAfter, "migrated");
  assert.equal(second.dataUnchanged, true);
  assert.equal(second.fingerprintBefore, first.fingerprintBefore);
  assert.equal(second.fingerprintAfter, first.fingerprintBefore);
  assert.equal(sheet.writes.length, 1);
});

test("customer category schema verification is read-only and fingerprints only legacy data columns", () => {
  const verify = loadFunction("verifyCustomerCategorySchemaOnSheet_");
  const legacyHeaders = ["id", "name", "address", "note", "active", "customPrices", "savedProducts", "savedCustomProducts"];
  const row = ["TST-C001", "ลูกค้า", "ที่อยู่", "note", true, "{}", "[]", "[]"];
  const legacySheet = createSheet(legacyHeaders, [row]);
  const legacy = verify(legacySheet);

  assert.equal(legacy.schema, "legacy");
  assert.equal(legacy.rows, 1);
  assert.equal(legacy.fingerprintAlgorithm, "SHA-256");
  assert.match(legacy.fingerprint, /^[a-f0-9]{64}$/);
  assert.deepEqual(legacySheet.writes, []);
  assert.equal(JSON.stringify({ ...legacy }).includes("ลูกค้า"), false);

  const migratedSheet = createSheet([...legacyHeaders, "category"], [[...row, "ร้านกะเพรา"]]);
  const migrated = verify(migratedSheet);
  assert.equal(migrated.schema, "migrated");
  assert.equal(migrated.rows, 1);
  assert.equal(migrated.fingerprint, legacy.fingerprint);
  assert.deepEqual(migratedSheet.writes, []);

  migratedSheet.values[1][1] = "ลูกค้าที่แก้ไข";
  assert.notEqual(verify(migratedSheet).fingerprint, migrated.fingerprint);
});

test("customer category migration stops when legacy customer data changes during migration", () => {
  const migrate = loadFunction("migrateCustomerCategorySchemaOnSheet_");
  const legacyHeaders = ["id", "name", "address", "note", "active", "customPrices", "savedProducts", "savedCustomProducts"];
  const sheet = createSheet(legacyHeaders, [["TST-C001", "ลูกค้า", "", "", true, "{}", "[]", "[]"]]);
  const originalGetRange = sheet.getRange.bind(sheet);
  sheet.getRange = (row, column, rowCount, columnCount) => {
    const range = originalGetRange(row, column, rowCount, columnCount);
    if (row === 1 && column === 9) {
      const originalSetValue = range.setValue.bind(range);
      range.setValue = (value) => {
        originalSetValue(value);
        sheet.values[1][1] = "ถูกแก้ระหว่าง migration";
      };
    }
    return range;
  };

  assert.throws(
    () => migrate(sheet),
    (error) => error.code === "MIGRATION_DATA_CHANGED"
  );
});

test("customer category migration rejects unexpected headers without writing", () => {
  const migrate = loadFunction("migrateCustomerCategorySchemaOnSheet_");
  const sheet = createSheet(["id", "name", "unexpected"], [["TST-C001", "ลูกค้า", "value"]]);
  assert.throws(
    () => migrate(sheet),
    (error) => error.code === "SCHEMA_MISMATCH"
  );
  assert.deepEqual(sheet.writes, []);
});

test("customer writes require the explicit category migration instead of aligning the sheet", () => {
  const ensureHeaders = loadFunction("ensureSheetHeaders_");
  const legacyHeaders = ["id", "name", "address", "note", "active", "customPrices", "savedProducts", "savedCustomProducts"];
  const sheet = createSheet(legacyHeaders, [["TST-C001", "ลูกค้า"]]);
  assert.throws(
    () => ensureHeaders("Customers", sheet),
    (error) => error.code === "SCHEMA_MIGRATION_REQUIRED"
  );
  assert.deepEqual(sheet.writes, []);
});
