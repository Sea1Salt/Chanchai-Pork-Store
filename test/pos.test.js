import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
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
import {
  buildReceiptItems,
  getNextReceiptId,
  getReceiptDateKey,
  limitReceiptWeightInput,
  normalizePorkReceipts,
  receiptItemsAreValid,
  roundReceiptWeight,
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

test("pork receipts normalize sheet values without product images", () => {
  const [receipt] = normalizePorkReceipts([{ receiptId: "RCV-20260812-001", receivedAt: "2026-08-12T03:00:00.000Z", totalCost: "250", totalWeight: "2.5", items: [{ productId: "P001", name: "สามชั้น", amount: "250", weight: "2.5", unitCost: "100", customItem: "false" }] }]);
  assert.equal(getReceiptDateKey(receipt), "2026-08-12");
  assert.equal(receipt.totalCost, 250);
  assert.equal(receipt.items[0].unitCost, 100);
  assert.equal(receipt.items[0].customItem, false);
});

test("Apps Script receiving save distinguishes create from update by version", () => {
  const script = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");
  assert.match(script, /const isUpdate = Boolean\(expectedUpdatedAt\)/);
  assert.match(script, /if \(isUpdate && !existing\) throw apiError_\("RECEIPT_NOT_FOUND"/);
  assert.doesNotMatch(script, /if \(receipt\.receiptId && !existing\) throw apiError_\("RECEIPT_NOT_FOUND"/);
});

test("Apps Script product catalog supports permanent other products safely", () => {
  const script = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");
  assert.match(script, /Products: \["id", "name", "price", "imageKey", "category", "active"\]/);
  assert.match(script, /function createProduct_\(payload\)/);
  assert.match(script, /function setProductActive_\(payload\)/);
  assert.match(script, /generateProductId_\(products\)/);
  assert.match(script, /normalizeProductName_\(product\.name\) === normalizedName/);
  assert.match(script, /category: currentProduct\.category \|\| inferProductCategory_\(productId\)/);
  assert.match(script, /active: currentProduct\.active/);
});

test("Apps Script performance path reuses request data and batches writes", () => {
  const script = fs.readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");
  assert.doesNotThrow(() => new vm.Script(script));
  assert.match(script, /let REQUEST_CONTEXT = null/);
  assert.match(script, /context\.spreadsheet = SpreadsheetApp\.openById/);
  assert.match(script, /function readSheetValues_\(sheetName, providedSheet\)/);
  assert.match(script, /sheet\.deleteRows\(groupStart, groupEnd - groupStart \+ 1\)/);
  assert.match(script, /function updateProductPrices_\(payload\)/);
  assert.match(script, /sheet\.getRange\(2, 1, rows\.length, headers\.length\)\.setValues\(rows\)/);

  const context = vm.createContext({});
  new vm.Script(script).runInContext(context);
  const deleteRowGroups = vm.runInContext("deleteRowGroups_", context);
  const deletedGroups = [];
  deleteRowGroups({
    deleteRows(start, count) { deletedGroups.push([start, count]); },
  }, [2, 3, 7, 8, 9]);
  assert.deepEqual(deletedGroups, [[7, 3], [2, 2]]);
});
