import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { performance } from "node:perf_hooks";
import { Buffer } from "node:buffer";

const baseUrl = String(process.env.POS_BASE_URL || "").trim().replace(/\/$/, "");
const profileInput = String(process.env.POS_PROFILE_DIR || "").trim();
const playwrightRootInput = String(process.env.POS_PLAYWRIGHT_ROOT || "").trim();
const receivingMonth = String(process.env.POS_BENCH_RECEIVING_MONTH || "").trim();
const headless = String(process.env.POS_BENCH_HEADLESS || "true").toLowerCase() !== "false";
let expect;

async function runBenchmark() {
  const runtime = loadPlaywrightRuntime(playwrightRootInput);
  const chromium = runtime.chromium;
  expect = runtime.expect;
  const origin = requireSafeBaseUrl(baseUrl);
  const month = requireReceivingMonth(receivingMonth);
  const profileDir = resolveOptionalTempProfile(profileInput);
  const browser = profileDir ? null : await chromium.launch({ headless });
  const context = profileDir
    ? await chromium.launchPersistentContext(profileDir, { headless, viewport: { width: 1440, height: 900 } })
    : await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = context.pages()[0] || await context.newPage();
  const requestStarts = new WeakMap();
  const errors = new Map();
  let pageErrorCount = 0;
  let consoleErrorCount = 0;

  context.on("request", (request) => requestStarts.set(request, performance.now()));
  context.on("response", (response) => {
    if (response.ok() || !isSameOrigin(response.url(), origin)) return;
    addError(errors, response.request().method(), response.url(), response.status(), origin);
  });
  context.on("requestfailed", (request) => {
    if (!isSameOrigin(request.url(), origin)) return;
    addError(errors, request.method(), request.url(), 0, origin);
  });
  page.on("pageerror", () => { pageErrorCount += 1; });
  page.on("console", (message) => { if (message.type() === "error") consoleErrorCount += 1; });
  await installPerformanceObservers(page);

  try {
    const initialResponsePromise = page.waitForResponse(isGetInitialDataResponse, { timeout: 30_000 });
    const navigationStarted = performance.now();
    await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
    const initialResponse = await initialResponsePromise;
    await waitForAuthenticatedUi(page);
    const initialUiReadyMs = roundMs(performance.now() - navigationStarted);
    await page.waitForTimeout(250);
    const initialApi = await responseMetrics(initialResponse, requestStarts);
    assertFixtureCounts(initialApi);
    const initialPage = await collectPageMetrics(page, initialUiReadyMs);

    const sequentialCalls = await page.evaluate(async () => {
      const results = [];
      for (let index = 0; index < 10; index += 1) {
        const startedAt = performance.now();
        const response = await fetch("/api/pos", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "getInitialData" }),
        });
        const text = await response.text();
        const parseStartedAt = performance.now();
        const data = JSON.parse(text);
        const parseMs = performance.now() - parseStartedAt;
        const orders = Array.isArray(data.orders) ? data.orders : [];
        results.push({
          clientElapsedMs: performance.now() - startedAt,
          upstreamDurationMs: Number(data.durationMs || 0),
          parseMs,
          bytes: new TextEncoder().encode(text).length,
          status: response.status,
          orders: orders.length,
          orderItems: orders.reduce((sum, order) => sum + (Array.isArray(order.items) ? order.items.length : 0), 0),
          bucketCounts: Object.values(orders.reduce((counts, order) => {
            const dateKey = String(order.createdAt || order.updatedAt || "").slice(0, 10);
            counts[dateKey] = Number(counts[dateKey] || 0) + 1;
            return counts;
          }, {})).sort((left, right) => left - right),
        });
      }
      return results;
    });
    sequentialCalls.forEach(assertFixtureCounts);

    const receivingCalls = await page.evaluate(async ({ month: requestMonth }) => {
      const results = [];
      for (let index = 0; index < 10; index += 1) {
        const startedAt = performance.now();
        const response = await fetch("/api/pos", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "getPorkReceipts", month: requestMonth }),
        });
        const text = await response.text();
        const parseStartedAt = performance.now();
        const data = JSON.parse(text);
        const parseMs = performance.now() - parseStartedAt;
        const receipts = Array.isArray(data.receipts) ? data.receipts : [];
        results.push({
          clientElapsedMs: performance.now() - startedAt,
          upstreamDurationMs: Number(data.durationMs || 0),
          parseMs,
          bytes: new TextEncoder().encode(text).length,
          status: response.status,
          receipts: receipts.length,
          receiptItems: receipts.reduce((sum, receipt) => sum + (Array.isArray(receipt.items) ? receipt.items.length : 0), 0),
          bucketCounts: Object.values(receipts.reduce((counts, receipt) => {
            const dateKey = String(receipt.receivedAt || "").slice(0, 10);
            counts[dateKey] = Number(counts[dateKey] || 0) + 1;
            return counts;
          }, {})).sort((left, right) => left - right),
        });
      }
      return results;
    }, { month });
    receivingCalls.forEach(assertReceivingFixtureCounts);

    const reloads = [];
    for (let index = 0; index < 5; index += 1) {
      const responsePromise = page.waitForResponse(isGetInitialDataResponse, { timeout: 30_000 });
      const startedAt = performance.now();
      await page.reload({ waitUntil: "domcontentloaded" });
      const response = await responsePromise;
      await waitForAuthenticatedUi(page);
      const uiReadyMs = roundMs(performance.now() - startedAt);
      await page.waitForTimeout(250);
      const api = await responseMetrics(response, requestStarts);
      assertFixtureCounts(api);
      reloads.push({ api, page: await collectPageMetrics(page, uiReadyMs) });
    }

    const interactions = await collectInteractionTimings(page);
    const report = {
      schemaVersion: 1,
      ok: 1,
      fixture: {
        orders: initialApi.orders,
        orderItems: initialApi.orderItems,
        dateBuckets: initialApi.bucketCounts.length,
        bucketCounts: initialApi.bucketCounts,
        receipts: receivingCalls[0].receipts,
        receiptItems: receivingCalls[0].receiptItems,
        receiptDateBuckets: receivingCalls[0].bucketCounts.length,
        receiptBucketCounts: receivingCalls[0].bucketCounts,
      },
      initialLoad: { api: initialApi, page: initialPage },
      sequentialGetInitialData: sequentialCalls.map(roundMetricObject),
      sequentialGetPorkReceipts: receivingCalls.map(roundMetricObject),
      reloads,
      interactions,
      errors: {
        requests: Array.from(errors.values()).sort((left, right) =>
          left.path.localeCompare(right.path) || left.method.localeCompare(right.method) || left.status - right.status
        ),
        page: pageErrorCount,
        console: consoleErrorCount,
      },
    };

    expect(report.errors.requests).toEqual([]);
    expect(report.errors.page).toBe(0);
    expect(report.errors.console).toBe(0);
    console.log(JSON.stringify(report));
  } finally {
    await context.close();
    await browser?.close();
  }
}

function requireSafeBaseUrl(value) {
  if (!value) throw new Error("POS_BASE_URL is required.");
  const parsed = new URL(value);
  if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("POS_BASE_URL must use HTTP or HTTPS.");
  return parsed.origin;
}

function requireReceivingMonth(value) {
  if (!/^\d{4}-\d{2}$/.test(value)) throw new Error("POS_BENCH_RECEIVING_MONTH must use YYYY-MM.");
  return value;
}

function resolveOptionalTempProfile(value) {
  if (!value) return "";
  return resolveTempDirectory(value, "POS_PROFILE_DIR");
}

function resolveTempDirectory(value, label) {
  const resolved = path.resolve(value);
  const temporaryRoot = path.resolve(os.tmpdir());
  const relative = path.relative(temporaryRoot, resolved);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`${label} must stay under the operating-system temporary directory.`);
  }
  return resolved;
}

function loadPlaywrightRuntime(value) {
  if (!value) throw new Error("POS_PLAYWRIGHT_ROOT is required.");
  const root = resolveTempDirectory(value, "POS_PLAYWRIGHT_ROOT");
  const requireFromTemporaryRoot = createRequire(path.join(root, "package.json"));
  return requireFromTemporaryRoot("@playwright/test");
}

function isSameOrigin(value, origin) {
  try { return new URL(value).origin === origin; }
  catch { return false; }
}

function isGetInitialDataResponse(response) {
  if (response.request().method() !== "POST") return false;
  if (new URL(response.url()).pathname !== "/api/pos") return false;
  try { return response.request().postDataJSON()?.action === "getInitialData"; }
  catch { return false; }
}

function addError(errors, method, value, status, origin) {
  const parsed = new URL(value, origin);
  const key = `${method}:${parsed.pathname}:${status}`;
  const current = errors.get(key) || { method, path: parsed.pathname, status, count: 0 };
  current.count += 1;
  errors.set(key, current);
}

async function installPerformanceObservers(page) {
  await page.addInitScript(() => {
    window.__QA_BENCHMARK_METRICS__ = { lcpMs: 0, longTaskCount: 0, longTaskDurationMs: 0 };
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const latest = entries[entries.length - 1];
        if (latest) window.__QA_BENCHMARK_METRICS__.lcpMs = latest.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          window.__QA_BENCHMARK_METRICS__.longTaskCount += 1;
          window.__QA_BENCHMARK_METRICS__.longTaskDurationMs += entry.duration;
        });
      }).observe({ type: "longtask", buffered: true });
    } catch {}
  });
}

async function waitForAuthenticatedUi(page) {
  const dashboardButton = page.getByRole("button", { name: "Dashboard", exact: true });
  try { await dashboardButton.waitFor({ state: "visible", timeout: 20_000 }); }
  catch { throw new Error("Authenticated temporary browser profile is required."); }
}

async function responseMetrics(response, requestStarts) {
  const text = await response.text();
  const parseOnlyStartedAt = performance.now();
  const data = JSON.parse(text);
  const parseMs = performance.now() - parseOnlyStartedAt;
  const completedAt = performance.now();
  const orders = Array.isArray(data.orders) ? data.orders : [];
  const bucketCounts = Object.values(orders.reduce((counts, order) => {
    const dateKey = String(order.createdAt || order.updatedAt || "").slice(0, 10);
    counts[dateKey] = Number(counts[dateKey] || 0) + 1;
    return counts;
  }, {})).sort((left, right) => left - right);
  return roundMetricObject({
    clientElapsedMs: completedAt - (requestStarts.get(response.request()) || completedAt),
    upstreamDurationMs: Number(data.durationMs || 0),
    parseMs,
    bytes: Buffer.byteLength(text, "utf8"),
    status: response.status(),
    orders: orders.length,
    orderItems: orders.reduce((sum, order) => sum + (Array.isArray(order.items) ? order.items.length : 0), 0),
    bucketCounts,
  });
}

function assertFixtureCounts(metrics) {
  expect(metrics.status).toBe(200);
  expect(metrics.orders).toBe(500);
  expect(metrics.orderItems).toBe(2000);
  expect(metrics.bucketCounts).toHaveLength(15);
  expect(metrics.bucketCounts.reduce((sum, count) => sum + count, 0)).toBe(500);
  expect(metrics.bucketCounts.every((count) => count === 33 || count === 34)).toBe(true);
}

function assertReceivingFixtureCounts(metrics) {
  expect(metrics.status).toBe(200);
  expect(metrics.receipts).toBe(100);
  expect(metrics.receiptItems).toBe(1000);
  expect(metrics.bucketCounts).toHaveLength(15);
  expect(metrics.bucketCounts.reduce((sum, count) => sum + count, 0)).toBe(100);
  expect(metrics.bucketCounts.filter((count) => count === 7).length).toBe(10);
  expect(metrics.bucketCounts.filter((count) => count === 6).length).toBe(5);
}

async function collectPageMetrics(page, uiReadyMs) {
  const metrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType("navigation")[0];
    const firstContentfulPaint = performance.getEntriesByName("first-contentful-paint")[0];
    const observed = window.__QA_BENCHMARK_METRICS__ || {};
    return {
      navigationMs: Number(navigation?.duration || 0),
      domContentLoadedMs: Number(navigation?.domContentLoadedEventEnd || 0),
      loadEventMs: Number(navigation?.loadEventEnd || 0),
      fcpMs: Number(firstContentfulPaint?.startTime || 0),
      lcpMs: Number(observed.lcpMs || 0),
      longTaskCount: Number(observed.longTaskCount || 0),
      longTaskDurationMs: Number(observed.longTaskDurationMs || 0),
      domNodes: document.getElementsByTagName("*").length,
    };
  });
  return roundMetricObject({ ...metrics, uiReadyMs });
}

async function collectInteractionTimings(page) {
  const dashboardMs = await measure(async () => {
    await page.getByRole("button", { name: "Dashboard", exact: true }).click();
    await page.getByRole("heading", { name: "Dashboard", exact: true }).waitFor();
  });
  const ordersMs = await measure(async () => {
    await page.getByRole("button", { name: "ติดตามบิล", exact: true }).click();
    await page.getByRole("heading", { name: "รายการติดตามบิล", exact: true }).waitFor();
  });

  const search = page.getByPlaceholder("ค้นหาเลขบิล ลูกค้า หรือผู้ขาย");
  const searchMs = await measure(async () => {
    await search.fill("TST-QA-PERF-ORD-");
    await settleUi(page);
  });
  await search.fill("");

  const statusGroup = page.getByRole("group", { name: "กรองบิลตามสถานะ" });
  const statusButton = statusGroup.getByRole("button", { name: "ยังไม่จ่าย", exact: true });
  const statusMs = await measure(async () => {
    await statusButton.click();
    await expect(statusButton).toHaveAttribute("aria-pressed", "true");
  });
  await statusGroup.getByRole("button", { name: "ทั้งหมด", exact: true }).click();

  const categoryGroup = page.getByRole("group", { name: "กรองบิลตามหมวดหมู่ลูกค้า" });
  const categoryButton = categoryGroup.getByRole("button").nth(1);
  const categoryMs = await measure(async () => {
    await categoryButton.click();
    await expect(categoryButton).toHaveAttribute("aria-pressed", "true");
  });
  await categoryGroup.getByRole("button").first().click();

  const modalMs = await measure(async () => {
    await page.getByRole("button", { name: "ดูบิล", exact: true }).first().click();
    await page.getByText("Saved Order", { exact: true }).waitFor();
  });
  await page.getByRole("button", { name: "ปิด", exact: true }).click();

  const receivingMs = await measure(async () => {
    await page.getByRole("button", { name: "รับหมู", exact: true }).click();
    await page.getByRole("heading", { name: "รับหมู", exact: true }).waitFor();
  });
  const receivingHistoryMs = await measure(async () => {
    await page.getByRole("button", { name: "ประวัติรับหมู", exact: true }).click();
    await settleUi(page);
  });

  return roundMetricObject({ dashboardMs, ordersMs, searchMs, statusMs, categoryMs, modalMs, receivingMs, receivingHistoryMs });
}

async function measure(operation) {
  const startedAt = performance.now();
  await operation();
  return roundMs(performance.now() - startedAt);
}

async function settleUi(page) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

function roundMetricObject(value) {
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [
    key,
    typeof entry === "number" ? roundMs(entry) : entry,
  ]));
}

function roundMs(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

try {
  if (String(process.env.POS_BENCH_LIST_ONLY || "") === "1") {
    loadPlaywrightRuntime(playwrightRootInput);
    console.log(JSON.stringify({ schemaVersion: 1, ok: 1, listOnly: 1 }));
  } else {
    await runBenchmark();
  }
} catch {
  console.error(JSON.stringify({ schemaVersion: 1, ok: 0 }));
  process.exitCode = 1;
}
