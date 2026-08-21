import test from "node:test";
import assert from "node:assert/strict";
import { callAppsScript } from "../server/apps-script-client.js";

test("invalid Apps Script responses log metadata without response bodies or secrets", { concurrency: false }, async () => {
  const originalFetch = globalThis.fetch;
  const originalWarn = console.warn;
  const originalUrl = process.env.GOOGLE_SCRIPT_URL;
  const originalToken = process.env.GOOGLE_SCRIPT_TOKEN;
  const logs = [];
  const secretToken = "test-secret-token-never-log";
  const pin = "4321";

  process.env.GOOGLE_SCRIPT_URL = "https://example.invalid/apps-script";
  process.env.GOOGLE_SCRIPT_TOKEN = secretToken;
  globalThis.fetch = async () => new Response("<html>temporary upstream error</html>", {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
  console.warn = (entry) => logs.push(String(entry));

  try {
    await assert.rejects(
      callAppsScript("loginSeller", { sellerId: "S001", pin }),
      (error) => error.code === "UPSTREAM_INVALID_RESPONSE" && error.statusCode === 502
    );

    assert.equal(logs.length, 1);
    const entry = JSON.parse(logs[0]);
    assert.equal(entry.event, "apps_script_request");
    assert.equal(entry.action, "loginSeller");
    assert.equal(entry.code, "UPSTREAM_INVALID_RESPONSE");
    assert.equal(entry.upstreamStatus, 200);
    assert.equal(entry.upstreamContentType, "text/html; charset=utf-8");
    assert.equal(entry.upstreamBodyLength, 37);
    assert.equal(logs[0].includes(secretToken), false);
    assert.equal(logs[0].includes(pin), false);
    assert.equal(logs[0].includes("temporary upstream error"), false);
  } finally {
    globalThis.fetch = originalFetch;
    console.warn = originalWarn;
    if (originalUrl === undefined) delete process.env.GOOGLE_SCRIPT_URL;
    else process.env.GOOGLE_SCRIPT_URL = originalUrl;
    if (originalToken === undefined) delete process.env.GOOGLE_SCRIPT_TOKEN;
    else process.env.GOOGLE_SCRIPT_TOKEN = originalToken;
  }
});

test("customer schema migration requirement maps to HTTP 503", { concurrency: false }, async () => {
  const originalFetch = globalThis.fetch;
  const originalWarn = console.warn;
  const originalUrl = process.env.GOOGLE_SCRIPT_URL;
  const originalToken = process.env.GOOGLE_SCRIPT_TOKEN;

  process.env.GOOGLE_SCRIPT_URL = "https://example.invalid/apps-script";
  process.env.GOOGLE_SCRIPT_TOKEN = "test-token";
  globalThis.fetch = async () => new Response(JSON.stringify({
    ok: false,
    code: "SCHEMA_MIGRATION_REQUIRED",
    error: "Customers schema migration is required.",
  }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
  console.warn = () => {};

  try {
    await assert.rejects(
      callAppsScript("upsertCustomer", { customer: { id: "TST-CUSTOMER" } }),
      (error) => error.code === "SCHEMA_MIGRATION_REQUIRED" && error.statusCode === 503
    );
  } finally {
    globalThis.fetch = originalFetch;
    console.warn = originalWarn;
    if (originalUrl === undefined) delete process.env.GOOGLE_SCRIPT_URL;
    else process.env.GOOGLE_SCRIPT_URL = originalUrl;
    if (originalToken === undefined) delete process.env.GOOGLE_SCRIPT_TOKEN;
    else process.env.GOOGLE_SCRIPT_TOKEN = originalToken;
  }
});
