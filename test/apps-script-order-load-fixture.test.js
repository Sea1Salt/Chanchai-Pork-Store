import { createHash } from "node:crypto";
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

function copyRows(rows) {
  return rows.map((row) => Array.from(row));
}

function createSheet(headers, initialRows = []) {
  const values = [Array.from(headers), ...copyRows(initialRows)];
  const writes = [];
  const deletes = [];
  return {
    values,
    writes,
    deletes,
    getLastRow() { return values.length; },
    getLastColumn() { return values[0]?.length || 0; },
    getDataRange() {
      return { getValues: () => copyRows(values) };
    },
    getRange(row, column, rowCount = 1, columnCount = 1) {
      return {
        getValues() {
          return Array.from({ length: rowCount }, (_, rowOffset) =>
            Array.from({ length: columnCount }, (_, columnOffset) =>
              values[row - 1 + rowOffset]?.[column - 1 + columnOffset] ?? ""
            )
          );
        },
        setValues(rows) {
          const nextRows = copyRows(rows);
          nextRows.forEach((nextRow, rowOffset) => {
            const targetIndex = row - 1 + rowOffset;
            if (!values[targetIndex]) values[targetIndex] = [];
            nextRow.forEach((value, columnOffset) => {
              values[targetIndex][column - 1 + columnOffset] = value;
            });
          });
          writes.push({ row, column, rowCount, columnCount, values: nextRows });
        },
      };
    },
    deleteRows(start, count) {
      deletes.push({ start, count });
      values.splice(start - 1, count);
    },
  };
}

function createHarness({ propertyValue = "TST-QA-ISOLATED-SPREADSHEET" } = {}) {
  const state = { propertyValue, openedIds: [], logs: [] };
  const context = vm.createContext({
    console: { log: (entry) => state.logs.push(String(entry)) },
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty(name) {
            return name === "PORK_POS_SPREADSHEET_ID" ? state.propertyValue : "";
          },
        };
      },
    },
    Session: { getScriptTimeZone: () => "UTC" },
    Utilities: {
      DigestAlgorithm: { SHA_256: "SHA_256" },
      Charset: { UTF_8: "UTF_8" },
      computeDigest(_algorithm, value) {
        return Array.from(createHash("sha256").update(String(value), "utf8").digest())
          .map((byte) => (byte > 127 ? byte - 256 : byte));
      },
      formatDate(value, _timezone, format) {
        if (format !== "yyyy-MM-dd") throw new Error(`Unsupported test format: ${format}`);
        return new Date(value).toISOString().slice(0, 10);
      },
    },
  });
  new vm.Script(source).runInContext(context);

  const headers = vm.runInContext("SHEETS", context);
  const sentinelRows = {
    Customers: [["C-SENTINEL", "sentinel", "", "", true, "{}", "[]", "[]", ""]],
    Orders: [["ORD-SENTINEL", "REQ-SENTINEL", "", "S-SENTINEL", "sentinel", "C-SENTINEL", "sentinel", "", 1, "paid", "pickup", "completed", "", "", "2026-01-01T00:00:00.000Z", "2026-01-01T00:00:00.000Z"]],
    OrderItems: [["ORD-SENTINEL", "P001", "sentinel", 1, 1, 1]],
    PorkReceipts: [["RCV-SENTINEL", "RCV-REQ-SENTINEL", "2026-01-01T00:00:00.000Z", "sentinel", "S-SENTINEL", "sentinel", 1, 1, "", "2026-01-01T00:00:00.000Z", "2026-01-01T00:00:00.000Z"]],
    PorkReceiptItems: [["RCV-SENTINEL", "P001", "sentinel", 1, 1, 1, false]],
  };
  const sheets = {
    Customers: createSheet(Array.from(headers.Customers), sentinelRows.Customers),
    Orders: createSheet(Array.from(headers.Orders), sentinelRows.Orders),
    OrderItems: createSheet(Array.from(headers.OrderItems), sentinelRows.OrderItems),
    PorkReceipts: createSheet(Array.from(headers.PorkReceipts), sentinelRows.PorkReceipts),
    PorkReceiptItems: createSheet(Array.from(headers.PorkReceiptItems), sentinelRows.PorkReceiptItems),
  };
  const spreadsheet = { getSheetByName: (name) => sheets[name] || null };
  context.SpreadsheetApp = {
    openById(id) {
      state.openedIds.push(String(id));
      return spreadsheet;
    },
  };
  vm.runInContext("withScriptLock_ = (callback) => callback();", context);

  return { context, headers, sheets, state, sentinelRows };
}

function getFunction(context, name) {
  return vm.runInContext(name, context);
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function fixtureRows(sheet, keyIndex = 0) {
  return sheet.values.slice(1).filter((row) => String(row[keyIndex] || "").startsWith("TST-QA-PERF-"));
}

test("spreadsheet Script Property overrides the optional fallback and remains request-cached", () => {
  const { context, state } = createHarness({ propertyValue: "" });
  const fallbackId = vm.runInContext("SPREADSHEET_ID", context);
  const getSpreadsheet = getFunction(context, "getSpreadsheet_");

  getSpreadsheet();
  getSpreadsheet();
  assert.deepEqual(state.openedIds, [fallbackId]);

  state.propertyValue = "  TST-QA-OVERRIDE-SPREADSHEET  ";
  getFunction(context, "resetRequestContext_")();
  getSpreadsheet();
  assert.deepEqual(state.openedIds, [fallbackId, "TST-QA-OVERRIDE-SPREADSHEET"]);
});

test("order load fixture functions remain editor-only", () => {
  const context = vm.createContext({});
  new vm.Script(source).runInContext(context);
  const apiActions = vm.runInContext("API_ACTIONS", context);

  [
    "seedOrderLoadTestData",
    "verifyOrderLoadTestData",
    "cleanupOrderLoadTestData",
    "seedReceivingLoadTestData",
    "verifyReceivingLoadTestData",
    "cleanupReceivingLoadTestData",
  ].forEach((name) => {
    assert.equal(apiActions[name], undefined);
  });
});

test("order load fixture seeds exact deterministic counts, verifies metadata, and is idempotent", () => {
  const { context, sheets, state } = createHarness();
  const seed = getFunction(context, "seedOrderLoadTestData");
  const verify = getFunction(context, "verifyOrderLoadTestData");

  const first = plain(seed());
  assert.equal(first.ok, true);
  assert.equal(first.fixturePrefix, "TST-QA-PERF-");
  assert.equal(first.changed, true);
  assert.deepEqual(first.inserted, { customers: 50, orders: 500, orderItems: 2000 });
  assert.deepEqual([first.customers, first.orders, first.orderItems], [50, 500, 2000]);
  assert.equal(first.dateBuckets, 15);
  assert.equal(first.dateDistribution.reduce((sum, bucket) => sum + bucket.count, 0), 500);
  assert.equal(first.dateDistribution.filter((bucket) => bucket.count === 34).length, 5);
  assert.equal(first.dateDistribution.filter((bucket) => bucket.count === 33).length, 10);
  assert.equal(first.dateDistribution.every((bucket) => bucket.count === 33 || bucket.count === 34), true);
  assert.match(first.fingerprint, /^[a-f0-9]{64}$/);
  assert.equal(first.fingerprint, first.deterministicFingerprint);
  assert.deepEqual(first.integrity, {
    deterministic: true,
    minItemsPerOrder: 1,
    maxItemsPerOrder: 8,
    averageItemsPerOrder: 4,
  });
  assert.equal(fixtureRows(sheets.Customers).length, 50);
  assert.equal(fixtureRows(sheets.Orders).length, 500);
  assert.equal(fixtureRows(sheets.OrderItems).length, 2000);

  const verification = plain(verify());
  assert.deepEqual(Object.keys(verification).sort(), [
    "categories",
    "changed",
    "customers",
    "dateBuckets",
    "dateDistribution",
    "deterministicFingerprint",
    "fingerprint",
    "fingerprintAlgorithm",
    "firstDateKey",
    "fixturePrefix",
    "integrity",
    "lastDateKey",
    "ok",
    "orderItems",
    "orders",
    "statusDistribution",
  ]);
  assert.equal(verification.changed, false);
  assert.equal(verification.fingerprint, first.fingerprint);
  assert.deepEqual(verification.dateDistribution, first.dateDistribution);
  assert.deepEqual(verification.statusDistribution, first.statusDistribution);
  assert.equal(JSON.stringify(verification).includes("sentinel"), false);
  assert.equal(JSON.stringify(verification).includes("ลูกค้าทดสอบ"), false);

  const writesAfterFirstSeed = Object.values(sheets).reduce((sum, sheet) => sum + sheet.writes.length, 0);
  const second = plain(seed());
  assert.equal(second.changed, false);
  assert.deepEqual(second.inserted, { customers: 0, orders: 0, orderItems: 0 });
  assert.equal(second.fingerprint, first.fingerprint);
  assert.equal(Object.values(sheets).reduce((sum, sheet) => sum + sheet.writes.length, 0), writesAfterFirstSeed);
  assert.equal(state.logs.every((entry) => !entry.includes("ลูกค้าทดสอบ") && !entry.includes("sentinel")), true);
});

test("order load fixture seed fails closed when a partial fixture exists", () => {
  const { context, sheets, headers } = createHarness();
  const partial = Array.from({ length: headers.Customers.length }, () => "");
  partial[0] = "TST-QA-PERF-C001";
  sheets.Customers.values.push(partial);
  const before = Object.fromEntries(Object.entries(sheets).map(([name, sheet]) => [name, copyRows(sheet.values)]));

  assert.throws(
    () => getFunction(context, "seedOrderLoadTestData")(),
    (error) => error.code === "PERF_FIXTURE_INCOMPLETE"
  );
  Object.entries(sheets).forEach(([name, sheet]) => {
    assert.deepEqual(sheet.values, before[name]);
    assert.deepEqual(sheet.writes, []);
    assert.deepEqual(sheet.deletes, []);
  });
});

test("order load fixture cleanup batches only fixture rows and is idempotent", () => {
  const { context, sheets, sentinelRows } = createHarness();
  const seed = getFunction(context, "seedOrderLoadTestData");
  const cleanup = getFunction(context, "cleanupOrderLoadTestData");
  seed();

  ["Customers", "Orders", "OrderItems"].forEach((name) => {
    const sheet = sheets[name];
    const middleIndex = Math.floor(sheet.values.length / 2);
    sheet.values.splice(middleIndex, 0, Array.from(sentinelRows[name][0]));
  });

  const first = plain(cleanup());
  assert.deepEqual(Object.keys(first).sort(), ["fixturePrefix", "ok", "remaining", "removed"]);
  assert.deepEqual(first.removed, { orderItems: 2000, orders: 500, customers: 50 });
  assert.deepEqual(first.remaining, { customers: 0, orders: 0, orderItems: 0 });
  ["Customers", "Orders", "OrderItems"].forEach((name) => {
    const sheet = sheets[name];
    assert.equal(fixtureRows(sheet).length, 0);
    assert.equal(sheet.values.slice(1).length, 2);
    assert.equal(sheet.values.slice(1).every((row) => row[0] === sentinelRows[name][0][0]), true);
    assert.equal(sheet.deletes.length, 2);
    assert.equal(sheet.deletes.every(({ count }) => count > 0), true);
  });

  const second = plain(cleanup());
  assert.deepEqual(second.removed, { orderItems: 0, orders: 0, customers: 0 });
  assert.deepEqual(second.remaining, { customers: 0, orders: 0, orderItems: 0 });
  ["Customers", "Orders", "OrderItems"].forEach((name) => assert.equal(sheets[name].deletes.length, 2));
});

test("receiving load fixture seeds 100 receipts with ten floored item amounts and is idempotent", () => {
  const { context, sheets } = createHarness();
  const seed = getFunction(context, "seedReceivingLoadTestData");
  const verify = getFunction(context, "verifyReceivingLoadTestData");

  const first = plain(seed());
  assert.equal(first.ok, true);
  assert.equal(first.changed, true);
  assert.deepEqual(first.inserted, { receipts: 100, receiptItems: 1000 });
  assert.deepEqual([first.receipts, first.receiptItems], [100, 1000]);
  assert.equal(first.dateBuckets, 15);
  assert.equal(first.dateDistribution.filter((bucket) => bucket.count === 7).length, 10);
  assert.equal(first.dateDistribution.filter((bucket) => bucket.count === 6).length, 5);
  assert.match(first.fingerprint, /^[a-f0-9]{64}$/);
  assert.equal(first.fingerprint, first.deterministicFingerprint);
  assert.deepEqual(first.integrity, { deterministic: true, itemsPerReceipt: 10, lineAmountsRoundedDown: true });
  assert.equal(fixtureRows(sheets.PorkReceipts).length, 100);
  assert.equal(fixtureRows(sheets.PorkReceiptItems).length, 1000);

  const verified = plain(verify());
  assert.equal(verified.changed, false);
  assert.equal(verified.fingerprint, first.fingerprint);
  const receiptHeaders = vm.runInContext("SHEETS.PorkReceipts", context);
  const itemHeaders = vm.runInContext("SHEETS.PorkReceiptItems", context);
  const totalIndex = receiptHeaders.indexOf("totalCost");
  const itemReceiptIdIndex = itemHeaders.indexOf("receiptId");
  const amountIndex = itemHeaders.indexOf("amount");
  const rowsByReceipt = fixtureRows(sheets.PorkReceiptItems).reduce((record, row) => {
    const receiptId = String(row[itemReceiptIdIndex]);
    if (!record[receiptId]) record[receiptId] = [];
    record[receiptId].push(row);
    return record;
  }, {});
  fixtureRows(sheets.PorkReceipts).forEach((receipt) => {
    const raw = rowsByReceipt[receipt[0]].reduce((total, item) => total + Number(item[amountIndex]), 0);
    assert.equal(Number(receipt[totalIndex]), raw);
    assert.equal(rowsByReceipt[receipt[0]].every((item) => Number.isInteger(Number(item[amountIndex]))), true);
    assert.equal(rowsByReceipt[receipt[0]].length, 10);
  });

  const writesAfterFirstSeed = sheets.PorkReceipts.writes.length + sheets.PorkReceiptItems.writes.length;
  const second = plain(seed());
  assert.equal(second.changed, false);
  assert.deepEqual(second.inserted, { receipts: 0, receiptItems: 0 });
  assert.equal(sheets.PorkReceipts.writes.length + sheets.PorkReceiptItems.writes.length, writesAfterFirstSeed);
});

test("receiving load fixture cleanup preserves interleaved non-fixture rows", () => {
  const { context, sheets, sentinelRows } = createHarness();
  getFunction(context, "seedReceivingLoadTestData")();
  ["PorkReceipts", "PorkReceiptItems"].forEach((name) => {
    const sheet = sheets[name];
    sheet.values.splice(Math.floor(sheet.values.length / 2), 0, Array.from(sentinelRows[name][0]));
  });
  const cleanup = getFunction(context, "cleanupReceivingLoadTestData");
  const first = plain(cleanup());
  assert.deepEqual(first.removed, { receiptItems: 1000, receipts: 100 });
  assert.deepEqual(first.remaining, { receipts: 0, receiptItems: 0 });
  ["PorkReceipts", "PorkReceiptItems"].forEach((name) => {
    assert.equal(fixtureRows(sheets[name]).length, 0);
    assert.equal(sheets[name].values.slice(1).length, 2);
  });
  const second = plain(cleanup());
  assert.deepEqual(second.removed, { receiptItems: 0, receipts: 0 });
});
