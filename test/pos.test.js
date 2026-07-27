import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCalendarDays,
  calculateOrderLine,
  getNextEntityId,
  getNextOrderId,
  getReceiptTotals,
  normalizeCustomers,
  parseAmountExpression,
  parseSavedProductIds,
} from "../src/domain/pos.js";

test("calculateOrderLine derives weight from amount and price", () => {
  const result = calculateOrderLine({
    amount: "180+90",
    price: "180",
    drivers: ["amount", "price"],
  });

  assert.equal(result.amount, 270);
  assert.equal(result.weight, 1.5);
  assert.equal(result.mode, "amount-price");
});

test("parseAmountExpression ignores invalid and non-positive terms", () => {
  assert.equal(parseAmountExpression("100 + bad + 25.5 + 0"), 125.5);
});

test("saved product ids are normalized and deduplicated", () => {
  assert.deepEqual(parseSavedProductIds('["P001","P001"," P002 ",""]'), ["P001", "P002"]);
});

test("customer sheet values are normalized", () => {
  const customers = normalizeCustomers([
    { id: 1, name: "ร้าน A", customPrices: '{"P001":180}', savedProducts: '["P001"]' },
  ]);

  assert.deepEqual(customers[0].customPrices, { P001: 180 });
  assert.deepEqual(customers[0].savedProductIds, ["P001"]);
});

test("entity ids continue from the highest matching prefix", () => {
  assert.equal(getNextEntityId([{ id: "C002" }, { id: "C010" }, { id: "S999" }], "C"), "C011");
});

test("order ids increment within the selected date", () => {
  const date = new Date(2026, 6, 5, 12, 0, 0);
  const orders = [
    { orderId: "ORD-20260705-001", createdAt: date.toISOString() },
    { orderId: "ORD-20260705-003", createdAt: date.toISOString() },
  ];

  assert.equal(getNextOrderId(orders, date), "ORD-20260705-004");
});

test("receipt totals preserve explicit saved total and rounding", () => {
  assert.deepEqual(getReceiptTotals([{ amount: 100.75 }, { amount: 25.5 }], 126), {
    subtotal: 126.25,
    total: 126,
    roundingAmount: 0.25,
  });
});

test("calendar includes leading placeholders and day summaries", () => {
  const days = buildCalendarDays(
    "2026-07-01",
    { "2026-07-05": { count: 2 } },
    new Date(2026, 6, 5)
  );

  const julyFifth = days.find((day) => day?.key === "2026-07-05");
  assert.equal(days.filter((day) => day === null).length, 3);
  assert.equal(julyFifth.isToday, true);
  assert.deepEqual(julyFifth.summary, { count: 2 });
});
