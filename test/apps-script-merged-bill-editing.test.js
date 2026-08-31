import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

function loadContext() {
  const context = vm.createContext({});
  new vm.Script(source).runInContext(context);
  vm.runInContext("withScriptLock_ = (callback) => callback();", context);
  return context;
}

function orderInput(overrides = {}) {
  return {
    orderId: "TST-QA-ORD-MERGED-001",
    expectedUpdatedAt: "order-v1",
    paymentStatus: "unpaid",
    deliveryStatus: "pending",
    orderStatus: "active",
    items: [{ productId: "TST-QA-P001", amount: 7200, price: 120, weight: 60 }],
    ...overrides,
  };
}

test("paid merged bills reject source edits and unpaid merged edits require Manager or Admin", () => {
  const context = loadContext();
  context.__link = {
    bill: { mergedBillId: "TST-QA-MBL-001", status: "active", paymentStatus: "paid" },
    line: { mergedBillId: "TST-QA-MBL-001", sourceOrderId: "TST-QA-ORD-MERGED-001" },
  };
  context.__sellers = [
    { id: "TST-QA-SELLER", name: "Seller", role: "Seller", active: true },
    { id: "TST-QA-MANAGER", name: "Manager", role: "Manager", active: true },
  ];
  vm.runInContext(`
    validateOrder_ = (order) => ({ ...order });
    getActiveMergedBillLinkForOrder_ = () => __link;
    readObjects_ = (sheetName) => sheetName === "Sellers" ? __sellers : [];
    saveOrderWithItemsLocked_ = () => { throw new Error("save must not run while locked"); };
  `, context);
  const updateOrder = vm.runInContext("updateOrder_", context);

  assert.throws(
    () => updateOrder(orderInput(), { sellerId: "TST-QA-MANAGER" }),
    (error) => error.code === "MERGED_BILL_PAID_LOCKED"
  );

  context.__link.bill.paymentStatus = "unpaid";
  assert.throws(
    () => updateOrder(orderInput(), { sellerId: "TST-QA-SELLER" }),
    (error) => error.code === "FORBIDDEN"
  );
});

test("unpaid merged source edits return a reconciled merged bill", () => {
  const context = loadContext();
  context.__link = {
    bill: { mergedBillId: "TST-QA-MBL-002", status: "active", paymentStatus: "unpaid" },
    line: { mergedBillId: "TST-QA-MBL-002", sourceOrderId: "TST-QA-ORD-MERGED-001" },
  };
  context.__sellers = [{ id: "TST-QA-MANAGER", name: "Manager", role: "Manager", active: true }];
  vm.runInContext(`
    validateOrder_ = (order) => ({ ...order });
    getActiveMergedBillLinkForOrder_ = () => __link;
    readObjects_ = (sheetName) => sheetName === "Sellers" ? __sellers : [];
    saveOrderWithItemsLocked_ = () => ({ ok: true, entityType: "order", orderId: "TST-QA-ORD-MERGED-001", total: 7500, updatedAt: "order-v2" });
    syncMergedBillAfterSourceOrderUpdate_ = (_link, sourceTotal, sourceUpdatedAt) => ({
      mergedBillId: "TST-QA-MBL-002",
      total: sourceTotal + 7200,
      paymentStatus: "unpaid",
      status: "active",
      updatedAt: sourceUpdatedAt,
      lines: [],
    });
  `, context);
  const updateOrder = vm.runInContext("updateOrder_", context);
  const result = updateOrder(orderInput(), { sellerId: "TST-QA-MANAGER" });

  assert.equal(result.total, 7500);
  assert.equal(result.updatedAt, "order-v2");
  assert.equal(result.mergedBill.total, 14700);
  assert.equal(result.mergedBill.updatedAt, "order-v2");
});

test("delivery updates reconcile an unpaid merge while source payment remains controlled", () => {
  const context = loadContext();
  context.__link = {
    bill: { mergedBillId: "TST-QA-MBL-STATUS", customerId: "TST-QA-C001", status: "active", paymentStatus: "unpaid" },
    line: { mergedBillId: "TST-QA-MBL-STATUS", sourceOrderId: "TST-QA-ORD-MERGED-001" },
  };
  context.__orders = [{
    orderId: "TST-QA-ORD-MERGED-001",
    customerId: "TST-QA-C001",
    total: 7200,
    paymentStatus: "unpaid",
    deliveryStatus: "pending",
    orderStatus: "active",
    updatedAt: "order-v1",
  }];
  context.__sellers = [{ id: "TST-QA-MANAGER", name: "Manager", role: "Manager", active: true }];
  context.__writes = [];
  vm.runInContext(`
    getActiveMergedBillLinkForOrder_ = () => __link;
    readObjects_ = (sheetName) => sheetName === "Orders" ? __orders : sheetName === "Sellers" ? __sellers : [];
    upsertRow_ = (sheetName, keyName, update) => { __writes.push({ sheetName, keyName, update: { ...update } }); return { ok: true }; };
    syncMergedBillAfterSourceOrderUpdate_ = (_link, sourceTotal, sourceUpdatedAt) => ({
      mergedBillId: "TST-QA-MBL-STATUS",
      total: sourceTotal,
      paymentStatus: "unpaid",
      status: "active",
      updatedAt: sourceUpdatedAt,
      lines: [],
    });
  `, context);
  const updateStatus = vm.runInContext("updateOrderStatus_", context);
  const actor = { sellerId: "TST-QA-MANAGER" };
  const delivered = updateStatus({
    orderId: "TST-QA-ORD-MERGED-001",
    paymentStatus: "unpaid",
    deliveryStatus: "delivered",
    orderStatus: "active",
    expectedUpdatedAt: "order-v1",
    actor,
  });
  assert.equal(delivered.mergedBill.paymentStatus, "unpaid");
  assert.equal(context.__writes[0].update.deliveryStatus, "delivered");

  assert.throws(
    () => updateStatus({
      orderId: "TST-QA-ORD-MERGED-001",
      paymentStatus: "paid",
      deliveryStatus: "delivered",
      orderStatus: "completed",
      expectedUpdatedAt: "order-v1",
      actor,
    }),
    (error) => error.code === "MERGED_BILL_PAYMENT_CONTROLLED"
  );
});

test("reversing merged payment updates every source version and allows paying again", () => {
  const context = loadContext();
  context.__tables = {
    MergedBills: [{
      mergedBillId: "TST-QA-MBL-003",
      customerId: "TST-QA-C001",
      total: 14400,
      paymentStatus: "paid",
      status: "active",
      updatedAt: "merged-v1",
    }],
    MergedBillLines: [
      { mergedBillId: "TST-QA-MBL-003", sourceOrderId: "TST-QA-ORD-001", sourceTotal: 7200, sourceUpdatedAt: "legacy-before-paid", sortOrder: 1 },
      { mergedBillId: "TST-QA-MBL-003", sourceOrderId: "TST-QA-ORD-002", sourceTotal: 7200, sourceUpdatedAt: "legacy-before-paid", sortOrder: 2 },
    ],
    Orders: [
      { orderId: "TST-QA-ORD-001", total: 7200, paymentStatus: "paid", deliveryStatus: "delivered", orderStatus: "completed", updatedAt: "paid-v1" },
      { orderId: "TST-QA-ORD-002", total: 7200, paymentStatus: "paid", deliveryStatus: "pickup", orderStatus: "active", updatedAt: "paid-v1" },
    ],
  };
  vm.runInContext(`
    assertMergedBillActor_ = () => ({ id: "TST-QA-MANAGER", name: "Manager" });
    assertMergedBillsSchemaAvailable_ = () => {};
    readObjects_ = (sheetName) => __tables[sheetName] || [];
    upsertRow_ = (sheetName, keyName, update) => {
      const row = (__tables[sheetName] || []).find((item) => String(item[keyName]) === String(update[keyName]));
      if (!row) throw new Error("missing row");
      Object.assign(row, update);
      return { ok: true, id: update[keyName] };
    };
    updateMergedBillLineSnapshot_ = (mergedBillId, sourceOrderId, sourceTotal, sourceUpdatedAt) => {
      const line = __tables.MergedBillLines.find((item) => item.mergedBillId === mergedBillId && item.sourceOrderId === sourceOrderId);
      if (!line) throw new Error("missing line");
      Object.assign(line, { sourceTotal, sourceUpdatedAt });
    };
  `, context);
  const updateStatus = vm.runInContext("updateMergedBillStatus_", context);

  const reversed = updateStatus({
    mergedBillId: "TST-QA-MBL-003",
    paymentStatus: "unpaid",
    expectedUpdatedAt: "merged-v1",
    actor: { sellerId: "TST-QA-MANAGER" },
  });
  assert.equal(reversed.mergedBill.paymentStatus, "unpaid");
  assert.equal(reversed.sourceOrders.length, 2);
  assert.ok(reversed.sourceOrders.every((order) => order.paymentStatus === "unpaid"));
  assert.ok(context.__tables.MergedBillLines.every((line) => line.sourceUpdatedAt === reversed.mergedBill.updatedAt));
  assert.ok(context.__tables.Orders.every((order) => order.updatedAt === reversed.mergedBill.updatedAt));

  const paidAgain = updateStatus({
    mergedBillId: "TST-QA-MBL-003",
    paymentStatus: "paid",
    expectedUpdatedAt: reversed.mergedBill.updatedAt,
    actor: { sellerId: "TST-QA-MANAGER" },
  });
  assert.equal(paidAgain.mergedBill.paymentStatus, "paid");
  assert.ok(paidAgain.sourceOrders.every((order) => order.paymentStatus === "paid"));
  assert.ok(paidAgain.sourceOrders.every((order) => order.orderStatus === "completed"));
  assert.ok(context.__tables.MergedBillLines.every((line) => line.sourceUpdatedAt === paidAgain.mergedBill.updatedAt));
});
