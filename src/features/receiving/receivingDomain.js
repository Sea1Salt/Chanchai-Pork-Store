import {
  calculateOrderLine,
  formatDateKey,
  limitExpressionFractionDigits,
} from "../../domain/pos.js";

export function roundReceiptWeight(value) {
  const weight = Number(value || 0);
  if (!Number.isFinite(weight)) return 0;
  return Math.round((weight + Number.EPSILON) * 1_000) / 1_000;
}

export function roundReceiptUnitCost(value) {
  const unitCost = Number(value || 0);
  if (!Number.isFinite(unitCost)) return 0;
  return Math.round((unitCost + Number.EPSILON) * 10_000) / 10_000;
}

export function floorReceiptLineAmount(value) {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount)) return 0;
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(amount)) * 8;
  return Math.floor(amount + tolerance);
}

export function normalizeReceiptAmountInput(value) {
  if (String(value ?? "").trim() === "") return "";
  return String(floorReceiptLineAmount(value));
}

export function calculateReceiptLine(line = {}) {
  const calculated = calculateOrderLine(line);
  return {
    ...calculated,
    amount: floorReceiptLineAmount(calculated.amount),
    price: roundReceiptUnitCost(calculated.price),
  };
}

export function normalizeReceiptForSync(receipt = {}) {
  return {
    ...receipt,
    items: (receipt.items || []).map((item) => ({
      ...item,
      unitCost: roundReceiptUnitCost(item.unitCost),
    })),
  };
}

export function limitReceiptWeightInput(value) {
  return limitExpressionFractionDigits(value, 3);
}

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
    totalWeight: roundReceiptWeight(receipt.totalWeight),
    items: (receipt.items || []).map((item) => ({
      ...item,
      productId: String(item.productId || ""),
      name: String(item.name || ""),
      amount: Number(item.amount || 0),
      weight: roundReceiptWeight(item.weight),
      unitCost: Number(item.unitCost || item.price || 0),
      customItem: item.customItem === true || String(item.customItem).toLowerCase() === "true",
    })),
  }));
}

export function buildReceiptItems(products = [], lines = {}) {
  return products.map((product) => {
    const calculated = calculateReceiptLine(lines[product.id] || {});
    return {
      productId: product.id,
      name: product.name,
      amount: calculated.amount,
      weight: roundReceiptWeight(calculated.weight),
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
  const totals = items.reduce((summary, item) => ({
    totalCost: summary.totalCost + floorReceiptLineAmount(item.amount),
    totalWeight: summary.totalWeight + Number(item.weight || 0),
  }), { totalCost: 0, totalWeight: 0 });
  return {
    ...totals,
    totalWeight: roundReceiptWeight(totals.totalWeight),
  };
}

export function createClientRequestId() {
  const random = globalThis.crypto?.randomUUID?.().replace(/-/g, "")
    || `${Date.now()}${Math.random().toString(16).slice(2)}`;
  return `RCVREQ_${random}`.slice(0, 100);
}
