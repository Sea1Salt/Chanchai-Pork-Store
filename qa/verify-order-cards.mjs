// Isolated real-browser UI regression using production components and synthetic bills.
// No API calls, authentication or database writes.
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.POS_PLAYWRIGHT_ROOT || "playwright");
const base = process.env.POS_BASE_URL || "http://127.0.0.1:5173";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
await mkdir("tmp/order-cards", { recursive: true });
const browser = await chromium.launch({ headless: true, channel: process.env.POS_BROWSER_CHANNEL || "msedge" });
const page = await browser.newPage();
const errors = [];
const requests = [];
page.on("pageerror", (error) => {
  if (error.message !== "WebSocket closed without opened.") errors.push(error.message);
});
page.on("response", (response) => { if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${new URL(response.url()).pathname}`); });
await page.route("**/api/**", (route) => { requests.push(route.request().url()); return route.abort(); });
await page.route("**/__order-card-test", (route) => route.fulfill({ contentType: "text/html", body: `
<html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  #test-shell { max-width:1280px; margin:auto; padding:12px; }
  #cards { display:grid; gap:16px; min-width:0; }
  @media(min-width:1024px) {
    #test-shell { display:grid; grid-template-columns:380px minmax(0,1fr); gap:24px; padding:24px 32px; }
    #cards { grid-column:2; grid-template-columns:repeat(2,minmax(0,1fr)); }
  }
</style></head><body><div id="test-shell"><div id="cards"></div></div>
<script type="module">
  import RefreshRuntime from '/@react-refresh';
  RefreshRuntime.injectIntoGlobalHook(window);
  window.$RefreshReg$=()=>{}; window.$RefreshSig$=()=>(type)=>type;
  window.__vite_plugin_react_preamble_installed__=true;
  await import('/src/index.css');
  const react = await import('/node_modules/.vite/deps/react.js');
  const React = react.default || react;
  const dom = await import('/node_modules/.vite/deps/react-dom_client.js');
  const {createRoot} = dom.default || dom;
  const {OrderCard} = await import('/src/features/orders/OrdersPage.jsx');
  const {StatusBadge, OrderSyncBadge, isOrderSynced} = await import('/src/features/orders/OrderBadges.jsx');
  const root = createRoot(document.getElementById('cards'));
  window.calls=[];
  const fixtures = [
    {paymentStatus:'paid', deliveryStatus:'pickup', orderStatus:'completed'},
    {},
    {customerName:'ชื่อร้านลูกค้าที่ยาวมากสำหรับตรวจสอบการย่อข้อความ'.repeat(4), total:12345678.99},
    {sheetSyncStatus:'pending'},
    {sheetSyncStatus:'failed', sheetSyncError:'ทดสอบข้อผิดพลาดการซิงก์ที่ยาวมาก '.repeat(80)},
    {mergedBill:{paymentStatus:'paid', mergedBillId:'TST-QA-MBL-01'}},
    {mergedBill:{paymentStatus:'unpaid', mergedBillId:'TST-QA-MBL-02'}, canManageMergedBills:false},
    {paymentStatus:'paid', deliveryStatus:'pending'},
    {receiptBusy:true},
  ];
  window.mount = (completed = false) => root.render(fixtures.map((fixture,index)=> {
    const order={orderId:'TST-QA-ORD-'+index, customerName:'ลูกค้าทดสอบ', seller:'ผู้ขายทดสอบ',
      total:1000, paymentStatus:'unpaid', deliveryStatus:'pending', orderStatus:'active',
      sheetSyncStatus:'synced', ...fixture};
    if(completed && index===1) Object.assign(order,{paymentStatus:'paid',deliveryStatus:'delivered',orderStatus:'completed'});
    const record=(action)=>(value)=>window.calls.push([action, typeof value==='object'?value.orderId:value]);
    const mergedBill=fixture.mergedBill && {...fixture.mergedBill,lines:[{sourceOrderId:order.orderId}]};
    return React.createElement(OrderCard,{key:order.orderId, order, mergedBill, mergedBills:mergedBill?[mergedBill]:[],
      canManageMergedBills:fixture.canManageMergedBills ?? true, synced:isOrderSynced(order), receiptBusy:fixture.receiptBusy,
      renderStatusBadge:(value,compact)=>React.createElement(StatusBadge,{value,compact}),
      renderSyncBadge:(value)=>React.createElement(OrderSyncBadge,{order:value}),
      onRetry:record('retry'), onRequestPayment:record('payment'), onDelivered:record('delivered'),
      onOpen:record('open'), onPrint:record('print'), onExport:record('pdf'), onRequestDelete:record('delete')});
  }));
  window.mount();
</script></body></html>` }));
try {
  await page.goto(`${base}/__order-card-test`);
  await page.locator('.order-track-card').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const geometry = () => page.locator('.order-track-card').evaluateAll((cards) => cards.map(card => {
    const rect=card.getBoundingClientRect();
    const footer=card.querySelector('.order-track-card__footer').getBoundingClientRect();
    const actions=card.querySelector('.order-track-card__actions').getBoundingClientRect();
    return {height:rect.height,footer:footer.top-rect.top,actions:actions.top-rect.top,footerGap:footer.top-actions.bottom,
      overflow:card.scrollWidth>card.clientWidth || card.scrollHeight>card.clientHeight,
      totalClipped:card.querySelector('.order-track-card__total').scrollWidth>card.querySelector('.order-track-card__total').clientWidth};
  }));
  for (const width of [320,360,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    const result=await geometry();
    assert.equal(new Set(result.map(r=>r.height)).size,1);
    assert.equal(new Set(result.map(r=>r.footer)).size,1);
    assert.equal(new Set(result.map(r=>r.actions)).size,1);
    assert.ok(result.every(r=>r.footerGap<=8),JSON.stringify(result));
    assert.ok(result.every(r=>!r.overflow&&!r.totalClipped),JSON.stringify(result));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
    const before=result;
    await page.evaluate(()=>window.mount(true));
    await page.waitForFunction(()=>!document.querySelectorAll('.order-track-card')[1].querySelector('.order-track-card__payment'));
    assert.deepEqual(await geometry(),before,'status changes must not move footer or resize any card');
    await page.evaluate(()=>window.mount());
    await page.waitForFunction(()=>document.querySelectorAll('.order-track-card')[1].querySelector('.order-track-card__payment'));
    console.log(width+'px: identical card heights/footer/actions; no overflow; status transition stable');
    if(width===360||width===1440) await page.screenshot({path:'tmp/order-cards/'+width+'.png',fullPage:true});
  }
  const cards=page.locator('.order-track-card');
  for(const index of [5,6]) {
    assert.equal(await cards.nth(index).locator('.order-track-card__payment').isDisabled(),true);
    assert.equal(await cards.nth(index).locator('.order-track-card__delivery').isDisabled(),true);
    assert.equal(await cards.nth(index).locator('.order-track-card__delete').isDisabled(),true);
  }
  for(const index of [3,4]) {
    assert.equal(await cards.nth(index).locator('.order-track-card__payment').count(),0);
    assert.equal(await cards.nth(index).locator('.order-track-card__delivery').count(),0);
  }
  assert.equal(await cards.nth(3).locator('.order-track-card__delete').isDisabled(),true);
  assert.equal(await cards.nth(3).getByRole('status').count(),1);
  assert.equal(await cards.nth(8).getByRole('button',{name:'ดาวน์โหลด',exact:true}).isDisabled(),true);
  const error=cards.nth(4).getByRole('alert');
  assert.equal(await error.evaluate(e=>e.scrollHeight>e.clientHeight),true);
  await error.focus(); await page.keyboard.press('End');
  await page.waitForFunction(() => document.querySelector('.order-track-card__error').scrollTop > 0);
  assert.ok(await error.evaluate(e=>e.scrollTop>0),'keyboard can scroll full error text');
  await cards.nth(4).getByRole('button',{name:/ลองบันทึกบิล/}).focus(); await page.keyboard.press('Enter');
  await cards.nth(1).locator('.order-track-card__payment').click();
  await cards.nth(1).locator('.order-track-card__delivery').click();
  for(const name of ['ดูบิล','พิมพ์','ดาวน์โหลด']) await cards.nth(1).getByRole('button',{name,exact:true}).click();
  await cards.nth(1).locator('.order-track-card__delete').click();
  assert.deepEqual(await page.evaluate(()=>window.calls),[
    ['retry','TST-QA-ORD-4'],['payment','TST-QA-ORD-1'],['delivered','TST-QA-ORD-1'],
    ['open','TST-QA-ORD-1'],['print','TST-QA-ORD-1'],['pdf','TST-QA-ORD-1'],['delete','TST-QA-ORD-1']]);
  assert.deepEqual(requests,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS: adjacent action/footer rows, callbacks, keyboard retry/error scrolling, pending/failed/merged restrictions, export busy. No API writes or page errors.');
} finally { await browser.close(); }
