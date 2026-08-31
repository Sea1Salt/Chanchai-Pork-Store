import { formatThaiDate } from "../../domain/pos.js";
import { getReceiptDateKey, roundReceiptWeight } from "./receivingDomain.js";

export function buildReceivingReceiptDocument(receipt = {}) {
  const items = Array.isArray(receipt.items)
    ? receipt.items.map((item, index) => ({
      key: `${String(item.productId || item.name || "item")}-${index}`,
      name: String(item.name || "-").trim() || "-",
      weight: roundReceiptWeight(item.weight),
    }))
    : [];
  const itemsWeight = roundReceiptWeight(items.reduce((total, item) => total + item.weight, 0));
  const totalWeight = items.length > 0
    ? itemsWeight
    : roundReceiptWeight(receipt.totalWeight);
  const dateKey = getReceiptDateKey(receipt);

  return {
    receiptId: String(receipt.receiptId || "-").trim() || "-",
    dateKey,
    dateLabel: formatThaiDate(dateKey),
    sourceName: String(receipt.sourceName || "").trim() || "ไม่ระบุแหล่งที่มา",
    receiverName: String(receipt.receiverName || "").trim() || "-",
    note: String(receipt.note || "").trim() || "-",
    items,
    itemCount: items.length,
    totalWeight,
    totalWeightLabel: totalWeight.toFixed(3),
  };
}
