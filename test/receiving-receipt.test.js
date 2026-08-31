import test from "node:test";
import assert from "node:assert/strict";
import { buildReceivingReceiptDocument } from "../src/features/receiving/receivingReceipt.js";
import { getReceiptPdfDocumentId, getReceiptPdfFileName } from "../src/features/receipts/receiptPdf.js";

test("receiving receipt document exposes weights only with three decimal places", () => {
  const receipt = {
    receiptId: "RCV-20260828-001",
    receivedAt: "2026-08-28T08:15:00.000Z",
    sourceName: "ฟาร์ม A",
    receiverName: "RYU",
    note: "ตรวจรับครบ",
    totalCost: 9999,
    items: [{ productId: "P1", name: "มัน", weight: 1.8064, amount: 200, unitCost: 110.72 }],
  };

  const document = buildReceivingReceiptDocument(receipt);

  assert.equal(document.receiptId, "RCV-20260828-001");
  assert.equal(document.sourceName, "ฟาร์ม A");
  assert.equal(document.receiverName, "RYU");
  assert.equal(document.note, "ตรวจรับครบ");
  assert.equal(document.itemCount, 1);
  assert.equal(document.items[0].weight.toFixed(3), "1.806");
  assert.equal(document.totalWeightLabel, "1.806");
  assert.equal(Object.hasOwn(document, "totalCost"), false);
  assert.equal(Object.hasOwn(document.items[0], "amount"), false);
  assert.equal(Object.hasOwn(document.items[0], "unitCost"), false);
  assert.equal(JSON.stringify(document).includes("฿"), false);
});

test("receiving receipt document totals ten items and applies safe fallbacks", () => {
  const items = Array.from({ length: 10 }, (_, index) => ({
    productId: `P${index + 1}`,
    name: index === 0 ? "ชื่อสินค้ารับเข้าที่ยาวเพื่อทดสอบการตัดบรรทัดในเอกสาร" : `สินค้า ${index + 1}`,
    weight: 0.1004 + (index * 0.001),
    amount: 500 + index,
    unitCost: 100,
  }));

  const document = buildReceivingReceiptDocument({
    receiptId: "RCV-20260828-002",
    receivedAt: "2026-08-28",
    sourceName: "   ",
    receiverName: "",
    note: "",
    items,
  });

  assert.equal(document.itemCount, 10);
  assert.equal(document.sourceName, "ไม่ระบุแหล่งที่มา");
  assert.equal(document.receiverName, "-");
  assert.equal(document.note, "-");
  assert.deepEqual(document.items.map((item) => item.weight.toFixed(3)), [
    "0.100", "0.101", "0.102", "0.103", "0.104",
    "0.105", "0.106", "0.107", "0.108", "0.109",
  ]);
  assert.equal(document.totalWeightLabel, "1.045");
});

test("receipt PDF utility accepts receiving IDs and produces the requested filename", () => {
  const receipt = { receiptId: "RCV-20260828-003" };
  assert.equal(getReceiptPdfDocumentId(receipt), "RCV-20260828-003");
  assert.equal(getReceiptPdfFileName(receipt), "RCV-20260828-003.pdf");
});
