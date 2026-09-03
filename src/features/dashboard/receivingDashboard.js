export const EMPTY_RECEIVING_DASHBOARD_SUMMARY = Object.freeze({
  totalCost: 0,
  totalWeight: 0,
  averageCostPerKg: 0,
  receiptCount: 0,
});

function toSafeNumber(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number : 0;
}

export function normalizeReceivingDashboardResponse(result, range) {
  const summary = result?.summary || {};
  const trend = Array.isArray(result?.trend) ? result.trend : [];
  return {
    range: result?.range || range,
    summary: {
      totalCost: toSafeNumber(summary.totalCost),
      totalWeight: toSafeNumber(summary.totalWeight),
      averageCostPerKg: toSafeNumber(summary.averageCostPerKg),
      receiptCount: Math.max(0, Math.trunc(toSafeNumber(summary.receiptCount))),
    },
    trend: trend.map((item, index) => ({
      key: String(item?.key || `${range}-${index}`),
      label: String(item?.label || "-"),
      value: toSafeNumber(item?.totalCost),
      totalCost: toSafeNumber(item?.totalCost),
      totalWeight: toSafeNumber(item?.totalWeight),
      averageCostPerKg: toSafeNumber(item?.averageCostPerKg),
      receiptCount: Math.max(0, Math.trunc(toSafeNumber(item?.receiptCount))),
    })),
  };
}
