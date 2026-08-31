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

function baseOrder(overrides = {}) {
  return {
    orderId: "TST-QA-ORD-ROUND-UP-001",
    clientRequestId: "TST-QA-REQ-ROUND-UP-001",
    sellerId: "TST-QA-SELLER",
    seller: "TST QA",
    customerId: "GENERAL_CUSTOMER",
    customerName: "ลูกค้าทั่วไป",
    paymentStatus: "paid",
    deliveryStatus: "pickup",
    orderStatus: "completed",
    createdAt: "2026-08-22T01:00:00.000Z",
    items: [{ productId: "TST-QA-P001", amount: 500.4, price: 100, weight: 5.004 }],
    ...overrides,
  };
}

test("Apps Script create and update sum half-up rounded line amounts", () => {
  const context = loadContext();
  context.__orderWrites = [];
  context.__existingOrders = [];
  vm.runInContext(`
    normalizeOrderItemsFromCatalog_ = (items) => items.map((item) => ({ ...item, amount: roundOrderLineAmount_(item.amount) }));
    resolveCustomerName_ = (_customerId, customerName, fallbackName) => customerName || fallbackName || "ลูกค้าทั่วไป";
    appendObject_ = (_sheet, _headers, row) => __orderWrites.push({ type: "create", row: { ...row } });
    appendOrderItems_ = () => {};
    readObjects_ = (sheetName) => sheetName === "Orders" ? __existingOrders : [];
    assertVersion_ = () => {};
    upsertRow_ = (_sheetName, _keyName, row) => __orderWrites.push({ type: "update", row: { ...row } });
    replaceOrderItems_ = () => {};
  `, context);

  const appendOrder = vm.runInContext("appendNewOrderLocked_", context);
  const updateOrder = vm.runInContext("saveOrderWithItemsLocked_", context);

  appendOrder(baseOrder(), {}, {});
  assert.equal(context.__orderWrites[0].type, "create");
  assert.equal(context.__orderWrites[0].row.total, 500);

  context.__existingOrders = [{
    ...baseOrder(),
    total: 501,
    updatedAt: "2026-08-22T01:05:00.000Z",
  }];
  updateOrder(baseOrder({
    expectedUpdatedAt: "2026-08-22T01:05:00.000Z",
    items: [
      { productId: "TST-QA-P001", amount: 500.8, price: 100, weight: 5.008 },
      { productId: "TST-QA-P002", amount: 500.1, price: 100, weight: 5.001 },
    ],
  }), "2026-08-22T01:05:00.000Z");

  assert.equal(context.__orderWrites[1].type, "update");
  assert.equal(context.__orderWrites[1].row.total, 1001);
});

test("Apps Script line amount rounding uses half-up boundaries and tolerates floating noise", () => {
  const context = loadContext();
  const roundOrderLineAmount = vm.runInContext("roundOrderLineAmount_", context);
  const sumOrderAmounts = vm.runInContext("sumOrderAmounts_", context);

  assert.equal(roundOrderLineAmount(264.49), 264);
  assert.equal(roundOrderLineAmount(264.5), 265);
  assert.equal(roundOrderLineAmount(264.96), 265);
  assert.equal(roundOrderLineAmount(500.00000000000006), 500);
  assert.equal(sumOrderAmounts([264, 265, 500]), 1029);
});

test("Apps Script recomputes and persists a rounded line amount from weight and price", () => {
  const context = loadContext();
  vm.runInContext("readObjects_ = () => [];", context);
  const normalizeOrderItems = vm.runInContext("normalizeOrderItemsFromCatalog_", context);

  const items = normalizeOrderItems([{
    productId: "CUSTOM_TST_QA_ROUNDING",
    name: "TST-QA rounding item",
    amount: 1,
    weight: 5.52,
    price: 48,
  }]);

  assert.equal(items[0].amount, 265);
  assert.equal(items[0].weight, 5.52);
  assert.equal(items[0].price, 48);
});
