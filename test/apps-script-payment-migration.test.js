import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

function createSheet(name, headers, rows = []) {
  const values = [headers.slice(), ...rows.map((row) => row.slice())];
  const writes = [];
  return {
    name,
    values,
    writes,
    getLastRow() { return values.length; },
    getLastColumn() { return Math.max(0, ...values.map((row) => row.length)); },
    setFrozenRows() { return this; },
    getRange(row, column, rowCount = 1, columnCount = 1) {
      const range = {
        getValues() {
          return Array.from({ length: rowCount }, (_, rowOffset) =>
            Array.from({ length: columnCount }, (_, columnOffset) =>
              values[row - 1 + rowOffset]?.[column - 1 + columnOffset] ?? ""
            )
          );
        },
        setValues(nextRows) {
          nextRows.forEach((nextRow, rowOffset) => {
            const targetRow = row - 1 + rowOffset;
            if (!values[targetRow]) values[targetRow] = [];
            nextRow.forEach((value, columnOffset) => {
              values[targetRow][column - 1 + columnOffset] = value;
            });
          });
          writes.push({ row, column, values: nextRows.map((item) => item.slice()) });
          return range;
        },
        setFontWeight() { return range; },
        setBackground() { return range; },
      };
      return range;
    },
  };
}

function setupMigrationContext({ ordersHeaders, mergedHeaders, orderRows = [], mergedRows = [], paymentHeaders = null }) {
  const context = vm.createContext({ console: { log() {} } });
  new vm.Script(source).runInContext(context);
  const orders = createSheet("Orders", ordersHeaders, orderRows);
  const merged = createSheet("MergedBillLines", mergedHeaders, mergedRows);
  const sheets = { Orders: orders, MergedBillLines: merged };
  if (paymentHeaders) sheets.OrderPayments = createSheet("OrderPayments", paymentHeaders, []);
  context.__sheets = sheets;
  context.__spreadsheet = {
    getSheetByName(name) { return sheets[name] || null; },
    insertSheet(name) {
      const sheet = createSheet(name, [], []);
      sheet.values.length = 0;
      sheets[name] = sheet;
      return sheet;
    },
  };
  vm.runInContext(`
    withScriptLock_ = (callback) => callback();
    getSpreadsheet_ = () => __spreadsheet;
    audit_ = () => {};
    resetRequestContext_ = () => {};
  `, context);
  return { context, sheets };
}

test("payment migration appends schemas without changing legacy order cells and is idempotent", () => {
  const probe = vm.createContext({});
  new vm.Script(source).runInContext(probe);
  const fullOrders = [...vm.runInContext("SHEETS.Orders", probe)];
  const fullMerged = [...vm.runInContext("SHEETS.MergedBillLines", probe)];
  const fullPayments = [...vm.runInContext("SHEETS.OrderPayments", probe)];
  const legacyOrders = fullOrders.slice(0, -3);
  const legacyMerged = fullMerged.slice(0, -1);
  const orderRow = legacyOrders.map((header) => header === "orderId" ? "TST-QA-PAY-ORDER-MIG-001" : header === "total" ? 850 : `${header}-value`);
  const mergedRow = legacyMerged.map((header) => header === "mergedBillId" ? "TST-QA-MBL-MIG-001" : header === "sourceTotal" ? 350 : `${header}-value`);
  const { context, sheets } = setupMigrationContext({
    ordersHeaders: legacyOrders,
    mergedHeaders: legacyMerged,
    orderRows: [orderRow],
    mergedRows: [mergedRow],
  });
  const migrate = vm.runInContext("migrateOrderPaymentsSchema", context);

  const first = migrate();
  assert.equal(first.migration.migrated, true);
  assert.deepEqual([...first.migration.changed], ["Orders", "MergedBillLines", "OrderPayments"]);
  assert.deepEqual(sheets.Orders.values[0], fullOrders);
  assert.deepEqual(sheets.Orders.values[1].slice(0, legacyOrders.length), orderRow);
  assert.deepEqual(sheets.MergedBillLines.values[0], fullMerged);
  assert.deepEqual(sheets.MergedBillLines.values[1].slice(0, legacyMerged.length), mergedRow);
  assert.equal(sheets.MergedBillLines.values[1][fullMerged.length - 1], 350);
  assert.deepEqual(sheets.OrderPayments.values[0], fullPayments);

  const writeCounts = Object.fromEntries(Object.entries(sheets).map(([name, sheet]) => [name, sheet.writes.length]));
  const second = migrate();
  assert.equal(second.migration.migrated, false);
  assert.deepEqual([...second.migration.changed], []);
  for (const [name, count] of Object.entries(writeCounts)) assert.equal(sheets[name].writes.length, count);
});

test("payment migration rejects unsupported headers before writing", () => {
  const probe = vm.createContext({});
  new vm.Script(source).runInContext(probe);
  const fullMerged = [...vm.runInContext("SHEETS.MergedBillLines", probe)];
  const { context, sheets } = setupMigrationContext({
    ordersHeaders: ["orderId", "unexpected"],
    mergedHeaders: fullMerged.slice(0, -1),
  });

  const migrate = vm.runInContext("migrateOrderPaymentsSchema", context);
  assert.throws(() => migrate(), (error) => error.code === "SCHEMA_MISMATCH");
  assert.equal(sheets.Orders.writes.length, 0);
  assert.equal(sheets.MergedBillLines.writes.length, 0);
  assert.equal(sheets.OrderPayments, undefined);
});
