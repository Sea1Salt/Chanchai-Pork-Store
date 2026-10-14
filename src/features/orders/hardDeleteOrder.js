import { normalizeMergedBills } from "../merged-bills/mergedBills.js";

export function buildHardDeleteImpact(orderId, mergedBills = []) {
  const targetId = String(orderId || "");
  const linkedMergedBills = normalizeMergedBills(mergedBills).filter((bill) =>
    bill.lines.some((line) => line.sourceOrderId === targetId)
  );
  const expectedMergedBills = linkedMergedBills.map((bill) => ({
    mergedBillId: bill.mergedBillId,
    expectedUpdatedAt: bill.updatedAt || "",
  }));
  const expectedAffectedOrderIds = [...new Set(linkedMergedBills.flatMap((bill) =>
    bill.lines.map((line) => line.sourceOrderId).filter((sourceOrderId) => sourceOrderId !== targetId)
  ))].sort();

  return { expectedMergedBills, expectedAffectedOrderIds };
}

export function reconcileHardDeletedOrders(orders, result) {
  const deletedOrderId = String(result.orderId || "");
  const sourceOrdersById = new Map((result.sourceOrders || []).map((order) => [String(order.orderId), order]));

  return orders
    .filter((order) => String(order.orderId) !== deletedOrderId)
    .map((order) => {
      const sourceUpdate = sourceOrdersById.get(String(order.orderId));
      return sourceUpdate ? { ...order, ...sourceUpdate } : order;
    });
}

export function reconcileHardDeletedMergedBills(mergedBills, result) {
  const deletedMergedBillIds = new Set(result.deletedMergedBillIds || []);
  return mergedBills.filter((bill) => !deletedMergedBillIds.has(bill.mergedBillId));
}
