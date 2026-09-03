const EMPTY_SUMMARY = Object.freeze({
  totalWeight: 0,
  receiptCount: 0,
  typeCount: 0,
});

function toSafeNumber(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) && number >= 0 ? number : 0;
}

function toSafeCount(value) {
  return Math.max(0, Math.trunc(toSafeNumber(value)));
}

function roundWeight(value) {
  return Math.round((toSafeNumber(value) + Number.EPSILON) * 1000) / 1000;
}

export function emptyReceivingWeightBreakdown(range = "monthly") {
  return {
    range,
    periodKey: "",
    periodLabel: range === "yearly" ? "ปีนี้" : "เดือนนี้",
    summary: EMPTY_SUMMARY,
    data: [],
  };
}

export function getReceivingWeightBreakdownCacheKey(range, periodKey = "") {
  if (range === "yearly") return "yearly";
  const safePeriodKey = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(periodKey || ""))
    ? String(periodKey)
    : "current";
  return `monthly:${safePeriodKey}`;
}

export function isReceivingWeightBreakdownPeriodMatch(result, range, periodKey = "") {
  if (range !== "monthly" || !periodKey) return true;
  return String(result?.periodKey || "") === periodKey;
}

export function normalizeReceivingWeightBreakdownResponse(result, range) {
  const safeRange = result?.range === "yearly" ? "yearly" : (range === "yearly" ? "yearly" : "monthly");
  const data = Array.isArray(result?.data)
    ? result.data.map((item, index) => ({
      key: String(item?.key || `${safeRange}-${index}`),
      label: String(item?.label || "ไม่ระบุประเภท"),
      itemCount: toSafeCount(item?.itemCount),
      totalWeight: roundWeight(item?.totalWeight),
    })).sort((left, right) => (
      right.totalWeight - left.totalWeight
      || left.label.localeCompare(right.label, "th-TH", { sensitivity: "base" })
    ))
    : [];
  const summary = result?.summary || {};

  return {
    range: safeRange,
    periodKey: String(result?.periodKey || ""),
    periodLabel: String(result?.periodLabel || (safeRange === "yearly" ? "ปีนี้" : "เดือนนี้")),
    summary: {
      totalWeight: roundWeight(summary.totalWeight),
      receiptCount: toSafeCount(summary.receiptCount),
      typeCount: toSafeCount(summary.typeCount),
    },
    data,
  };
}
