import { formatThaiDate, getOrderDateKey } from "../../domain/pos.js";

export function normalizeMergedBills(rows = []) {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row) => ({
      ...row,
      mergedBillId: String(row?.mergedBillId || "").trim(),
      customerId: String(row?.customerId || "").trim(),
      customerName: String(row?.customerName || "-").trim() || "-",
      total: Number(row?.total || 0),
      paymentStatus: String(row?.paymentStatus || "unpaid"),
      status: String(row?.status || "active"),
      createdAt: String(row?.createdAt || ""),
      updatedAt: String(row?.updatedAt || ""),
      lines: Array.isArray(row?.lines)
        ? row.lines.map((line) => ({
            sourceOrderId: String(line?.sourceOrderId || "").trim(),
            sourceOrderDate: String(line?.sourceOrderDate || ""),
            sourceTotal: Number(line?.sourceTotal || 0),
            sourceOutstanding: Number(line?.sourceOutstanding ?? line?.sourceTotal ?? 0),
            sourceUpdatedAt: String(line?.sourceUpdatedAt || ""),
            sortOrder: Number(line?.sortOrder || 0),
          })).filter((line) => line.sourceOrderId)
        : [],
    }))
    .filter((bill) => bill.mergedBillId)
    .sort((left, right) => String(right.createdAt).localeCompare(String(left.createdAt)));
}

export function activeMergedSourceOrderIds(mergedBills = []) {
  return new Set(activeMergedBillBySourceOrderId(mergedBills).keys());
}

export function activeMergedBillBySourceOrderId(mergedBills = []) {
  return normalizeMergedBills(mergedBills).reduce((billsByOrderId, bill) => {
    if (bill.status !== "active") return billsByOrderId;
    bill.lines.forEach((line) => { billsByOrderId.set(line.sourceOrderId, bill); });
    return billsByOrderId;
  }, new Map());
}

export function eligibleOrdersForMerge(orders = [], mergedBills = []) {
  const lockedOrderIds = activeMergedSourceOrderIds(mergedBills);
  return (orders || []).filter((order) =>
    order?.paymentStatus === "unpaid" &&
    Number(order?.outstandingAmount ?? order?.total ?? 0) > 0 &&
    !lockedOrderIds.has(String(order?.orderId || "")) &&
    order?.sheetSyncStatus !== "pending" &&
    order?.sheetSyncStatus !== "error"
  );
}

export function buildMergedBillReceipt(mergedBill) {
  const lines = (mergedBill?.lines || [])
    .slice()
    .sort((left, right) => Number(left.sortOrder) - Number(right.sortOrder));
  const dailyTotals = lines.reduce((groups, line) => {
    const dateKey = getOrderDateKey({ createdAt: line.sourceOrderDate });
    const group = groups.get(dateKey) || { dateKey, label: formatThaiDate(dateKey), total: 0, lines: [] };
    group.total += Number(line.sourceOutstanding ?? line.sourceTotal ?? 0);
    group.lines.push(line);
    groups.set(dateKey, group);
    return groups;
  }, new Map());
  return {
    ...mergedBill,
    dateLabel: formatThaiDate(mergedBill?.createdAt || mergedBill?.updatedAt),
    dailyGroups: Array.from(dailyTotals.values()).sort((left, right) => left.dateKey.localeCompare(right.dateKey)),
  };
}

export function makeMergedBillRequestId() {
  const nonce = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().replace(/-/g, "")
    : `${Date.now()}${Math.random().toString(16).slice(2)}`;
  return `MBLREQ-${nonce}`.slice(0, 100);
}
