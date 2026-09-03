import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

function formatUtcDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function loadContext() {
  const context = vm.createContext({
    Session: { getScriptTimeZone: () => "UTC" },
    Utilities: { formatDate: (value) => formatUtcDate(value) },
  });
  new vm.Script(source).runInContext(context);
  return context;
}

function toPlain(value) {
  return JSON.parse(JSON.stringify(value));
}

test("receiving weight breakdown groups normalized types and keeps three-decimal weights", () => {
  const context = loadContext();
  const build = vm.runInContext("buildPorkReceivingWeightBreakdown_", context);
  const result = toPlain(build(
    [{ receiptId: "TST-QA-RCV-1" }, { receiptId: "TST-QA-RCV-2" }],
    [
      { productId: "P1", name: "เล้ง", weight: 10.1234 },
      { productId: "P1", name: "  เล้ง  ", weight: 2.2222 },
      { productId: "P2", name: "มัน", weight: 3.5 },
      { productId: "P3", name: "ซี่โครง", weight: "invalid" },
      { productId: "P4", name: "สันใน", weight: -1 },
    ],
    "monthly",
    { key: "2026-09", label: "กันยายน 2569", timezone: "UTC" }
  ));

  assert.equal(result.range, "monthly");
  assert.equal(result.periodKey, "2026-09");
  assert.deepEqual(result.summary, { totalWeight: 15.846, receiptCount: 2, typeCount: 2 });
  assert.deepEqual(result.data, [
    { key: "เล้ง", label: "เล้ง", itemCount: 2, totalWeight: 12.346 },
    { key: "มัน", label: "มัน", itemCount: 1, totalWeight: 3.5 },
  ]);
});

test("receiving weight periods use the current calendar month or year", () => {
  const context = loadContext();
  const getPeriod = vm.runInContext("getCurrentPorkReceivingWeightPeriod_", context);
  const getRequestedPeriod = vm.runInContext("getRequestedPorkReceivingWeightPeriod_", context);
  const getPeriodKey = vm.runInContext("getPorkReceivingWeightPeriodKey_", context);

  assert.deepEqual(toPlain(getPeriod("monthly", new Date("2026-09-02T12:00:00.000Z"))), {
    key: "2026-09",
    label: "กันยายน 2569",
    timezone: "UTC",
  });
  assert.deepEqual(toPlain(getPeriod("yearly", new Date("2026-09-02T12:00:00.000Z"))), {
    key: "2026",
    label: "ปี 2569",
    timezone: "UTC",
  });
  assert.equal(getPeriodKey("2026-09-30", "monthly", "UTC"), "2026-09");
  assert.equal(getPeriodKey("2026-01-01", "yearly", "UTC"), "2026");
  assert.equal(getPeriodKey("2025-12-31", "yearly", "UTC"), "2025");
  assert.deepEqual(toPlain(getRequestedPeriod("monthly", "2025-12", new Date("2026-09-02T12:00:00.000Z"))), {
    key: "2025-12",
    label: "ธันวาคม 2568",
    timezone: "UTC",
  });
  assert.deepEqual(
    toPlain(getRequestedPeriod("yearly", "2025-12", new Date("2026-09-02T12:00:00.000Z"))),
    toPlain(getPeriod("yearly", new Date("2026-09-02T12:00:00.000Z")))
  );
  assert.throws(
    () => getRequestedPeriod("monthly", "2026-13", new Date("2026-09-02T12:00:00.000Z")),
    (error) => error.code === "INVALID_MONTH"
  );
});

test("receiving weight handler filters current period, reads each data sheet once, and is read-only", () => {
  const context = loadContext();
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  const otherMonth = currentMonth === 1 ? 2 : 1;
  const currentMonthKey = `${currentYear}-${String(currentMonth).padStart(2, "0")}`;
  const currentYearKey = String(currentYear);
  context.__readSheets = [];
  context.__receipts = [
    { receiptId: "TST-QA-CURRENT-MONTH", receivedAt: `${currentMonthKey}-01` },
    { receiptId: "TST-QA-CURRENT-YEAR", receivedAt: `${currentYear}-${String(otherMonth).padStart(2, "0")}-15` },
    { receiptId: "TST-QA-PRIOR-YEAR", receivedAt: `${currentYear - 1}-12-31` },
  ];
  context.__items = [
    { receiptId: "TST-QA-CURRENT-MONTH", name: "เล้ง", weight: 1.111 },
    { receiptId: "TST-QA-CURRENT-YEAR", name: "มัน", weight: 2.222 },
    { receiptId: "TST-QA-PRIOR-YEAR", name: "สันใน", weight: 9.999 },
  ];
  vm.runInContext(`
    readObjects_ = (sheetName) => {
      __readSheets.push(sheetName);
      if (sheetName === "Sellers") {
        return [{ id: "TST-QA-MANAGER", name: "QA", role: "Manager", active: true }];
      }
      if (sheetName === "PorkReceipts") return __receipts;
      if (sheetName === "PorkReceiptItems") return __items;
      throw new Error("Unexpected sheet read: " + sheetName);
    };
  `, context);
  const handler = vm.runInContext("getPorkReceivingWeightBreakdown_", context);

  const monthly = toPlain(handler({ actor: { sellerId: "TST-QA-MANAGER" }, range: "monthly" }));
  assert.equal(monthly.ok, true);
  assert.equal(monthly.periodKey, currentMonthKey);
  assert.deepEqual(monthly.summary, { totalWeight: 1.111, receiptCount: 1, typeCount: 1 });
  assert.deepEqual(context.__readSheets, ["Sellers", "PorkReceipts", "PorkReceiptItems"]);

  context.__readSheets.length = 0;
  const yearly = toPlain(handler({ actor: { sellerId: "TST-QA-MANAGER" }, range: "yearly" }));
  assert.equal(yearly.periodKey, currentYearKey);
  assert.deepEqual(yearly.summary, { totalWeight: 3.333, receiptCount: 2, typeCount: 2 });
  assert.deepEqual(context.__readSheets, ["Sellers", "PorkReceipts", "PorkReceiptItems"]);

  context.__readSheets.length = 0;
  const selectedMonthKey = `${currentYear}-${String(otherMonth).padStart(2, "0")}`;
  const selectedMonth = toPlain(handler({
    actor: { sellerId: "TST-QA-MANAGER" },
    range: "monthly",
    periodKey: selectedMonthKey,
  }));
  assert.equal(selectedMonth.periodKey, selectedMonthKey);
  assert.deepEqual(selectedMonth.summary, { totalWeight: 2.222, receiptCount: 1, typeCount: 1 });
  assert.deepEqual(context.__readSheets, ["Sellers", "PorkReceipts", "PorkReceiptItems"]);
});

test("receiving weight handler rejects invalid ranges and active Sellers", () => {
  const context = loadContext();
  const validate = vm.runInContext("validatePorkReceivingWeightRange_", context);
  assert.throws(
    () => validate("daily"),
    (error) => error.code === "INVALID_RECEIVING_WEIGHT_RANGE"
  );

  vm.runInContext(`
    readObjects_ = (sheetName) => sheetName === "Sellers"
      ? [{ id: "TST-QA-SELLER", name: "QA", role: "Seller", active: true }]
      : [];
  `, context);
  const handler = vm.runInContext("getPorkReceivingWeightBreakdown_", context);
  assert.throws(
    () => handler({ actor: { sellerId: "TST-QA-SELLER" }, range: "monthly" }),
    (error) => error.code === "FORBIDDEN"
  );
});
