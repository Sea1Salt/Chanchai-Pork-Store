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

function toPlain(value) {
  return JSON.parse(JSON.stringify(value));
}

test("Apps Script create and update floor the receipt aggregate but preserve decimal items", () => {
  const context = loadContext();
  context.__existing = [];
  context.__receiptWrites = [];
  context.__itemWrites = [];
  vm.runInContext(`
    readObjects_ = (sheetName) => sheetName === "PorkReceipts" ? __existing : [];
    assertEntityVersion_ = () => {};
    deleteRows_ = () => 0;
    invalidateSheetCache_ = () => {};
    ensureSheetHeaders_ = () => {};
    __itemSheet = {
      getLastRow: () => 0,
      getRange: (row, column, rowCount, columnCount) => ({
        setValues: (rows) => __itemWrites.push({ row, column, rowCount, columnCount, rows }),
      }),
    };
    getSheet_ = () => __itemSheet;
    upsertRow_ = (sheetName, keyName, row) => {
      __receiptWrites.push({ sheetName, keyName, row: { ...row } });
      return { ok: true };
    };
  `, context);

  const saveReceipt = vm.runInContext("savePorkReceiptLocked_", context);
  const baseReceipt = {
    receiptId: "TST-QA-RCV-FLOOR-001",
    clientRequestId: "TST-QA-RCVREQ-FLOOR-001",
    receivedAt: "2026-08-22T01:00:00.000Z",
    sourceName: "TST-QA-SOURCE",
    receiverId: "TST-QA-MANAGER",
    receiverName: "TST-QA-RECEIVER",
    note: "",
  };

  saveReceipt({
    ...baseReceipt,
    items: [
      { productId: "TST-QA-P001", amount: 500.8, weight: 4.29, unitCost: 116.736 },
      { productId: "TST-QA-P002", amount: 500.1, weight: 4.29, unitCost: 116.573 },
    ],
  }, null, context.__itemSheet);

  assert.equal(context.__receiptWrites[0].row.totalCost, 1000);
  assert.deepEqual(toPlain(context.__itemWrites[0].rows.map((row) => ({ amount: row[3], weight: row[4] }))), [
    { amount: 500.8, weight: 4.29 },
    { amount: 500.1, weight: 4.29 },
  ]);

  context.__existing = [{
    ...baseReceipt,
    createdAt: "2026-08-22T01:00:00.000Z",
    updatedAt: "2026-08-22T01:05:00.000Z",
  }];
  saveReceipt({
    ...baseReceipt,
    items: [
      { productId: "TST-QA-P001", amount: 750.55, weight: 5.5, unitCost: 136.464 },
      { productId: "TST-QA-P002", amount: 250.35, weight: 2.5, unitCost: 100.14 },
    ],
  }, "2026-08-22T01:05:00.000Z");

  assert.equal(context.__receiptWrites[1].row.totalCost, 1000);
  assert.deepEqual(toPlain(context.__itemWrites[1].rows.map((row) => ({ amount: row[3], weight: row[4] }))), [
    { amount: 750.55, weight: 5.5 },
    { amount: 250.35, weight: 2.5 },
  ]);
});

test("Apps Script historical receipt reads preserve an existing decimal aggregate", () => {
  const context = loadContext();
  context.__historicalReceipts = [{
    receiptId: "TST-QA-RCV-LEGACY-001",
    receivedAt: "2026-08-20T01:00:00.000Z",
    totalCost: 1000.9,
    totalWeight: 8.58,
  }];
  context.__historicalItems = [
    { receiptId: "TST-QA-RCV-LEGACY-001", productId: "TST-QA-P001", amount: 500.8, weight: 4.29 },
    { receiptId: "TST-QA-RCV-LEGACY-001", productId: "TST-QA-P002", amount: 500.1, weight: 4.29 },
  ];
  vm.runInContext(`
    assertReceivingActor_ = () => ({ id: "TST-QA-MANAGER" });
    getPorkReceiptMonth_ = () => "2026-08";
    readObjects_ = (sheetName) => {
      if (sheetName === "PorkReceipts") return __historicalReceipts;
      if (sheetName === "PorkReceiptItems") return __historicalItems;
      return [];
    };
  `, context);

  const getReceipts = vm.runInContext("getPorkReceipts_", context);
  const result = getReceipts({ actor: { id: "TST-QA-MANAGER" }, month: "2026-08" });

  assert.equal(result.receipts.length, 1);
  assert.equal(result.receipts[0].totalCost, 1000.9);
  assert.deepEqual(toPlain(result.receipts[0].items.map(({ amount, weight }) => ({ amount, weight }))), [
    { amount: 500.8, weight: 4.29 },
    { amount: 500.1, weight: 4.29 },
  ]);
});
