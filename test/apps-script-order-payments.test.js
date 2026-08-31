import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

function loadContext() {
  const context = vm.createContext({});
  new vm.Script(source).runInContext(context);
  return context;
}

test("Apps Script payment arithmetic preserves the ledger invariant", () => {
  const context = loadContext();
  const calculate = vm.runInContext("calculatePaymentAmounts_", context);

  assert.deepEqual({ ...calculate(850, 0, 0, 1000) }, {
    cashReceived: 1000,
    changeAmount: 150,
    outstandingAmount: 0,
    appliedAmount: 850,
    paymentChangeAmount: 150,
  });
  const first = calculate(850, 0, 0, 500);
  const second = calculate(850, first.cashReceived, first.changeAmount, 400);
  assert.deepEqual({ ...second }, {
    cashReceived: 900,
    changeAmount: 50,
    outstandingAmount: 0,
    appliedAmount: 350,
    paymentChangeAmount: 50,
  });
  assert.equal(second.cashReceived - second.changeAmount + second.outstandingAmount, 850);
});

test("recordOrderPayment retry completes a pending ledger row without applying cash twice", () => {
  const context = loadContext();
  context.__orders = [{
    orderId: "TST-QA-PAY-ORDER-001",
    total: 850,
    paymentStatus: "unpaid",
    deliveryStatus: "pickup",
    orderStatus: "active",
    cashReceived: 500,
    changeAmount: 0,
    outstandingAmount: 350,
    updatedAt: "2026-08-28T01:00:00.000Z",
  }];
  context.__payments = [];
  context.__failActivationOnce = true;
  vm.runInContext(`
    withScriptLock_ = (callback) => callback();
    assertOrderPaymentsSchemaAvailable_ = () => {};
    assertPaymentActor_ = () => ({ id: "TST-QA-S001", name: "QA", role: "Seller" });
    getActiveMergedBillLinkForOrder_ = () => null;
    readOrderItemsByOrderId_ = () => [];
    readObjects_ = (sheetName) => sheetName === "Orders" ? __orders : sheetName === "OrderPayments" ? __payments : [];
    appendOrderPaymentLocked_ = (input) => {
      const row = {
        paymentId: "TST-QA-PMT-001",
        ...input,
        actorId: input.actor.id,
        actorName: input.actor.name,
        status: input.status || "active",
        voidedAt: "",
      };
      __payments.push(row);
      return toPublicOrderPayment_(row);
    };
    upsertRow_ = (sheetName, keyName, patch) => {
      const rows = sheetName === "Orders" ? __orders : __payments;
      const index = rows.findIndex((row) => String(row[keyName]) === String(patch[keyName]));
      if (sheetName === "OrderPayments" && patch.status === "active" && __failActivationOnce) {
        __failActivationOnce = false;
        throw apiError_("INJECTED_FAILURE", "activation failed");
      }
      rows[index] = { ...rows[index], ...patch };
    };
  `, context);

  const recordPayment = vm.runInContext("recordOrderPayment_", context);
  const request = {
    orderId: "TST-QA-PAY-ORDER-001",
    receivedAmount: 400,
    clientRequestId: "TST-QA-PAY-REQ-0001",
    expectedUpdatedAt: "2026-08-28T01:00:00.000Z",
    actor: { id: "IGNORED" },
  };

  assert.throws(() => recordPayment(request), /activation failed/);
  assert.equal(context.__orders[0].cashReceived, 900);
  assert.equal(context.__orders[0].changeAmount, 50);
  assert.equal(context.__orders[0].outstandingAmount, 0);
  assert.equal(context.__payments[0].status, "pending");

  const retry = recordPayment(request);
  assert.equal(retry.deduplicated, true);
  assert.equal(retry.order.cashReceived, 900);
  assert.equal(retry.order.changeAmount, 50);
  assert.equal(retry.payment.status, "active");
  assert.equal(context.__payments.length, 1);
});

test("createOrder retry repairs a missing initial ledger row and missing item rows", () => {
  const context = loadContext();
  context.__orders = [{
    orderId: "TST-QA-PAY-ORDER-002",
    clientRequestId: "TST-QA-CREATE-REQ-0002",
    customerId: "GENERAL_CUSTOMER",
    total: 850,
    paymentStatus: "paid",
    cashReceived: 1000,
    changeAmount: 150,
    outstandingAmount: 0,
    createdAt: "2026-08-28T02:00:00.000Z",
    updatedAt: "2026-08-28T02:00:00.000Z",
  }];
  context.__payments = [];
  context.__items = [];
  vm.runInContext(`
    withScriptLock_ = (callback) => callback();
    getSpreadsheet_ = () => ({});
    getSheetFromSpreadsheet_ = () => ({});
    validateOrder_ = (order) => order;
    assertPaymentActor_ = () => ({ id: "TST-QA-S001", name: "QA", role: "Seller" });
    ensureSheetHeaders_ = () => {};
    findOrderByClientRequestId_ = () => __orders[0];
    normalizeOrderItemsFromCatalog_ = (items) => items;
    readOrderItemsByOrderId_ = () => __items;
    readObjects_ = (sheetName) => sheetName === "OrderPayments" ? __payments : sheetName === "Orders" ? __orders : [];
    appendOrderItems_ = (_orderId, items) => { __items.push(...items); };
    appendOrderPaymentLocked_ = (input) => {
      const row = { paymentId: "TST-QA-PMT-002", ...input, status: "active", voidedAt: "" };
      __payments.push(row);
      return toPublicOrderPayment_(row);
    };
  `, context);

  const createOrder = vm.runInContext("createOrder_", context);
  const result = createOrder({
    clientRequestId: "TST-QA-CREATE-REQ-0002",
    customerId: "GENERAL_CUSTOMER",
    customerName: "ลูกค้าทั่วไป",
    paymentStatus: "paid",
    cashReceivedProvided: true,
    cashReceived: 1000,
    items: [{ productId: "TST-QA-P001", name: "หมู", amount: 850, weight: 8.5, price: 100 }],
  }, { id: "TST-QA-S001" });

  assert.equal(result.deduplicated, true);
  assert.equal(context.__items.length, 1);
  assert.equal(context.__payments.length, 1);
  assert.equal(context.__payments[0].receivedAmount, 1000);
  assert.equal(context.__payments[0].appliedAmount, 850);
  assert.equal(context.__payments[0].changeAmount, 150);
});

test("payment migration stays editor-only and additive", () => {
  const context = loadContext();
  const apiActions = source.match(/const\s+API_ACTIONS\s*=\s*\{[\s\S]*?\n\};/)?.[0] || "";
  const ordersHeaders = [...vm.runInContext("SHEETS.Orders", context)];
  const paymentHeaders = [...vm.runInContext("SHEETS.OrderPayments", context)];
  const mergedLineHeaders = [...vm.runInContext("SHEETS.MergedBillLines", context)];
  assert.deepEqual(ordersHeaders.slice(-3), ["cashReceived", "changeAmount", "outstandingAmount"]);
  assert.deepEqual(paymentHeaders, [
    "paymentId", "clientRequestId", "orderId", "receivedAmount", "appliedAmount", "changeAmount",
    "actorId", "actorName", "sourceType", "sourceId", "status", "createdAt", "voidedAt",
  ]);
  assert.equal(mergedLineHeaders.at(-1), "sourceOutstanding");
  assert.match(source, /function migrateOrderPaymentsSchema\(\)/);
  assert.doesNotMatch(apiActions, /migrateOrderPaymentsSchema\s*:/);
  assert.doesNotMatch(source.match(/function migrateOrderPaymentsSchema\(\)[\s\S]*?\n\}/)?.[0] || "", /\.clear\s*\(/);
});
