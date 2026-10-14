// Render the real tracking page with local fixtures. No API or database writes.
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.POS_PLAYWRIGHT_ROOT || "playwright");
const base = process.env.POS_BASE_URL || "http://127.0.0.1:5173";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
await mkdir("tmp/order-table", { recursive: true });
const browser = await chromium.launch({ headless: true, channel: process.env.POS_BROWSER_CHANNEL || "msedge" });
const page = await browser.newPage();
const errors = [];
const apiRequests = [];
page.on("pageerror", (error) => { if (error.message !== "WebSocket closed without opened.") errors.push(error.message); });
page.on("response", (response) => { if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${new URL(response.url()).pathname}`); });
await page.route("**/api/**", (route) => { apiRequests.push(route.request().url()); return route.abort(); });
await page.route("**/__order-table-test", (route) => route.fulfill({ contentType: "text/html", body: `
<html lang="th"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><div id="root"></div><script type="module">
  import RefreshRuntime from '/@react-refresh';
  RefreshRuntime.injectIntoGlobalHook(window);
  window.$RefreshReg$=()=>{}; window.$RefreshSig$=()=>(type)=>type;
  window.__vite_plugin_react_preamble_installed__=true;
  await import('/src/index.css');
  const {default:React} = await import('/node_modules/.vite/deps/react.js');
  const {default:{createRoot}} = await import('/node_modules/.vite/deps/react-dom_client.js');
  const {default:OrdersPage} = await import('/src/features/orders/OrdersPage.jsx');
  const {StatusBadge,OrderSyncBadge,isOrderSynced} = await import('/src/features/orders/OrderBadges.jsx');
  const {buildCalendarDays} = await import('/src/domain/pos.js');
  const h=React.createElement;
  window.calls=[];
  const record=(action)=>(value)=>window.calls.push([action, typeof value==='object'?value.orderId:value]);
  const fixtures=Array.from({length:30},(_,index)=>({
    orderId:'TST-QA-ORD-'+String(index).padStart(3,'0'),customerName:'ลูกค้าทดสอบ '+(index+1),seller:'ผู้ขายทดสอบ',
    total:1000,paymentStatus:'unpaid',deliveryStatus:'pending',orderStatus:'active',sheetSyncStatus:'synced',items:[],
    ...(index===0?{paymentStatus:'paid',deliveryStatus:'pickup',orderStatus:'completed'}:{}),
    ...(index===2?{customerName:'ลูกค้าชื่อยาวมาก '.repeat(20),seller:'ผู้ขายชื่อยาว '.repeat(10),total:12345678}:{}),
    ...(index===3?{sheetSyncStatus:'pending'}:{}),
    ...(index===4?{sheetSyncStatus:'failed',sheetSyncError:'ข้อผิดพลาดทดสอบ '.repeat(20)}:{})
  }));
  const merged=new Map([
    ['TST-QA-ORD-005',{mergedBillId:'TST-QA-MBL-001',paymentStatus:'paid'}],
    ['TST-QA-ORD-006',{mergedBillId:'TST-QA-MBL-002',paymentStatus:'unpaid'}],
  ]);
  function Harness(){
    const [search,setSearch]=React.useState(''); const [filter,setFilter]=React.useState('all');
    const [categoryFilter,setCategory]=React.useState('all'); const [date,setDate]=React.useState('2026-10-05');
    const [manager,setManager]=React.useState(true); const [busy,setBusy]=React.useState(false);
    window.setManager=setManager; window.setBusy=setBusy;
    const filtered=fixtures.filter(order=>date==='2026-10-05' && (filter==='all'||order.paymentStatus===filter)
      && (order.orderId.includes(search)||order.customerName.includes(search)));
    return h(OrdersPage,{
      appShellProps:{},
      calendar:{selectedDate:date,days:buildCalendarDays(date,{'2026-10-05':{count:30}}),onDateChange:setDate,summary:{count:30,total:12374678,unpaid:29,pending:29}},
      list:{orders:fixtures,filteredOrders:filtered,activeMergedBillsByOrderId:merged,canManageMergedBills:manager,
        search,onSearchChange:setSearch,filter,onFilterChange:setFilter,categoryFilter,onCategoryFilterChange:setCategory,
        categorySummary:{totalCount:30,categories:[],generalCount:30,unassignedCount:0}},
      receipt:{busy,error:'',print:record('print'),exportPdf:record('pdf')},
      actions:{retrySync:record('retry'),markDelivered:record('delivered'),openOrder:record('open'),recordPayment:record('payment'),deleteOrder:record('delete'),goToFreshSale:record('sale')},
      renderStatusBadge:(value,compact)=>h(StatusBadge,{value,compact}),renderSyncBadge:order=>h(OrderSyncBadge,{order}),isOrderSynced
    });
  }
  createRoot(document.getElementById('root')).render(h(Harness));
</script></body></html>` }));

try {
  await page.goto(`${base}/__order-table-test`);
  await page.locator('.orders-table').waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.getByRole('button',{name:'ตาราง',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('thead th').count(),7);
  assert.equal(await page.locator('tbody tr').count(),30);
  for(const [width,height] of [[320,800],[360,800],[768,1024],[1024,900],[1440,900]]) {
    await page.setViewportSize({width,height});
    const geometry=await page.locator('.orders-table-scroll').evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,height:el.clientHeight,scrollHeight:el.scrollHeight,pageWidth:document.documentElement.scrollWidth,viewport:window.innerWidth}));
    assert.ok(geometry.pageWidth<=geometry.viewport,'The table must not widen the page');
    assert.ok(geometry.scrollHeight>geometry.height,'Long lists scroll inside the table');
    assert.ok(geometry.height<=Math.min(height*.65,640)+1);
    if(width<1440) assert.ok(geometry.scrollWidth>geometry.width);
    console.log(width+'px: no page overflow; internal table scroll PASS');
    if(width===360||width===1440) await page.screenshot({path:'tmp/order-table/'+width+'.png',fullPage:true});
  }
  await page.setViewportSize({width:360,height:800});
  const scrollArea=page.getByRole('region',{name:'รายการบิลแบบตาราง เลื่อนเพื่อดูข้อมูลเพิ่มเติม'});
  await scrollArea.focus();
  await scrollArea.press('ArrowRight');
  await page.waitForFunction(()=>document.querySelector('.orders-table-scroll').scrollLeft>0);
  await page.locator('tbody tr').nth(1).getByRole('button',{name:/เปิดรายละเอียด/}).click();
  assert.equal(await scrollArea.evaluate(el=>el.scrollLeft>0),true,'Mobile actions are reachable by scrolling');
  await scrollArea.evaluate(el=>{el.scrollTop=180;});
  const headerOffset=await scrollArea.evaluate(el=>el.querySelector('thead th').getBoundingClientRect().top-el.getBoundingClientRect().top);
  assert.ok(Math.abs(headerOffset)<2,'Column headings stay visible while scrolling rows');
  await scrollArea.evaluate(el=>{el.scrollLeft=0;el.scrollTop=0;});
  await page.setViewportSize({width:1440,height:900});
  assert.equal(await page.locator('.orders-tracking-layout > :first-child').evaluate(el=>getComputedStyle(el).position),'static','Calendar must not overlap the full-width table');
  const rows=page.locator('tbody tr');
  const second=rows.nth(1);
  await second.getByRole('button',{name:/รับชำระ/}).click();
  assert.equal(await page.getByRole('dialog',{name:'รับชำระเพิ่ม'}).isVisible(),true);
  await page.getByRole('dialog',{name:'รับชำระเพิ่ม'}).getByRole('button',{name:'ยกเลิก',exact:true}).click();
  await second.getByRole('button',{name:/ยืนยันส่งแล้ว/}).click();
  for(const name of [/เปิดรายละเอียด/,/^พิมพ์ /,/ดาวน์โหลด PDF/]) await second.getByRole('button',{name}).click();
  await second.getByRole('button',{name:/ลบบิล/}).click();
  assert.equal(await page.getByRole('dialog',{name:'ลบบิลถาวร?'}).isVisible(),true);
  await page.getByRole('dialog',{name:'ลบบิลถาวร?'}).getByRole('button',{name:'ยกเลิก',exact:true}).click();
  await rows.nth(4).getByRole('button',{name:/ลองบันทึกบิล/}).press('Enter');
  for(const index of [5,6]) {
    assert.equal(await rows.nth(index).getByRole('button',{name:/รับชำระ/}).isDisabled(),true);
    assert.equal(await rows.nth(index).getByRole('button',{name:/ลบบิล/}).isDisabled(),true);
  }
  assert.equal(await rows.nth(5).getByRole('button',{name:/ยืนยันส่งแล้ว/}).isDisabled(),true);
  assert.equal(await rows.nth(6).getByRole('button',{name:/ยืนยันส่งแล้ว/}).isEnabled(),true);
  await page.evaluate(()=>window.setManager(false));
  await page.waitForFunction(()=>document.querySelectorAll('tbody tr')[6].querySelector('.orders-table__delivery').disabled);
  for(const index of [3,4]) assert.equal(await rows.nth(index).locator('.orders-table__action').count(),0);
  assert.equal(await rows.nth(3).getByRole('button',{name:/ลบบิล/}).isDisabled(),true);
  await page.evaluate(()=>window.setBusy(true));
  await page.waitForFunction(()=>document.querySelector('[aria-label="ดาวน์โหลด PDF TST-QA-ORD-001"]').disabled);
  const search=page.getByPlaceholder('ค้นหาเลขบิล ลูกค้า หรือผู้ขาย');
  await search.fill('TST-QA-ORD-001');
  await page.waitForFunction(()=>document.querySelectorAll('tbody tr').length===1);
  await page.getByRole('button',{name:'การ์ด',exact:true}).click();
  assert.equal(await page.locator('.order-track-card').count(),1);
  assert.equal(await search.inputValue(),'TST-QA-ORD-001');
  await page.getByRole('button',{name:'ตาราง',exact:true}).press('Enter');
  assert.equal(await page.locator('tbody tr').count(),1);
  await search.fill('ไม่มีบิลตรงกับคำนี้');
  assert.equal(await page.getByText('ไม่มีบิลในวันที่เลือก',{exact:true}).isVisible(),true);
  assert.deepEqual(await page.evaluate(()=>window.calls),[
    ['open','TST-QA-ORD-001'],
    ['delivered','TST-QA-ORD-001'],['open','TST-QA-ORD-001'],['print','TST-QA-ORD-001'],['pdf','TST-QA-ORD-001'],['retry','TST-QA-ORD-004']
  ]);
  assert.deepEqual(apiRequests,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS: table/card switch preserves search; payment/delete dialogs; action callbacks; pending/failed/merged locks; PDF busy; keyboard; empty state; no API requests or page errors.');
} finally { await browser.close(); }
