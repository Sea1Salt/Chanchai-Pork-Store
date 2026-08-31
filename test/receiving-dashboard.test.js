import test from "node:test";
import assert from "node:assert/strict";
import { buildReceivingWeightChart } from "../src/features/dashboard/receivingWeightChart.js";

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
