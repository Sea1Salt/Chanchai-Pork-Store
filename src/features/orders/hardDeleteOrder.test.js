import test from "node:test";
import assert from "node:assert/strict";
import { buildHardDeleteImpact, reconcileHardDeletedMergedBills, reconcileHardDeletedOrders } from "./hardDeleteOrder.js";

test("hard delete impact includes active and cancelled linked bills and only surviving source orders", () => {
  const impact = buildHardDeleteImpact("TST-ORDER-1", [
    { mergedBillId: "TST-MERGED-A", status: "active", updatedAt: "v2", lines: [{ sourceOrderId: "TST-ORDER-1" }, { sourceOrderId: "TST-ORDER-2" }] },
    { mergedBillId: "TST-MERGED-B", status: "cancelled", updatedAt: "v1", lines: [{ sourceOrderId: "TST-ORDER-3" }, { sourceOrderId: "TST-ORDER-1" }] },
    { mergedBillId: "TST-MERGED-C", status: "active", lines: [{ sourceOrderId: "TST-ORDER-4" }] },
  ]);

  assert.deepEqual(impact.expectedMergedBills, [
    { mergedBillId: "TST-MERGED-A", expectedUpdatedAt: "v2" },
    { mergedBillId: "TST-MERGED-B", expectedUpdatedAt: "v1" },
  ]);
  assert.deepEqual(impact.expectedAffectedOrderIds, ["TST-ORDER-2", "TST-ORDER-3"]);
});

test("hard delete response removes linked history and replaces surviving sources with server state", () => {
  const currentOrders = [
    { orderId: "TST-ORDER-1", paymentStatus: "paid" },
    { orderId: "TST-ORDER-2", paymentStatus: "paid", total: 100, customerName: "ลูกค้าทดสอบ", items: [{ productId: "TST-PRODUCT-1", amount: 100 }] },
    { orderId: "TST-ORDER-3", paymentStatus: "unpaid", total: 200 },
  ];
  const currentMergedBills = [{ mergedBillId: "TST-MERGED-A" }, { mergedBillId: "TST-MERGED-B" }];
  const result = {
    orderId: "TST-ORDER-1",
    deletedMergedBillIds: ["TST-MERGED-A"],
    sourceOrders: [{ orderId: "TST-ORDER-2", paymentStatus: "unpaid", outstandingAmount: 100, updatedAt: "v3" }],
  };
  const reconciledOrders = reconcileHardDeletedOrders(currentOrders, result);
  const reconciledMergedBills = reconcileHardDeletedMergedBills(currentMergedBills, result);

  assert.deepEqual(reconciledOrders.map((order) => order.orderId), ["TST-ORDER-2", "TST-ORDER-3"]);
  assert.equal(reconciledOrders[0].paymentStatus, "unpaid");
  assert.equal(reconciledOrders[0].customerName, "ลูกค้าทดสอบ");
  assert.equal(reconciledOrders[0].total, 100);
  assert.deepEqual(reconciledOrders[0].items, [{ productId: "TST-PRODUCT-1", amount: 100 }]);
  assert.equal(reconciledOrders[0].updatedAt, "v3");
  assert.equal(reconciledOrders[1].total, 200);
  assert.deepEqual(reconciledMergedBills.map((bill) => bill.mergedBillId), ["TST-MERGED-B"]);
});
