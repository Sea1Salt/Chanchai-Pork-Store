import test from "node:test";
import assert from "node:assert/strict";
import {
  calculatePaymentSummary,
  getOrderPaymentSummary,
  hasOrderPaymentData,
} from "../src/features/payments/orderPayments.js";

test("checkout payment summary calculates exact, change, and partial payment", () => {
  assert.deepEqual(calculatePaymentSummary(850, 850), {
    cashReceived: 850,
    changeAmount: 0,
    outstandingAmount: 0,
    paymentStatus: "paid",
  });
  assert.deepEqual(calculatePaymentSummary(850, 1000), {
    cashReceived: 1000,
    changeAmount: 150,
    outstandingAmount: 0,
    paymentStatus: "paid",
  });
  assert.deepEqual(calculatePaymentSummary(850, 500), {
    cashReceived: 500,
    changeAmount: 0,
    outstandingAmount: 350,
    paymentStatus: "unpaid",
  });
});

test("legacy orders derive outstanding without inventing persisted payment fields", () => {
  const unpaid = getOrderPaymentSummary({ total: 850, paymentStatus: "unpaid" });
  const paid = getOrderPaymentSummary({ total: 850, paymentStatus: "paid" });

  assert.equal(hasOrderPaymentData({ total: 850 }), false);
  assert.equal(hasOrderPaymentData({ total: 850, cashReceived: 500 }), false);
  assert.deepEqual(unpaid, {
    paymentAware: false,
    cashReceived: 0,
    changeAmount: 0,
    outstandingAmount: 850,
    appliedAmount: 0,
    paymentStatus: "unpaid",
  });
  assert.equal(paid.paymentAware, false);
  assert.equal(paid.appliedAmount, 850);
  assert.equal(paid.outstandingAmount, 0);
});

test("payment-aware order keeps cumulative received, change, and outstanding", () => {
  const summary = getOrderPaymentSummary({
    total: 850,
    paymentStatus: "paid",
    cashReceived: 900,
    changeAmount: 50,
    outstandingAmount: 0,
  });

  assert.equal(summary.paymentAware, true);
  assert.equal(summary.appliedAmount, 850);
  assert.equal(summary.cashReceived - summary.changeAmount + summary.outstandingAmount, 850);
});
