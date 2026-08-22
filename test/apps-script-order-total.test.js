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

test("Apps Script create and update round fractional order totals up", () => {
  const context = loadContext();
  context.__orderWrites = [];
  context.__existingOrders = [];
  vm.runInContext(`
    normalizeOrderItemsFromCatalog_ = (items) => items.map((item) => ({ ...item }));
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
  assert.equal(context.__orderWrites[0].row.total, 501);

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

test("Apps Script order rounding tolerates floating point noise around whole baht", () => {
  const context = loadContext();
  const ceilOrderTotal = vm.runInContext("ceilOrderTotal_", context);

  assert.equal(ceilOrderTotal(500), 500);
  assert.equal(ceilOrderTotal(500.00000000000006), 500);
  assert.equal(ceilOrderTotal(500.0001), 501);
});
