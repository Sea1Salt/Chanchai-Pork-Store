import test from "node:test";
import assert from "node:assert/strict";
import { normalizeReceivingDashboardResponse } from "../src/features/dashboard/receivingDashboard.js";
import { buildReceivingWeightChart } from "../src/features/dashboard/receivingWeightChart.js";
import {
  getReceivingWeightBreakdownCacheKey,
  isReceivingWeightBreakdownPeriodMatch,
  normalizeReceivingWeightBreakdownResponse,
} from "../src/features/dashboard/receivingWeightBreakdown.js";

test("receiving dashboard groups current-month weight by normalized product type", () => {
  const summary = buildReceivingWeightChart([
    {
      receiptId: "RCV-20260801-001",
      receivedAt: "2026-08-01T08:00:00.000Z",
      items: [
        { productId: "P1", name: "เล้ง", weight: 10.1234 },
        { productId: "P2", name: "ซี่โครง", weight: 3.5 },
      ],
    },
    {
      receiptId: "RCV-20260802-001",
      receivedAt: "2026-08-02T08:00:00.000Z",
      items: [
        { productId: "P1", name: "  เล้ง  ", weight: 2.2222 },
        { productId: "P3", name: "มัน", weight: 5 },
      ],
    },
    {
      receiptId: "RCV-20260731-001",
      receivedAt: "2026-07-31T08:00:00.000Z",
      items: [{ productId: "P1", name: "เล้ง", weight: 99 }],
    },
  ], "2026-08");

  assert.equal(summary.receiptCount, 2);
  assert.equal(summary.typeCount, 3);
  assert.equal(summary.totalWeight, 20.846);
  assert.deepEqual(summary.data.map(({ label, value, count }) => ({ label, value, count })), [
    { label: "เล้ง", value: 12.346, count: 2 },
    { label: "มัน", value: 5, count: 1 },
    { label: "ซี่โครง", value: 3.5, count: 1 },
  ]);
});

test("receiving dashboard ignores invalid weights and supports an empty month", () => {
  const summary = buildReceivingWeightChart([
    {
      receiptId: "RCV-20260801-001",
      receivedAt: "2026-08-01T08:00:00.000Z",
      items: [
        { productId: "P1", name: "เล้ง", weight: 0 },
        { productId: "P2", name: "มัน", weight: -1 },
        { productId: "P3", name: "ซี่โครง", weight: "invalid" },
      ],
    },
  ], "2026-09");

  assert.deepEqual(summary, {
    data: [],
    receiptCount: 0,
    typeCount: 0,
    totalWeight: 0,
  });
});

test("receiving dashboard response maps persisted cost to the chart and normalizes numeric fields", () => {
  const result = normalizeReceivingDashboardResponse({
    range: "monthly",
    summary: {
      totalCost: "1501",
      totalWeight: "10.000",
      averageCostPerKg: "150.10",
      receiptCount: "3.9",
    },
    trend: [
      {
        key: "2026-08",
        label: "ส.ค. 69",
        totalCost: "1000.9",
        totalWeight: "8.580",
        averageCostPerKg: "116.66",
        receiptCount: "2",
      },
      {
        key: "2026-09",
        label: "ก.ย. 69",
        totalCost: 500.1,
        totalWeight: 1.42,
        averageCostPerKg: 352.18,
        receiptCount: 1,
      },
    ],
  }, "daily");

  assert.deepEqual(result.summary, {
    totalCost: 1501,
    totalWeight: 10,
    averageCostPerKg: 150.1,
    receiptCount: 3,
  });
  assert.equal(result.range, "monthly");
  assert.deepEqual(result.trend.map(({ key, value, totalWeight, receiptCount }) => ({
    key,
    value,
    totalWeight,
    receiptCount,
  })), [
    { key: "2026-08", value: 1000.9, totalWeight: 8.58, receiptCount: 2 },
    { key: "2026-09", value: 500.1, totalWeight: 1.42, receiptCount: 1 },
  ]);
});

test("receiving dashboard response replaces non-finite values and missing trend fields safely", () => {
  const result = normalizeReceivingDashboardResponse({
    summary: {
      totalCost: Number.NaN,
      totalWeight: Number.POSITIVE_INFINITY,
      averageCostPerKg: Number.NEGATIVE_INFINITY,
      receiptCount: -3,
    },
    trend: [{ totalCost: Number.NaN, totalWeight: Number.POSITIVE_INFINITY }],
  }, "yearly");

  assert.deepEqual(result.summary, {
    totalCost: 0,
    totalWeight: 0,
    averageCostPerKg: 0,
    receiptCount: 0,
  });
  assert.deepEqual(result.trend[0], {
    key: "yearly-0",
    label: "-",
    value: 0,
    totalCost: 0,
    totalWeight: 0,
    averageCostPerKg: 0,
    receiptCount: 0,
  });
  assert.equal(JSON.stringify(result).includes("NaN"), false);
  assert.equal(JSON.stringify(result).includes("Infinity"), false);
});

test("receiving weight breakdown normalizes and sorts monthly or yearly data safely", () => {
  const result = normalizeReceivingWeightBreakdownResponse({
    range: "yearly",
    periodKey: "2026",
    periodLabel: "ปี 2569",
    summary: { totalWeight: "15.6784", receiptCount: "2.9", typeCount: "2" },
    data: [
      { key: "มัน", label: "มัน", itemCount: "1", totalWeight: "3.3334" },
      { key: "เล้ง", label: "เล้ง", itemCount: "2.8", totalWeight: "12.3456" },
    ],
  }, "monthly");

  assert.equal(result.range, "yearly");
  assert.equal(result.periodLabel, "ปี 2569");
  assert.deepEqual(result.summary, { totalWeight: 15.678, receiptCount: 2, typeCount: 2 });
  assert.deepEqual(result.data, [
    { key: "เล้ง", label: "เล้ง", itemCount: 2, totalWeight: 12.346 },
    { key: "มัน", label: "มัน", itemCount: 1, totalWeight: 3.333 },
  ]);
});

test("receiving weight breakdown replaces invalid values and missing data", () => {
  const result = normalizeReceivingWeightBreakdownResponse({
    summary: { totalWeight: Number.POSITIVE_INFINITY, receiptCount: -1, typeCount: Number.NaN },
    data: [{ label: "", itemCount: -4, totalWeight: Number.NaN }],
  }, "monthly");

  assert.deepEqual(result.summary, { totalWeight: 0, receiptCount: 0, typeCount: 0 });
  assert.deepEqual(result.data[0], {
    key: "monthly-0",
    label: "ไม่ระบุประเภท",
    itemCount: 0,
    totalWeight: 0,
  });
  assert.equal(JSON.stringify(result).includes("NaN"), false);
  assert.equal(JSON.stringify(result).includes("Infinity"), false);
});

test("receiving weight breakdown caches each selected month independently", () => {
  assert.equal(getReceivingWeightBreakdownCacheKey("monthly", "2026-08"), "monthly:2026-08");
  assert.equal(getReceivingWeightBreakdownCacheKey("monthly", "2026-09"), "monthly:2026-09");
  assert.equal(getReceivingWeightBreakdownCacheKey("monthly", "invalid"), "monthly:current");
  assert.equal(getReceivingWeightBreakdownCacheKey("yearly", "2025-12"), "yearly");
  assert.equal(isReceivingWeightBreakdownPeriodMatch({ periodKey: "2026-08" }, "monthly", "2026-08"), true);
  assert.equal(isReceivingWeightBreakdownPeriodMatch({ periodKey: "2026-09" }, "monthly", "2026-08"), false);
  assert.equal(isReceivingWeightBreakdownPeriodMatch({ periodKey: "2026" }, "yearly", "2025-12"), true);
});
