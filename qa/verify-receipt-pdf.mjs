// Local, synthetic fixtures only. No authentication, API calls or Sheet mutations.
// POS_PLAYWRIGHT_ROOT points to a preinstalled playwright package directory.
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.POS_PLAYWRIGHT_ROOT || "playwright");
const base = process.env.POS_BASE_URL || "http://127.0.0.1:5173";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const output = path.resolve("tmp/pdfs/receipt-format");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: process.env.POS_BROWSER_CHANNEL || "msedge" });
const page = await browser.newPage({ acceptDownloads: true });
const errors = [];
page.on("pageerror", (error) => {
  // The existing middleware dev server has no HMR websocket; unrelated to receipt rendering.
  if (error.message === 'WebSocket closed without opened.') return;
  errors.push(error.message); console.error('Browser:', error.message);
});
page.on('response', (response) => { if (response.status() >= 400) console.error('HTTP:', response.status(), new URL(response.url()).pathname); });
await page.route("**/api/**", () => { throw new Error("Receipt verification must not call the API"); });
await page.route("**/__receipt-test", (route) => route.fulfill({ contentType: "text/html", body: `
  <html><head><meta charset="UTF-8"></head><body><div id="root"></div><script type="module">
  import RefreshRuntime from '/@react-refresh';
  RefreshRuntime.injectIntoGlobalHook(window);
  window.$RefreshReg$ = () => {}; window.$RefreshSig$ = () => (type) => type;
  window.__vite_plugin_react_preamble_installed__ = true;
  await import('/src/index.css');
  const {default: React} = await import('/node_modules/.vite/deps/react.js');
  const {default: {createRoot}} = await import('/node_modules/.vite/deps/react-dom_client.js');
  const {default: Sale} = await import('/src/features/receipts/ReceiptSurface.jsx');
  const {default: Receiving} = await import('/src/features/receiving/ReceivingReceiptSurface.jsx');
  const {default: useSale} = await import('/src/features/receipts/hooks/useReceiptManager.js');
  const {default: useReceiving} = await import('/src/features/receiving/hooks/useReceivingReceiptManager.js');
  const root = createRoot(document.getElementById('root'));
  const h = React.createElement;
  window.print = () => {};
  function Harness({kind, receipt}) {
    const sale = useSale({}); const receiving = useReceiving();
    const manager = kind === 'sale' ? sale : receiving;
    return h(React.Fragment, null,
      h('button', {id: 'print', onClick: () => kind === 'sale' ? sale.printSaved(receipt) : receiving.print(receipt)}, 'พิมพ์'),
      h('button', {id: 'download', disabled: sale.busy || Boolean(receiving.busyReceiptId), onClick: () => kind === 'sale' ? sale.exportSaved(receipt) : receiving.exportPdf(receipt)}, 'PDF'),
      h('div', {id:'error', role:'alert'}, manager.error),
      h(kind === 'sale' ? Sale : Receiving, {ref: manager.rootRef, receipt: manager.snapshot}));
  }
  window.mount = (kind, count, status = 'synced') => {
    const items = Array.from({length: count}, (_, index) => ({
      productId: 'TST-QA-P' + index,
      name: index % 3 === 0 ? 'สันในหมูชื่อสินค้ายาวสำหรับทดสอบการตัดบรรทัดและน้ำหนัก'.repeat(2) : 'เล้งทดสอบ ' + (index + 1),
      weight: 1.125, amount: 100, price: 88.89, unitCost: 88.89
    }));
    const receipt = {orderId: 'TST-QA-ORD-' + count, receiptId: 'TST-QA-RCV-' + count,
      customerName: 'ลูกค้าทดสอบ', seller: 'ผู้ขายทดสอบ', receiverName: 'ผู้รับทดสอบ',
      sourceName: 'แหล่งรับหมูทดสอบ', note: 'หมายเหตุทดสอบท้ายบิล', deliveryAddress: 'ที่อยู่ทดสอบ',
      createdAt: '2026-09-08T08:00:00Z', receivedAt: '2026-09-08T08:00:00Z',
      paymentStatus: 'unpaid', deliveryStatus: 'pending', total: count * 100,
      cashReceived: 50, changeAmount: 0, outstandingAmount: count * 100 - 50,
      totalWeight: count * 1.125, totalCost: count * 100, sheetSyncStatus: status, items};
    root.render(h(Harness, {key: kind + count + status, kind, receipt}));
  };
  </script></body></html>` }));

try {
  await page.goto(`${base}/__receipt-test`);
  await page.waitForFunction(() => typeof window.mount === "function");
  for (const kind of ["sale", "receiving"]) {
    for (const count of [1, 10, 100]) {
      await page.evaluate(([kind, count]) => window.mount(kind, count), [kind, count]);
      await page.locator("#print").click();
      const paper = page.locator(".receipt-roll-paper");
      await paper.waitFor({ state: "attached" });
      await page.evaluate(() => document.fonts.ready);
      const text = await paper.textContent();
      assert.ok(text.includes("หมายเหตุทดสอบท้ายบิล"));
      if (kind === "receiving") {
        assert.ok(!/บาท|฿|ต้นทุน|รับเงิน|ยอดสุทธิ/.test(text));
        assert.ok(text.includes((count * 1.125).toFixed(3)));
      }
      const measure = () => paper.evaluate((element) => ({
        width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height,
        font: getComputedStyle(element).fontFamily, padding: getComputedStyle(element).padding,
        overflow: element.scrollWidth > element.clientWidth,
      }));
      await page.emulateMedia({ media: "screen" });
      const screen = await measure();
      await page.emulateMedia({ media: "print" });
      assert.deepEqual(await measure(), screen, "print and PDF must share exact layout");
      await page.emulateMedia({ media: "screen" });
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        assert.deepEqual(await measure(), screen, "receipt dimensions must not depend on viewport");
        assert.equal(screen.overflow, false);
      }
      const downloadPromise = page.waitForEvent("download");
      await page.locator("#download").click();
      assert.equal(await page.locator("#download").isDisabled(), true);
      const download = await downloadPromise;
      const expected = `TST-QA-${kind === "sale" ? "ORD" : "RCV"}-${count}.pdf`;
      assert.equal(download.suggestedFilename(), expected);
      await download.saveAs(path.join(output, expected));
      await page.waitForFunction(() => !document.querySelector('#download').disabled);
      assert.equal(await page.locator("#error").textContent(), "");
      if (count <= 10) {
        await page.locator(".receipt-print-surface").evaluate((element) => { element.dataset.pdfCapturing = "true"; });
        await paper.screenshot({ path: path.join(output, `${kind}-${count}-screen.png`) });
        await page.locator(".receipt-print-surface").evaluate((element) => { delete element.dataset.pdfCapturing; });
      }
      console.log(`${kind}: ${count} items; identical print/PDF geometry; 360/768/1440 PASS; downloaded ${expected}`);
    }
  }
  await page.evaluate(() => window.mount('receiving', 1, 'pending'));
  await page.locator('#download').click();
  assert.match(await page.locator('#error').textContent(), /หลังบันทึก/);
  // Inject one canvas conversion failure, then retry the same receipt.
  await page.evaluate(() => {
    window.mount('receiving', 1);
    window.originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = () => { throw new Error('TST-QA canvas failure'); };
  });
  await page.locator('#download').click();
  await page.waitForFunction(() => document.querySelector('#error').textContent.includes('PDF-05'));
  assert.equal(await page.locator('#download').isDisabled(), false);
  await page.evaluate(() => { HTMLCanvasElement.prototype.toDataURL = window.originalToDataURL; });
  const retry = page.waitForEvent('download');
  await page.locator('#download').click();
  await retry;
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log('Pending disabled / PDF failure and retry PASS; no page errors; no API calls.');
} finally {
  await browser.close();
}
