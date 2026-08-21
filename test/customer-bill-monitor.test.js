import test from "node:test";
import assert from "node:assert/strict";
import { buildCustomerBillMonitor, sortOrdersNewestFirst } from "../src/features/dashboard/customerBillMonitor.js";

const GENERAL_CUSTOMER_ID = "GENERAL_CUSTOMER";
const customers = [
  { id: "C001", name: "เจ๊ยิ้งใหม่", category: " Food " },
  { id: "C002", name: "เจ๊ปู", category: "" },
  { id: "C003", name: "ลูกค้าศูนย์บิล", category: "food" },
  { id: "C004", name: "ร้านไทย", category: "ร้าน   กะเพรา" },
];

const orders = [
  { orderId: "ORD-20260820-001", customerId: "C001", customerName: "ชื่อเก่า", createdAt: "2026-08-20T02:00:00.000Z" },
  { orderId: "ORD-20260821-001", customerId: "C001", customerName: "ชื่อเก่า", createdAt: "2026-08-21T02:00:00.000Z" },
  { orderId: "ORD-20260819-001", customerName: " เจ๊ปู " },
  { orderId: "ORD-20260818-001", customerId: "DELETED", customerName: "เจ๊ปู" },
  { orderId: "ORD-20260817-001", customerName: "ลูกค้าที่ลบแล้ว" },
  { orderId: "ORD-20260816-001", customerId: GENERAL_CUSTOMER_ID, customerName: "ลูกค้าทั่วไป" },
  { orderId: "ORD-20260815-001", customerName: "ลูกค้าทั่วไป" },
];

test("customer bill monitor builds Thai-sorted deduplicated category hierarchy", () => {
  const monitor = buildCustomerBillMonitor(customers, orders, GENERAL_CUSTOMER_ID);

  assert.deepEqual(monitor.categories.map((category) => category.label), [
    "ลูกค้าทั่วไป",
    "ร้าน กะเพรา",
    "Food",
    "ยังไม่จัดหมวดหมู่",
  ]);

  const food = monitor.categoryByKey.get("category:food");
  assert.equal(food.customerCount, 2);
  assert.equal(food.billCount, 2);
  assert.deepEqual(food.customers.map((customer) => customer.name), ["เจ๊ยิ้งใหม่", "ลูกค้าศูนย์บิล"]);
  assert.equal(food.customers.find((customer) => customer.id === "C003").billCount, 0);
});

test("orders associate by id first and only fall back to normalized name when id is missing", () => {
  const monitor = buildCustomerBillMonitor(customers, orders, GENERAL_CUSTOMER_ID);
  const food = monitor.categoryByKey.get("category:food");
  const currentCustomer = food.customers.find((customer) => customer.id === "C001");
  assert.equal(currentCustomer.name, "เจ๊ยิ้งใหม่");
  assert.deepEqual(currentCustomer.orders.map((order) => order.orderId), [
    "ORD-20260821-001",
    "ORD-20260820-001",
  ]);

  const unassigned = monitor.categoryByKey.get("unassigned");
  const currentLegacyCustomer = unassigned.customers.find((customer) => customer.id === "C002");
  assert.deepEqual(currentLegacyCustomer.orders.map((order) => order.orderId), ["ORD-20260819-001"]);
  assert.equal(unassigned.customers.some((customer) => customer.key === "synthetic:id:DELETED"), true);
  assert.equal(unassigned.customers.find((customer) => customer.key === "synthetic:id:DELETED").synthetic, true);
});

test("general and unknown customers have separate stable groups with bill counts", () => {
  const monitor = buildCustomerBillMonitor(customers, orders, GENERAL_CUSTOMER_ID);
  const general = monitor.categoryByKey.get("general");
  const unassigned = monitor.categoryByKey.get("unassigned");

  assert.equal(general.customerCount, 1);
  assert.equal(general.billCount, 2);
  assert.equal(unassigned.customerCount, 3);
  assert.equal(unassigned.billCount, 3);
  assert.equal(unassigned.customers.filter((customer) => customer.synthetic).length, 2);
});

test("newest-first sorting is deterministic and does not mutate source orders", () => {
  const source = [
    { orderId: "ORD-20260820-001" },
    { orderId: "ORD-20260821-001" },
    { orderId: "ORD-20260820-003" },
  ];
  const sorted = sortOrdersNewestFirst(source);
  assert.deepEqual(sorted.map((order) => order.orderId), [
    "ORD-20260821-001",
    "ORD-20260820-003",
    "ORD-20260820-001",
  ]);
  assert.deepEqual(source.map((order) => order.orderId), [
    "ORD-20260820-001",
    "ORD-20260821-001",
    "ORD-20260820-003",
  ]);
});
