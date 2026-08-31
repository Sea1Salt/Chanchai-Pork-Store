import {
  getReceiptMonthKey,
  roundReceiptWeight,
} from "../receiving/receivingDomain.js";

function normalizeTypeName(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ");
}

function getTypeKey(item) {
  const name = normalizeTypeName(item?.name);
  return name
    ? name.toLocaleLowerCase("th-TH")
    : String(item?.productId || "unknown").toLocaleLowerCase("th-TH");
}

export function buildReceivingWeightChart(receipts = [], monthKey = "") {
  const groups = new Map();
  let receiptCount = 0;

  receipts.forEach((receipt) => {
    if (monthKey && getReceiptMonthKey(receipt) !== monthKey) return;
    receiptCount += 1;
    (receipt.items || []).forEach((item) => {
      const weight = Number(item.weight || 0);
      if (!Number.isFinite(weight) || weight <= 0) return;
      const key = getTypeKey(item);
      const current = groups.get(key) || {
        key,
        label: normalizeTypeName(item.name) || "ไม่ระบุประเภท",
        value: 0,
        count: 0,
      };
      current.value += weight;
      current.count += 1;
      groups.set(key, current);
    });
  });

  const data = Array.from(groups.values())
    .map((item) => ({ ...item, value: roundReceiptWeight(item.value) }))
    .sort((left, right) => (
      right.value - left.value
      || left.label.localeCompare(right.label, "th-TH", { sensitivity: "base" })
    ));

  return {
    data,
    receiptCount,
    typeCount: data.length,
    totalWeight: roundReceiptWeight(data.reduce((total, item) => total + item.value, 0)),
  };
}
