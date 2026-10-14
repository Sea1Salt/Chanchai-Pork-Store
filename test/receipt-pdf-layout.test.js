import test from "node:test";
import assert from "node:assert/strict";
import { getReceiptPdfPages } from "../src/features/receipts/receiptPdf.js";

test("thermal PDF keeps print width and content height instead of scaling to A4", () => {
  const [page] = getReceiptPdfPages({ widthPx: 760, heightPx: 2400, roll: true });
  assert.deepEqual(page, { startPx: 0, widthMm: 76, heightMm: 240, heightPx: 2400 });
});

test("very long thermal PDFs split at item boundaries and retain all pixels", () => {
  const pages = getReceiptPdfPages({ widthPx: 760, heightPx: 21000, roll: true, breakpoints: [1000, 14500, 16000, 21000] });
  assert.equal(pages.length, 2);
  assert.equal(pages[0].heightPx, 14500);
  assert.equal(pages[1].startPx, 14500);
  assert.equal(pages.reduce((sum, page) => sum + page.heightPx, 0), 21000);
  assert.ok(pages.every((page) => page.widthMm === 76 && page.heightMm <= 1500));
});

test("A4 merged bills retain their page dimensions without a spurious near-empty page", () => {
  const pages = getReceiptPdfPages({ widthPx: 2100, heightPx: 2971 });
  assert.equal(pages.length, 1);
  assert.equal(pages[0].widthMm, 210);
  assert.equal(pages[0].heightMm, 297);
});

test("tiny receipts remain portrait; invalid geometry is rejected", () => {
  assert.equal(getReceiptPdfPages({ widthPx: 760, heightPx: 100, roll: true })[0].heightMm, 76);
  for (const heightPx of [0, -1, Infinity, NaN]) assert.throws(() => getReceiptPdfPages({ widthPx: 760, heightPx }));
});
