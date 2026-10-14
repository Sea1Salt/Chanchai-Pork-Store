import test from "node:test";
import assert from "node:assert/strict";
import { activeMergedBillBySourceOrderId, buildMergedBillReceipt, eligibleOrdersForMerge, normalizeMergedBills } from "../src/features/merged-bills/mergedBills.js";
import { buildCustomerBillMonitor } from "../src/features/dashboard/customerBillMonitor.js";

const orders = [
  { orderId: "ORD-20260812-002", customerId: "C001", customerName: "เจ๊ยิ้ง", total: 7200, paymentStatus: "unpaid", createdAt: "2026-08-12T02:00:00.000Z", updatedAt: "v2" },
  { orderId: "ORD-20260812-001", customerId: "C001", customerName: "เจ๊ยิ้ง", total: 7200, paymentStatus: "unpaid", createdAt: "2026-08-12T01:00:00.000Z", updatedAt: "v1" },
  { orderId: "ORD-20260811-001", customerId: "C001", customerName: "เจ๊ยิ้ง", total: 100, paymentStatus: "paid", createdAt: "2026-08-11T01:00:00.000Z" },
];

test("merged bill monitor replaces active source cards without losing their total", () => {
  const mergedBills = normalizeMergedBills([{
    mergedBillId: "MBL-20260812-001", customerId: "C001", customerName: "เจ๊ยิ้ง", total: 14400, paymentStatus: "unpaid", status: "active", createdAt: "2026-08-12T04:00:00.000Z",
    lines: [
      { sourceOrderId: "ORD-20260812-002", sourceOrderDate: "2026-08-12T02:00:00.000Z", sourceTotal: 7200, sortOrder: 1 },
      { sourceOrderId: "ORD-20260812-001", sourceOrderDate: "2026-08-12T01:00:00.000Z", sourceTotal: 7200, sortOrder: 2 },
    ],
  }]);
  const monitor = buildCustomerBillMonitor([{ id: "C001", name: "เจ๊ยิ้ง", category: "ร้านกะเพรา" }], orders, "GENERAL_CUSTOMER", mergedBills);
  const customer = monitor.categoryByKey.get("category:ร้านกะเพรา").customers[0];
  assert.deepEqual(customer.orders.map((order) => order.orderId), ["ORD-20260811-001"]);
  assert.equal(customer.mergedBills[0].mergedBillId, "MBL-20260812-001");
  assert.equal(customer.billCount, 2);
});

test("only unpaid, synced source orders remain eligible for a new merge", () => {
  assert.deepEqual(eligibleOrdersForMerge(orders, []).map((order) => order.orderId), ["ORD-20260812-002", "ORD-20260812-001"]);
  assert.deepEqual(eligibleOrdersForMerge(orders, [{ mergedBillId: "MBL-20260812-001", status: "active", lines: [{ sourceOrderId: "ORD-20260812-002" }] }]).map((order) => order.orderId), ["ORD-20260812-001"]);
});

test("active merged bills expose the source lock and ignore cancelled merges", () => {
  const active = { mergedBillId: "TST-QA-MBL-ACTIVE", status: "active", paymentStatus: "paid", lines: [{ sourceOrderId: "TST-QA-ORD-001" }] };
  const cancelled = { mergedBillId: "TST-QA-MBL-CANCELLED", status: "cancelled", paymentStatus: "unpaid", lines: [{ sourceOrderId: "TST-QA-ORD-002" }] };
  const byOrderId = activeMergedBillBySourceOrderId([cancelled, active]);

  assert.equal(byOrderId.get("TST-QA-ORD-001")?.mergedBillId, "TST-QA-MBL-ACTIVE");
  assert.equal(byOrderId.has("TST-QA-ORD-002"), false);
});

test("merged receipt groups only source bill id, date, source total, and grand total", () => {
  const receipt = buildMergedBillReceipt({
    mergedBillId: "MBL-20260812-001", customerName: "เจ๊ยิ้ง", total: 14400, createdAt: "2026-08-12T04:00:00.000Z",
    lines: [
      { sourceOrderId: "ORD-20260812-002", sourceOrderDate: "2026-08-12T02:00:00.000Z", sourceTotal: 7200, sortOrder: 2 },
      { sourceOrderId: "ORD-20260812-001", sourceOrderDate: "2026-08-12T01:00:00.000Z", sourceTotal: 7200, sortOrder: 1 },
    ],
  });
  assert.equal(receipt.dailyGroups.length, 1);
  assert.match(receipt.dateLabel, /สิงหาคม 2569/);
  assert.doesNotMatch(receipt.dateLabel, /T\d{2}:\d{2}/);
  assert.equal(receipt.dailyGroups[0].total, 14400);
  assert.deepEqual(receipt.dailyGroups[0].lines.map((line) => line.sourceOrderId), ["ORD-20260812-001", "ORD-20260812-002"]);
});
