function asMoney(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount) : 0;
}

export function hasOrderPaymentData(order) {
  if (!order || typeof order !== "object") return false;
  return ["cashReceived", "changeAmount", "outstandingAmount"].every((key) => (
    Object.prototype.hasOwnProperty.call(order, key) && order[key] !== "" && order[key] != null
  ));
}

export function calculatePaymentSummary(totalValue, cashValue) {
  const total = asMoney(totalValue);
  const cashReceived = asMoney(cashValue);
  const changeAmount = Math.max(cashReceived - total, 0);
  const outstandingAmount = Math.max(total - cashReceived, 0);
  return {
    cashReceived,
    changeAmount,
    outstandingAmount,
    paymentStatus: outstandingAmount === 0 && total > 0 ? "paid" : "unpaid",
  };
}

export function getOrderPaymentSummary(order) {
  const total = asMoney(order?.total);
  const paymentAware = hasOrderPaymentData(order);
  if (!paymentAware) {
    return {
      paymentAware: false,
      cashReceived: 0,
      changeAmount: 0,
      outstandingAmount: order?.paymentStatus === "paid" ? 0 : total,
      appliedAmount: order?.paymentStatus === "paid" ? total : 0,
      paymentStatus: String(order?.paymentStatus || "unpaid"),
    };
  }

  const cashReceived = asMoney(order.cashReceived);
  const changeAmount = asMoney(order.changeAmount);
  const outstandingAmount = asMoney(order.outstandingAmount);
  return {
    paymentAware: true,
    cashReceived,
    changeAmount,
    outstandingAmount,
    appliedAmount: Math.max(cashReceived - changeAmount, 0),
    paymentStatus: outstandingAmount === 0 && total > 0 ? "paid" : "unpaid",
  };
}

export function makeOrderPaymentRequestId() {
  const nonce = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().replace(/-/g, "")
    : `${Date.now()}${Math.random().toString(16).slice(2)}`;
  return `PAYREQ-${nonce}`.slice(0, 100);
}
