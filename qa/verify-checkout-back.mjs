// Browser regression for the Checkout back control. Uses synthetic state only.
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.POS_PLAYWRIGHT_ROOT || "playwright");
const base = process.env.POS_BASE_URL || "http://127.0.0.1:5173";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));

const browser = await chromium.launch({ headless: true, channel: process.env.POS_BROWSER_CHANNEL || "msedge" });
const page = await browser.newPage();
const errors = [];
const apiRequests = [];
page.on("pageerror", (error) => {
  if (error.message !== "WebSocket closed without opened.") errors.push(error.message);
});
page.on("response", (response) => {
  if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${new URL(response.url()).pathname}`);
});
await page.route("**/api/**", (route) => { apiRequests.push(route.request().url()); return route.abort(); });
await page.route("**/__checkout-back-test", (route) => route.fulfill({ contentType: "text/html", body: `
<html lang="th"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><div id="root"></div><script type="module">
  import RefreshRuntime from '/@react-refresh';
  RefreshRuntime.injectIntoGlobalHook(window);
  window.$RefreshReg$=()=>{}; window.$RefreshSig$=()=>(type)=>type;
  window.__vite_plugin_react_preamble_installed__=true;
  await import('/src/index.css');
  const {default:React} = await import('/node_modules/.vite/deps/react.js');
  const {default:{createRoot}} = await import('/node_modules/.vite/deps/react-dom_client.js');
  const {default:CheckoutPage} = await import('/src/features/checkout/CheckoutPage.jsx');
  const h=React.createElement;
  const products=[{id:'TST-QA-P1',name:'สินค้าทดสอบ',weight:1,price:100,amount:100}];
  function Harness(){
    const [view,setView]=React.useState('checkout');
    const [date,setDate]=React.useState('2026-10-19');
    const [cash,setCash]=React.useState('20');
    const [saving,setSaving]=React.useState(false);
    const [note,setNote]=React.useState('');
    window.setSaving=setSaving;
    window.backCalls=window.backCalls||0;
    if(view==='sell') return h('main',{},h('h1',{},'เลือกสินค้า / เปิดบิล'),h('p',{},products.length+' รายการ'),h('button',{onClick:()=>setView('checkout')},'สรุปบิล'));
    return h(CheckoutPage,{
      appShellProps:{},checkoutDate:date,onCheckoutDateChange:setDate,
      onBackToProducts:()=>{setNote(document.getElementById('checkout-order-note')?.value||note);window.backCalls++;setView('sell');},
      checkoutDateTime:date+'T12:00:00',orderId:'TST-QA-ORD-001',
      seller:{name:'ผู้ขายทดสอบ'},customer:{name:'ลูกค้าทดสอบ',address:''},products,
      renderProductImage:()=>null,paymentStatus:'unpaid',cashReceived:cash,onCashReceivedChange:setCash,
      paymentSummary:{outstandingAmount:80,changeAmount:0},deliveryStatus:'pickup',onDeliveryStatusChange:()=>{},
      deliveryAddress:'',onDeliveryAddressChange:()=>{},orderNote:note,onOrderNoteChange:setNote,
      receiptSurface:null,netTotal:100,renderStatusBadge:(value)=>h('span',{},value),
      onSaveOrder:()=>{},orderSaving:saving,onExportPdf:()=>{},onPrint:()=>{},receiptBusy:false,receiptError:''
    });
  }
  createRoot(document.getElementById('root')).render(h(Harness));
</script></body></html>` }));

try {
  await page.goto(`${base}/__checkout-back-test`);
  for (const [width, height] of [[320, 800], [360, 800], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    const back = page.getByRole("button", { name: "กลับไปเลือกสินค้า" });
    await back.waitFor();
    assert.equal((await back.innerText()).trim(), "กลับ", `${width}px: back button uses the short label`);
    const positions = await page.evaluate(() => {
      const button = document.querySelector('[aria-label="กลับไปเลือกสินค้า"]');
      const date = document.querySelector('input[type="date"]');
      const buttonBox = button.getBoundingClientRect();
      const dateBox = date.closest('label').getBoundingClientRect();
      return { buttonRight: buttonBox.right, buttonTop: buttonBox.top,
        dateLeft: dateBox.left, dateTop: dateBox.top,
        pageWidth: document.documentElement.scrollWidth, viewportWidth: window.innerWidth };
    });
    assert.ok(positions.pageWidth <= positions.viewportWidth, `${width}px: no page overflow`);
    assert.ok(positions.buttonRight <= positions.dateLeft && Math.abs(positions.buttonTop - positions.dateTop) < 2, `${width}px: back button is next to the bill date`);
    await page.evaluate(() => window.setSaving(true));
    await assert.equal(await back.isDisabled(), true);
    await page.evaluate(() => window.setSaving(false));
    await back.waitFor({ state: "visible" });
    await page.getByPlaceholder("หมายเหตุในบิล เช่น หั่นบาง / ฝากส่งเย็นนี้").fill("หมายเหตุทดสอบ");
    await back.focus();
    await back.press("Enter");
    assert.equal(await page.getByRole("heading", { name: "เลือกสินค้า / เปิดบิล" }).isVisible(), true);
    assert.equal(await page.getByText("1 รายการ").isVisible(), true);
    await page.getByRole("button", { name: "สรุปบิล" }).click();
    assert.equal(await page.getByPlaceholder("หมายเหตุในบิล เช่น หั่นบาง / ฝากส่งเย็นนี้").inputValue(), "หมายเหตุทดสอบ");
    assert.equal(await page.getByRole("button", { name: "กลับไปเลือกสินค้า" }).isVisible(), true);
    console.log(`${width}x${height}: PASS`);
  }
  assert.equal(await page.evaluate(() => window.backCalls), 4);
  assert.deepEqual(apiRequests, []);
  assert.deepEqual(errors, []);
  console.log("PASS: checkout back control, responsive layout, draft retention, keyboard, saving lock, no API or browser errors");
} finally {
  await browser.close();
}
