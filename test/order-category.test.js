import test from "node:test";
import assert from "node:assert/strict";
import {
  buildOrderCategorySummary,
  filterOrdersForList,
  orderCategoryFilterIsAvailable,
  resolveOrderCategory,
} from "../src/features/orders/orderCategory.js";

const GENERAL_CUSTOMER_ID = "GENERAL_CUSTOMER";
const customers = [
  { id: "C001", name: "เจ๊ยิ้ง", category: "ร้าน   กะเพรา" },
  { id: "C002", name: "เจ๊ปู", category: " Food " },
  { id: "C003", name: "เจ๊ไก่", category: "food" },
  { id: "C004", name: "เจ๊ยุ้ย", category: "" },
];

test("order categories prefer customer id and only fall back to name for legacy orders", () => {
  assert.equal(
    resolveOrderCategory({ customerId: "C001", customerName: "ชื่อเก่า" }, customers).value,
    "category:ร้าน กะเพรา"
  );
  assert.equal(
    resolveOrderCategory({ customerName: "  เจ๊ปู " }, customers).value,
    "category:food"
  );
  assert.equal(
    resolveOrderCategory({ customerId: "DELETED", customerName: "เจ๊ปู" }, customers).value,
    "unassigned"
  );
});

test("general, deleted, unknown, and blank customers use stable pseudo-categories", () => {
  assert.equal(
    resolveOrderCategory({ customerId: GENERAL_CUSTOMER_ID }, customers, GENERAL_CUSTOMER_ID).value,
    "general"
  );
  assert.equal(resolveOrderCategory({ customerName: "ลูกค้าทั่วไป" }, customers).value, "general");
  assert.equal(resolveOrderCategory({ customerId: "C004" }, customers).value, "unassigned");
  assert.equal(resolveOrderCategory({ customerName: "ลูกค้าที่ลบแล้ว" }, customers).value, "unassigned");
});

test("order category counts deduplicate case and spaces and remain independent from other filters", () => {
  const selectedDayOrders = [
    { orderId: "ORD-005", customerId: "C001" },
    { orderId: "ORD-004", customerId: "C002" },
    { orderId: "ORD-003", customerId: "C003" },
    { orderId: "ORD-002", customerId: GENERAL_CUSTOMER_ID },
    { orderId: "ORD-001", customerId: "DELETED" },
  ];
  const summary = buildOrderCategorySummary(selectedDayOrders, customers, GENERAL_CUSTOMER_ID);

  assert.equal(summary.totalCount, 5);
  assert.deepEqual(summary.categories.map(({ label, count }) => ({ label, count })), [
    { label: "ร้าน กะเพรา", count: 1 },
    { label: "Food", count: 2 },
  ]);
  assert.equal(summary.generalCount, 1);
  assert.equal(summary.unassignedCount, 1);
  assert.equal(orderCategoryFilterIsAvailable("category:food", summary), true);
  assert.equal(orderCategoryFilterIsAvailable("category:missing", summary), false);
});

test("list filtering combines search, status, and category without changing newest-first order", () => {
  const orders = [
    { orderId: "ORD-003", customerId: "C002", customerName: "เจ๊ปู", seller: "RYU", orderStatus: "active", paymentStatus: "unpaid", deliveryStatus: "pending" },
    { orderId: "ORD-002", customerId: "C003", customerName: "เจ๊ไก่", seller: "SEA", orderStatus: "completed", paymentStatus: "paid", deliveryStatus: "delivered" },
    { orderId: "ORD-001", customerId: "C001", customerName: "เจ๊ยิ้ง", seller: "RYU", orderStatus: "active", paymentStatus: "unpaid", deliveryStatus: "pending" },
  ];

  const filtered = filterOrdersForList({
    orders,
    search: "เจ๊",
    statusFilter: "unpaid",
    categoryFilter: "category:food",
    customers,
  });
  assert.deepEqual(filtered.map((order) => order.orderId), ["ORD-003"]);

  const sameOrder = filterOrdersForList({ orders, customers });
  assert.deepEqual(sameOrder.map((order) => order.orderId), ["ORD-003", "ORD-002", "ORD-001"]);
});
