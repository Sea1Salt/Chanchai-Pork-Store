import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCalendarDays,
  calculateOrderLine,
  calculateSalesOrderLine,
  commitNumericExpression,
  countCustomerCategories,
  customerMatchesCategoryFilter,
  dedupeCustomerCategories,
  evaluateNumericExpression,
  getBillTotals,
  getCustomerCategoryFilterValue,
  getCustomerCategoryValidationError,
  getNextEntityId,
  getNextOrderId,
  getReceiptTotals,
  normalizeCustomers,
  normalizeCustomerCategory,
  limitExpressionFractionDigits,
  parseAmountExpression,
  parseSavedProductIds,
  roundOrderLineAmount,
} from "../src/domain/pos.js";
import {
  buildReceiptItems,
  calculateReceiptLine,
  floorReceiptLineAmount,
  getNextReceiptId,
  getReceiptDateKey,
  limitReceiptWeightInput,
  normalizeReceiptAmountInput,
  normalizePorkReceipts,
  normalizeReceiptForSync,
  receiptItemsAreValid,
  roundReceiptWeight,
  roundReceiptUnitCost,
  summarizeReceiptItems,
} from "../src/features/receiving/receivingDomain.js";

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

test("numeric expressions accept decimals, whitespace, addition, and subtraction", () => {
  assert.deepEqual(evaluateNumericExpression("  .5 + 1.25 - .25  "), {
    status: "valid",
    value: 1.5,
  });
  assert.equal(parseAmountExpression("100 + 20 - 5"), 115);
});

test("numeric expressions reject malformed, incomplete, and negative results", () => {
  assert.deepEqual(evaluateNumericExpression("100+"), { status: "incomplete", value: 0 });
  assert.deepEqual(evaluateNumericExpression("100++20"), { status: "invalid", value: 0 });
  assert.deepEqual(evaluateNumericExpression("100--20"), { status: "invalid", value: 0 });
  assert.deepEqual(evaluateNumericExpression("100 + bad + 25.5"), { status: "invalid", value: 0 });
  assert.deepEqual(evaluateNumericExpression("5-10"), { status: "invalid", value: 0 });
  assert.equal(parseAmountExpression("100 + bad + 25.5 + 0"), 0);
});

test("numeric expression commit preserves empty and zero and rounds valid totals", () => {
  assert.deepEqual(evaluateNumericExpression("   "), { status: "empty", value: 0 });
  assert.deepEqual(commitNumericExpression("   ", 3), { ok: true, value: "", number: 0 });
  assert.deepEqual(commitNumericExpression("0", 3), { ok: true, value: "0", number: 0 });
  assert.deepEqual(commitNumericExpression("1.23456", 3), { ok: true, value: "1.235", number: 1.235 });
  assert.deepEqual(commitNumericExpression("264.49", 0), { ok: true, value: "264", number: 264 });
  assert.deepEqual(commitNumericExpression("264.50", 0), { ok: true, value: "265", number: 265 });
  assert.deepEqual(commitNumericExpression("100+", 3), { ok: false, value: "100+", number: 0 });
});

test("fraction limiting applies independently to every expression operand", () => {
  assert.equal(
    limitExpressionFractionDigits("1.2349 + .56789 - 2.0008", 3),
    "1.234 + .567 - 2.000"
  );
});

test("calculateOrderLine evaluates expressions in every driver pair", () => {
  assert.deepEqual(
    calculateOrderLine({
      amount: "100+20-5",
      price: "100+50-10",
      drivers: ["amount", "price"],
    }),
    { amount: 115, weight: 0.821, price: 140, mode: "amount-price", drivers: ["amount", "price"] }
  );

  assert.deepEqual(
    calculateOrderLine({
      weight: "1+0.5-0.25",
      price: "100+20-5",
      drivers: ["weight", "price"],
    }),
    { amount: 143.75, weight: 1.25, price: 115, mode: "weight-price", drivers: ["weight", "price"] }
  );

  assert.deepEqual(
    calculateOrderLine({
      amount: "200+50-10",
      weight: "2+0.5-0.1",
      drivers: ["amount", "weight"],
    }),
    { amount: 240, weight: 2.4, price: 100, mode: "amount-weight", drivers: ["amount", "weight"] }
  );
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
  assert.equal(customers[0].category, "");
});

test("customer categories normalize whitespace and validate the 80 character limit", () => {
  assert.equal(normalizeCustomerCategory("  ร้าน   กะเพรา  "), "ร้าน กะเพรา");
  assert.equal(getCustomerCategoryValidationError("ก".repeat(80)), "");
  assert.equal(
    getCustomerCategoryValidationError("ก".repeat(81)),
    "หมวดหมู่ต้องไม่เกิน 80 ตัวอักษร"
  );
});

test("customer categories deduplicate case and spacing before Thai sorting and counting", () => {
  assert.deepEqual(
    dedupeCustomerCategories([" Food ", "food", "ร้าน   กะเพรา", "ร้าน กะเพรา", ""]),
    ["Food", "ร้าน กะเพรา"]
  );

  const summary = countCustomerCategories([
    { id: "GENERAL", systemProfile: true, category: "ร้านกะเพรา" },
    { id: "C1", category: " Food " },
    { id: "C2", category: "food" },
    { id: "C3", category: "ร้าน   กะเพรา" },
    { id: "C4" },
  ]);
  assert.deepEqual(summary.categories.map(({ label, count }) => ({ label, count })), [
    { label: "ร้าน กะเพรา", count: 1 },
    { label: "Food", count: 2 },
  ]);
  assert.equal(summary.unassignedCount, 1);
});

test("customer category filtering treats blank values as unassigned", () => {
  assert.equal(getCustomerCategoryFilterValue("  "), "unassigned");
  assert.equal(getCustomerCategoryFilterValue(" FOOD "), "category:food");
  assert.equal(customerMatchesCategoryFilter({ category: "Food" }, "category:food"), true);
  assert.equal(customerMatchesCategoryFilter({ category: "Food" }, "unassigned"), false);
  assert.equal(customerMatchesCategoryFilter({ category: "" }, "unassigned"), true);
  assert.equal(customerMatchesCategoryFilter({ systemProfile: true }, "category:food"), true);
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

test("bill totals keep the sum of already-rounded line amounts unchanged", () => {
  assert.deepEqual(getBillTotals(500), {
    subtotal: 500,
    total: 500,
    roundingAmount: 0,
    roundingDirection: "none",
  });
  assert.deepEqual(getBillTotals(500.4), {
    subtotal: 500.4,
    total: 500.4,
    roundingAmount: 0,
    roundingDirection: "none",
  });
});

test("bill totals tolerate floating point noise around a whole baht", () => {
  const subtotal = 500.00000000000006;
  assert.deepEqual(getBillTotals(subtotal), {
    subtotal,
    total: 500,
    roundingAmount: 0,
    roundingDirection: "none",
  });
});

test("bill totals normalize signed zero for empty and saved bills", () => {
  const expected = {
    subtotal: 0,
    total: 0,
    roundingAmount: 0,
    roundingDirection: "none",
  };

  assert.deepEqual(getBillTotals(0), expected);
  assert.deepEqual(getBillTotals(-0), expected);
  assert.deepEqual(getBillTotals(0, -0), expected);
  assert.equal(Object.is(getBillTotals(0).total, -0), false);
  assert.equal(Object.is(getBillTotals(-0).subtotal, -0), false);
});

test("receipt totals preserve an explicit legacy rounded-down total", () => {
  assert.deepEqual(getReceiptTotals([{ amount: 100.75 }, { amount: 25.5 }], 126), {
    subtotal: 126.25,
    total: 126,
    roundingAmount: 0.25,
    roundingDirection: "down",
  });
});

test("receipt totals preserve a legacy saved adjustment but do not create a new one", () => {
  const items = [{ amount: 400.25 }, { amount: 100.15 }];
  const legacyExpected = {
    subtotal: 500.4,
    total: 501,
    roundingAmount: 0.6,
    roundingDirection: "up",
  };

  assert.deepEqual(getReceiptTotals(items, 501), legacyExpected);
  assert.deepEqual(getReceiptTotals(items), {
    subtotal: 500.4,
    total: 500.4,
    roundingAmount: 0,
    roundingDirection: "none",
  });
});

test("sales line amounts use half-up rounding while receiving calculations stay decimal", () => {
  assert.equal(roundOrderLineAmount(264.49), 264);
  assert.equal(roundOrderLineAmount(264.5), 265);
  assert.equal(roundOrderLineAmount(264.96), 265);
  assert.equal(roundOrderLineAmount(500.00000000000006), 500);

  const line = { amount: "", weight: "5.52", price: "48", drivers: ["weight", "price"] };
  assert.equal(calculateOrderLine(line).amount, 264.96);
  assert.equal(calculateSalesOrderLine(line).amount, 265);
});

test("sales amount drivers are rounded before deriving price or weight", () => {
  const amountPrice = calculateSalesOrderLine({
    amount: "264.49",
    weight: "",
    price: "48",
    drivers: ["amount", "price"],
  });
  const amountWeight = calculateSalesOrderLine({
    amount: "264.5",
    weight: "5",
    price: "",
    drivers: ["amount", "weight"],
  });

  assert.equal(amountPrice.amount, 264);
  assert.equal(amountPrice.weight, 5.5);
  assert.equal(amountWeight.amount, 265);
  assert.equal(amountWeight.price, 53);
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

test("pork receipt ids increment within the receiving date", () => {
  const date = new Date(2026, 7, 12, 10, 0, 0);
  assert.equal(getNextReceiptId([
    { receiptId: "RCV-20260812-001", receivedAt: date.toISOString() },
    { receiptId: "RCV-20260812-004", receivedAt: date.toISOString() },
  ], date), "RCV-20260812-005");
});

test("receiving items reuse the dynamic three-field calculator", () => {
  const items = buildReceiptItems([{ id: "P001", name: "สามชั้น" }], {
    P001: { amount: "100+50", weight: "1+0.5", price: "", drivers: ["amount", "weight"] },
  });
  assert.equal(items[0].amount, 150);
  assert.equal(items[0].weight, 1.5);
  assert.equal(items[0].unitCost, 100);
  assert.equal(receiptItemsAreValid(items), true);
  assert.deepEqual(summarizeReceiptItems(items), { totalCost: 150, totalWeight: 1.5 });
});

test("receiving unit costs have SQL-compatible precision for derived and direct inputs", () => {
  const derived = buildReceiptItems([{ id: "P001", name: "สามชั้น" }], {
    P001: { amount: "100", weight: "3", price: "", drivers: ["amount", "weight"] },
  });
  assert.equal(derived[0].unitCost, 33.3333);
  assert.equal(derived[0].amount, 100);
  assert.equal(derived[0].weight, 3);

  const expression = buildReceiptItems([{ id: "P002", name: "สันคอ" }], {
    P002: { amount: "", weight: "2", price: "1.23456+2.34567", drivers: ["weight", "price"] },
  });
  assert.equal(expression[0].unitCost, 3.5802);
  assert.equal(expression[0].amount, 7);
  assert.equal(expression[0].weight, 2);

  const direct = buildReceiptItems([{ id: "P003", name: "บดหยาบ" }], {
    P003: { amount: "", weight: "1", price: "1.234567", drivers: ["weight", "price"] },
  });
  assert.equal(direct[0].unitCost, 1.2346);
  assert.equal(direct[0].amount, 1);
  assert.equal(direct[0].weight, 1);
  assert.equal(roundReceiptUnitCost(120000 / 726.133), 165.259);
});

test("receiving keeps full manual cost precision for amount before rounding saved unit cost", () => {
  const line = { amount: "", weight: "11112", price: "1.00009", drivers: ["weight", "price"] };
  const raw = calculateOrderLine(line);
  const calculated = calculateReceiptLine(line);
  const [item] = buildReceiptItems([{ id: "TST-PRECISION", name: "ทดสอบ" }], {
    "TST-PRECISION": line,
  });

  assert.equal(raw.price, 1.00009);
  assert.equal(calculated.amount, 11113);
  assert.equal(calculated.price, 1.0001);
  assert.equal(item.amount, 11113);
  assert.equal(item.weight, 11112);
  assert.equal(item.unitCost, 1.0001);
  assert.deepEqual(summarizeReceiptItems([item]), { totalCost: 11113, totalWeight: 11112 });
});

test("retry sync normalizes old optimistic unit cost without changing identity or totals", () => {
  const failed = {
    receiptId: "TST-RCV-FAILED",
    clientRequestId: "TST-RCVREQ-KEEP",
    updatedAt: "2026-10-04T03:01:00.000Z",
    receivedAt: "2026-10-04T03:00:00.000Z",
    totalCost: 120000,
    totalWeight: 726.133,
    items: [{ productId: "P001", amount: 120000, weight: 726.133, unitCost: 120000 / 726.133 }],
  };
  const normalized = normalizeReceiptForSync(failed);
  assert.notEqual(normalized, failed);
  assert.equal(normalized.clientRequestId, failed.clientRequestId);
  assert.equal(normalized.receiptId, failed.receiptId);
  assert.equal(normalized.updatedAt, failed.updatedAt);
  assert.equal(normalized.totalCost, failed.totalCost);
  assert.equal(normalized.totalWeight, failed.totalWeight);
  assert.equal(normalized.items[0].amount, failed.items[0].amount);
  assert.equal(normalized.items[0].weight, failed.items[0].weight);
  assert.equal(normalized.items[0].unitCost, 165.259);
  assert.equal(failed.items[0].unitCost, 120000 / 726.133);
});

test("receiving floors each line amount before summing the receipt", () => {
  const items = [
    { productId: "TST-QA-P001", amount: 500.8, weight: 4.29, unitCost: 116.736 },
    { productId: "TST-QA-P002", amount: 500.8, weight: 4.29, unitCost: 116.736 },
  ];
  const originalItems = structuredClone(items);

  assert.deepEqual(summarizeReceiptItems(items), { totalCost: 1000, totalWeight: 8.58 });
  assert.equal(summarizeReceiptItems(items).totalWeight.toFixed(3), "8.580");
  assert.deepEqual(items, originalItems);
});

test("receiving line flooring is visible in the amount field and tolerates floating noise", () => {
  assert.equal(calculateReceiptLine({ weight: "88.11", price: "80", drivers: ["weight", "price"] }).amount, 7048);
  assert.equal(floorReceiptLineAmount(500.0000000000001), 500);
  assert.equal(normalizeReceiptAmountInput("7048.8"), "7048");
  assert.equal(normalizeReceiptAmountInput(""), "");
});

test("receiving weights are limited and stored to three decimal places", () => {
  assert.equal(limitReceiptWeightInput("0.7142857142857143"), "0.714");
  assert.equal(limitReceiptWeightInput("1.2345+0.6789"), "1.234+0.678");
  assert.equal(roundReceiptWeight(100 / 140), 0.714);

  const [item] = buildReceiptItems(
    [{ id: "P004", name: "ซี่โครง" }],
    { P004: { amount: "100", weight: "", price: "140", drivers: ["amount", "price"] } }
  );
  assert.equal(item.weight, 0.714);
  assert.equal(summarizeReceiptItems([{ weight: 0.7144 }, { weight: 0.7144 }]).totalWeight, 1.429);
});

test("invalid receiving lines cannot be saved", () => {
  assert.equal(receiptItemsAreValid([{ amount: 100, weight: 0, unitCost: 100 }]), false);
  assert.equal(receiptItemsAreValid([]), false);
});

test("pork receipts normalize serialized values without product images", () => {
  const [receipt] = normalizePorkReceipts([{ receiptId: "RCV-20260812-001", receivedAt: "2026-08-12T03:00:00.000Z", totalCost: "250", totalWeight: "2.5", items: [{ productId: "P001", name: "สามชั้น", amount: "250", weight: "2.5", unitCost: "100", customItem: "false" }] }]);
  assert.equal(getReceiptDateKey(receipt), "2026-08-12");
  assert.equal(receipt.totalCost, 250);
  assert.equal(receipt.items[0].unitCost, 100);
  assert.equal(receipt.items[0].customItem, false);
});

test("legacy pork receipt normalization preserves an explicit decimal total cost", () => {
  const [receipt] = normalizePorkReceipts([{
    receiptId: "TST-QA-RCV-LEGACY",
    totalCost: "1000.9",
    totalWeight: "8.58",
    items: [{ productId: "TST-QA-P001", amount: "500.8", weight: "4.29", unitCost: "116.736" }],
  }]);

  assert.equal(receipt.totalCost, 1000.9);
  assert.equal(receipt.items[0].amount, 500.8);
});
