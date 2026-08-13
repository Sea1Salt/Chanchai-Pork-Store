import { calculateOrderLine, formatDateKey } from "../../domain/pos.js";

export function getReceiptDateKey(receipt = {}) {
  if (receipt.receivedAt) return formatDateKey(receipt.receivedAt);
  const match = String(receipt.receiptId || "").match(/RCV-(\d{4})(\d{2})(\d{2})-/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : formatDateKey(new Date());
}

export function getReceiptMonthKey(receipt = {}) {
  return getReceiptDateKey(receipt).slice(0, 7);
}

export function getNextReceiptId(receipts = [], dateInput = new Date()) {
  const dateKey = formatDateKey(dateInput);
  const prefix = `RCV-${dateKey.replace(/-/g, "")}-`;
  const max = receipts.reduce((highest, receipt) => {
    const id = String(receipt.receiptId || "");
    if (!id.startsWith(prefix)) return highest;
    const value = Number(id.slice(prefix.length));
    return Number.isFinite(value) ? Math.max(highest, value) : highest;
  }, 0);
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

export function normalizePorkReceipts(rows = []) {
  return rows.map((receipt) => ({
    ...receipt,
    receiptId: String(receipt.receiptId || ""),
    clientRequestId: String(receipt.clientRequestId || ""),
    receivedAt: String(receipt.receivedAt || ""),
    sourceName: String(receipt.sourceName || ""),
    receiverId: String(receipt.receiverId || ""),
    receiverName: String(receipt.receiverName || ""),
    note: String(receipt.note || ""),
    totalCost: Number(receipt.totalCost || 0),
    totalWeight: Number(receipt.totalWeight || 0),
    items: (receipt.items || []).map((item) => ({
      ...item,
      productId: String(item.productId || ""),
      name: String(item.name || ""),
      amount: Number(item.amount || 0),
      weight: Number(item.weight || 0),
      unitCost: Number(item.unitCost || item.price || 0),
      customItem: item.customItem === true || String(item.customItem).toLowerCase() === "true",
    })),
  }));
}

export function buildReceiptItems(products = [], lines = {}) {
  return products.map((product) => {
    const calculated = calculateOrderLine(lines[product.id] || {});
    return {
      productId: product.id,
      name: product.name,
      amount: calculated.amount,
      weight: calculated.weight,
      unitCost: calculated.price,
      customItem: Boolean(product.isCustomItem),
    };
  });
}

export function receiptItemsAreValid(items = []) {
  return items.length > 0 && items.every((item) =>
    Number(item.amount) > 0 && Number(item.weight) > 0 && Number(item.unitCost) > 0
  );
}

export function summarizeReceiptItems(items = []) {
  return items.reduce((summary, item) => ({
    totalCost: summary.totalCost + Number(item.amount || 0),
    totalWeight: summary.totalWeight + Number(item.weight || 0),
  }), { totalCost: 0, totalWeight: 0 });
}

export function createClientRequestId() {
  const random = globalThis.crypto?.randomUUID?.().replace(/-/g, "")
    || `${Date.now()}${Math.random().toString(16).slice(2)}`;
  return `RCVREQ_${random}`.slice(0, 100);
}
