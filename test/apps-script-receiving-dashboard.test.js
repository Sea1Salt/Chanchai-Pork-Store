import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

function formatUtcDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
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

test("receiving dashboard builds 14 daily buckets across a leap-day boundary and uses persisted receipt totals", () => {
  const context = loadContext();
  const build = vm.runInContext("buildPorkReceivingDashboard_", context);
  const result = toPlain(build([
    {
      receiptId: "TST-QA-RCV-DAY-BOUNDARY",
      receivedAt: "2024-02-17",
      totalCost: 0,
      totalWeight: 0,
    },
    {
      receiptId: "TST-QA-RCV-LEAP",
      receivedAt: "2024-02-29",
      totalCost: 1000.9,
      totalWeight: 8.58,
      items: [{ amount: 999999, weight: 999999 }],
    },
    {
      receiptId: "TST-QA-RCV-TODAY",
      receivedAt: "2024-03-01",
      totalCost: 500.1,
      totalWeight: 1.42,
    },
    {
      receiptId: "TST-QA-RCV-OUTSIDE",
      receivedAt: "2024-02-16",
      totalCost: 700,
      totalWeight: 7,
    },
    {
      receiptId: "TST-QA-RCV-INVALID-DATE",
      receivedAt: "not-a-date",
      totalCost: 800,
      totalWeight: 8,
    },
  ], "daily", new Date("2024-03-01T12:00:00.000Z")));

  assert.equal(result.range, "daily");
  assert.equal(result.trend.length, 14);
  assert.equal(result.trend[0].key, "2024-02-17");
  assert.equal(result.trend.at(-1).key, "2024-03-01");
  assert.equal(result.trend.some((item) => item.key === "2024-02-29"), true);
  assert.deepEqual(result.summary, {
    totalCost: 1501,
    totalWeight: 10,
    averageCostPerKg: 150.1,
    receiptCount: 3,
  });
  assert.deepEqual(result.trend.find((item) => item.key === "2024-02-18"), {
    key: "2024-02-18",
    label: "18 ก.พ.",
    totalCost: 0,
    totalWeight: 0,
    averageCostPerKg: 0,
    receiptCount: 0,
  });
  assert.equal(result.trend.find((item) => item.key === "2024-02-29").totalCost, 1000.9);
});

test("receiving dashboard builds 12 monthly buckets and 5 yearly buckets across year boundaries", () => {
  const context = loadContext();
  const build = vm.runInContext("buildPorkReceivingDashboard_", context);

  const monthly = toPlain(build([
    { receivedAt: "2025-03-01", totalCost: 100, totalWeight: 1 },
    { receivedAt: "2025-12-31", totalCost: 200, totalWeight: 2 },
    { receivedAt: "2026-02-28", totalCost: 300, totalWeight: 3 },
    { receivedAt: "2025-02-28", totalCost: 999, totalWeight: 9 },
  ], "monthly", new Date("2026-02-28T12:00:00.000Z")));

  assert.equal(monthly.trend.length, 12);
  assert.equal(monthly.trend[0].key, "2025-03");
  assert.equal(monthly.trend.at(-1).key, "2026-02");
  assert.deepEqual(monthly.summary, {
    totalCost: 600,
    totalWeight: 6,
    averageCostPerKg: 100,
    receiptCount: 3,
  });

  const yearly = toPlain(build([
    { receivedAt: "2022-01-01", totalCost: 100, totalWeight: 1 },
    { receivedAt: "2026-12-31", totalCost: 500, totalWeight: 5 },
    { receivedAt: "2021-12-31", totalCost: 999, totalWeight: 9 },
  ], "yearly", new Date("2026-02-28T12:00:00.000Z")));

  assert.deepEqual(yearly.trend.map((item) => item.key), ["2022", "2023", "2024", "2025", "2026"]);
  assert.equal(yearly.trend.length, 5);
  assert.equal(yearly.summary.totalCost, 600);
  assert.equal(yearly.summary.receiptCount, 2);
});

test("receiving dashboard keeps three-decimal weight and never emits NaN or Infinity", () => {
  const context = loadContext();
  const build = vm.runInContext("buildPorkReceivingDashboard_", context);
  const result = toPlain(build([
    { receivedAt: "2026-09-02", totalCost: 100, totalWeight: 0.333 },
    { receivedAt: "2026-09-02", totalCost: "invalid", totalWeight: -1 },
  ], "daily", new Date("2026-09-02T12:00:00.000Z")));

  assert.deepEqual(result.summary, {
    totalCost: 100,
    totalWeight: 0.333,
    averageCostPerKg: 300.3,
    receiptCount: 2,
  });
  assert.equal(JSON.stringify(result).includes("NaN"), false);
  assert.equal(JSON.stringify(result).includes("Infinity"), false);

  const empty = toPlain(build([], "daily", new Date("2026-09-02T12:00:00.000Z")));
  assert.deepEqual(empty.summary, {
    totalCost: 0,
    totalWeight: 0,
    averageCostPerKg: 0,
    receiptCount: 0,
  });
});

test("receiving dashboard rejects invalid ranges and keeps the handler read-only", () => {
  const context = loadContext();
  const validateRange = vm.runInContext("validatePorkReceivingDashboardRange_", context);
  assert.throws(
    () => validateRange("weekly"),
    (error) => error.code === "INVALID_DASHBOARD_RANGE"
  );

  context.__readSheets = [];
  vm.runInContext(`
    readObjects_ = (sheetName) => {
      __readSheets.push(sheetName);
      if (sheetName === "Sellers") {
        return [{ id: "TST-QA-MANAGER", name: "QA", role: "Manager", active: true }];
      }
      if (sheetName === "PorkReceipts") return [];
      throw new Error("Unexpected sheet read: " + sheetName);
    };
  `, context);
  const handler = vm.runInContext("getPorkReceivingDashboard_", context);
  const result = toPlain(handler({
    actor: { sellerId: "TST-QA-MANAGER" },
    range: "daily",
  }));

  assert.equal(result.ok, true);
  assert.deepEqual(context.__readSheets, ["Sellers", "PorkReceipts"]);
});

test("receiving dashboard denies an active Seller", () => {
  const context = loadContext();
  vm.runInContext(`
    readObjects_ = (sheetName) => sheetName === "Sellers"
      ? [{ id: "TST-QA-SELLER", name: "QA", role: "Seller", active: true }]
      : [];
  `, context);
  const handler = vm.runInContext("getPorkReceivingDashboard_", context);

  assert.throws(
    () => handler({ actor: { sellerId: "TST-QA-SELLER" }, range: "daily" }),
    (error) => error.code === "FORBIDDEN"
  );
});
