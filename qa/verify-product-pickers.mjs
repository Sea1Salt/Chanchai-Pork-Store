// Real-browser layout check for the sales and receiving product pickers.
// Synthetic catalog only; no API calls, authentication, or database writes.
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
await page.route("**/__product-picker-test", (route) => route.fulfill({ contentType: "text/html", body: `
<html lang="th"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><div id="root"></div><script type="module">
  import RefreshRuntime from '/@react-refresh';
  RefreshRuntime.injectIntoGlobalHook(window);
  window.$RefreshReg$=()=>{}; window.$RefreshSig$=()=>(type)=>type;
  window.__vite_plugin_react_preamble_installed__=true;
  await import('/src/index.css');
  const {default:React} = await import('/node_modules/.vite/deps/react.js');
  const {default:{createRoot}} = await import('/node_modules/.vite/deps/react-dom_client.js');
  const {default:ProductPicker} = await import('/src/features/sales/components/ProductPicker.jsx');
  const {default:PorkReceivingPage} = await import('/src/features/receiving/PorkReceivingPage.jsx');
  const h=React.createElement;
  const categories=[{id:'primary',label:'ชิ้นส่วนหลัก'},{id:'other',label:'อื่นๆ'}];
  const products=Array.from({length:24},(_,index)=>({id:'TST-QA-P'+index,name:'สินค้าทดสอบ '+index,category:'primary',price:100}));
  function Harness(){
    const [mode,setMode]=React.useState('sales');
    const [open,setOpen]=React.useState(true);
    const [selected,setSelected]=React.useState(new Set());
    const [search,setSearch]=React.useState('');
    const add=(product)=>setSelected(previous=>new Set([...previous,product.id]));
    window.showPicker=(nextMode)=>{setMode(nextMode);setOpen(true);setSelected(new Set());setSearch('');};
    const draft={selectedOrderProducts:[],selectedProductIds:selected,customOrderProducts:[],orderLineItems:{},addProduct:add,addCustomProduct:()=>({ok:true})};
    const controller={tab:'new',receivedDate:'2026-10-17',sourceName:'',note:'',draft,totals:{totalWeight:0,totalCost:0},save:()=>{},formError:''};
    return mode==='sales'
      ? h(ProductPicker,{open,categories,selectedCategory:'primary',productSearch:search,visibleProducts:products.filter(product=>product.name.includes(search)),selectedProductIds:selected,selectedCount:selected.size,customProductName:'',customProductError:'',customProducts:[],renderProductImage:()=>null,onCategoryChange:()=>{},onProductSearchChange:setSearch,onCustomProductNameChange:()=>{},onAddCustomProduct:()=>{},onAddProduct:add,onClose:()=>setOpen(false)})
      : h(PorkReceivingPage,{appShellProps:{},products,categories,controller});
  }
  createRoot(document.getElementById('root')).render(h(Harness));
</script></body></html>` }));

try {
  await page.goto(`${base}/__product-picker-test`);
  await page.waitForFunction(() => typeof window.showPicker === "function");
  for (const [mode, title] of [["sales", "เพิ่มสินค้า"], ["receiving", "เพิ่มสินค้ารับเข้า"]]) {
    for (const [width, height] of [[320, 568], [360, 800], [390, 844], [768, 1024], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      if (mode === "receiving") {
        await page.evaluate(() => window.showPicker("receiving"));
        await page.getByRole("button", { name: "เพิ่มสินค้า", exact: true }).click();
      } else {
        await page.evaluate(() => window.showPicker("sales"));
      }
      const dialog = page.getByRole("dialog", { name: title });
      await dialog.waitFor();
      const geometry = await dialog.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const scroll = element.querySelector('.min-h-0.flex-1');
        const footer = element.lastElementChild.getBoundingClientRect();
        return { top: box.top, bottom: box.bottom, height: box.height,
          listHeight: scroll.clientHeight, listScrollHeight: scroll.scrollHeight,
          footerBottom: footer.bottom, pageWidth: document.documentElement.scrollWidth,
          viewportWidth: window.innerWidth };
      });
      assert.ok(geometry.pageWidth <= geometry.viewportWidth, `${mode} ${width}: no horizontal page overflow`);
      assert.ok(geometry.listScrollHeight > geometry.listHeight, `${mode} ${width}: product list scrolls inside dialog`);
      assert.ok(geometry.footerBottom <= height + 1, `${mode} ${width}: footer remains visible`);
      if (width < 640) {
        assert.ok(Math.abs(geometry.height - height * 0.6) <= 2, `${mode} ${width}: picker uses 60% of mobile viewport`);
        assert.ok(Math.abs(geometry.top - height * 0.4) <= 2 && geometry.bottom >= height - 2, `${mode} ${width}: picker remains bottom aligned`);
        assert.ok(geometry.listHeight > 0, `${mode} ${width}: product list stays usable`);
      } else {
        assert.ok(geometry.height < height, `${mode} ${width}: desktop/tablet modal remains bounded`);
      }
      await dialog.getByRole("button", { name: /สินค้าทดสอบ 0/ }).first().click();
      assert.match(await dialog.locator('button').last().innerText(), /เลือกแล้ว 1 รายการ/);
      await dialog.getByRole("button", { name: /เสร็จสิ้น/ }).click();
      assert.equal(await page.getByRole("dialog", { name: title }).count(), 0);
      console.log(`${mode} ${width}x${height}: PASS`);
    }
  }
  assert.deepEqual(apiRequests, []);
  assert.deepEqual(errors, []);
  console.log("PASS: both pickers, mobile and desktop geometry, selection, close, no API or browser errors");
} finally {
  await browser.close();
}
