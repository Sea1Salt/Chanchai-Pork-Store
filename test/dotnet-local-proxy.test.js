import assert from "node:assert/strict";
import http from "node:http";
import { afterEach, test } from "node:test";
import { createDotnetHandler, parseDotnetApiUrl, proxyDotnetApi } from "../server/dotnet-proxy.js";
import { assertSameOrigin } from "../server/http.js";

const servers = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); })));
});
async function listen(handler) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  servers.push(server);
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}
function json(res, status = 200, body = { ok: true }, headers = {}) {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(JSON.stringify(body));
}
async function pair(handler, route = "/api/pos", extra = {}) {
  const upstream = await listen(handler);
  let local;
  local = await listen((req, res) => proxyDotnetApi(req, res, upstream.url, route, {
    env: { ALLOWED_ORIGINS: local.url }, localPort: new URL(local.url).port, ...extra,
  }));
  return { upstream, local, call: (body = { action: "getInitialData" }, options = {}) => fetch(`${local.url}${route}?ignored=1`, {
    method: "POST", headers: { origin: local.url, "content-type": "application/json", ...options.headers },
    body: JSON.stringify(body), ...Object.fromEntries(Object.entries(options).filter(([key]) => key !== "headers")),
  }) };
}

test("target allowlist fails closed deployed and rejects paths, credentials and alternate hosts", () => {
  assert.equal(parseDotnetApiUrl("http://127.0.0.1:5081").port, "5081");
  assert.equal(parseDotnetApiUrl("https://Pork-Store-api.nextgensea.com", 5173, { deployed: true }).origin, "https://pork-store-api.nextgensea.com");
  for (const value of ["", "https://test.nextgensea.com", "http://pork-store-api.nextgensea.com", "https://other.example", "https://pork-store-api.nextgensea.com/api", "https://pork-store-api.nextgensea.com?url=x", "https://user:pass@pork-store-api.nextgensea.com", "http://127.0.0.1:5173"]) {
    assert.throws(() => parseDotnetApiUrl(value));
  }
  assert.throws(() => parseDotnetApiUrl("http://127.0.0.1:5081", 5173, { deployed: true }));
});

test("origin policy trusts only exact configured/platform origins and rejects forged headers or wildcard", () => {
  const env = { VERCEL: "1", VERCEL_URL: "preview.vercel.app", VERCEL_PROJECT_PRODUCTION_URL: "pos.example", ALLOWED_ORIGINS: "https://custom.example" };
  for (const origin of ["https://preview.vercel.app", "https://pos.example", "https://custom.example"]) assert.doesNotThrow(() => assertSameOrigin({ method: "POST", headers: { origin } }, { env }));
  assert.throws(() => assertSameOrigin({ method: "POST", headers: { origin: "https://evil.example", host: "evil.example", "x-forwarded-host": "evil.example", "x-forwarded-proto": "https" } }, { env }), { code: "ORIGIN_NOT_ALLOWED" });
  assert.throws(() => assertSameOrigin({ method: "POST", headers: { "sec-fetch-site": "cross-site" } }, { env }), { code: "ORIGIN_NOT_ALLOWED" });
  assert.throws(() => assertSameOrigin({ method: "POST", headers: { cookie: "pork_pos_session=fake" } }, { env }), { code: "ORIGIN_NOT_ALLOWED" });
  assert.doesNotThrow(() => assertSameOrigin({ method: "POST", headers: {} }, { env }));
  assert.throws(() => assertSameOrigin({ method: "GET", headers: {} }, { env: { ALLOWED_ORIGINS: "*" } }), { code: "SERVER_NOT_CONFIGURED" });
});

test("deployed handler requires server API target before making requests", async () => {
  const local = await listen(createDotnetHandler("/api/auth", { env: { VERCEL: "1" } }));
  const result = await fetch(local.url);
  assert.equal(result.status, 503);
  assert.equal((await result.json()).code, "SERVER_NOT_CONFIGURED");
});

test("fixed route strips queries, forwarding headers and forged identity; session cookie remains .NET-owned", async () => {
  let observed;
  const { call, upstream } = await pair(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    observed = { path: req.url, headers: req.headers, body: JSON.parse(Buffer.concat(chunks)) };
    json(res, 200, { ok: true }, { "set-cookie": "pork_pos_session=opaque; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800" });
  });
  const result = await call({ action: "createOrder", token: "fake", actor: { role: "Admin" }, order: { seller: "fake", sellerId: "fake", items: [] } }, {
    headers: { cookie: "unrelated=private; pork_pos_session=opaque", "x-forwarded-host": "evil.example", "x-forwarded-for": "1.2.3.4" },
  });
  assert.equal(result.status, 200);
  assert.equal(observed.path, "/api/pos");
  assert.equal(observed.headers.origin, upstream.url);
  assert.equal(observed.headers.cookie, "pork_pos_session=opaque");
  assert.equal(observed.headers["x-forwarded-host"], undefined);
  assert.equal(observed.headers["x-forwarded-for"], undefined);
  assert.deepEqual(observed.body, { action: "createOrder", order: { items: [] } });
  assert.match(result.headers.get("set-cookie"), /Max-Age=28800/);
  assert.equal(result.headers.get("cache-control"), "no-store, max-age=0");
});

test("login, auth state, and logout preserve upstream session and clearing cookie", async () => {
  const seen = [];
  const { call, local } = await pair((req, res) => {
    seen.push(req.method);
    json(res, 200, req.method === "GET" ? { ok: true, session: { sellerId: "TST-QA" } } : { ok: true }, {
      "set-cookie": `pork_pos_session=${req.method === "DELETE" ? "" : "opaque"}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${req.method === "DELETE" ? "0" : "28800"}`,
    });
  }, "/api/auth");
  assert.equal((await call({ sellerId: "TST-QA", pin: "0000" })).status, 200);
  const state = await fetch(local.url, { headers: { cookie: "pork_pos_session=opaque" } });
  assert.equal((await state.json()).session.sellerId, "TST-QA");
  const logout = await fetch(local.url, { method: "DELETE", headers: { origin: local.url, cookie: "pork_pos_session=opaque" } });
  assert.match(logout.headers.get("set-cookie"), /Max-Age=0/);
  assert.deepEqual(seen, ["POST", "GET", "DELETE"]);
});

test("Vercel parsed object, string and Buffer requests are forwarded without stream hangs", async () => {
  const upstream = await listen(async (req, res) => {
    const parts = [];
    for await (const part of req) parts.push(part);
    assert.deepEqual(JSON.parse(Buffer.concat(parts)), { action: "getInitialData" });
    json(res);
  });
  for (const body of [{ action: "getInitialData" }, '{"action":"getInitialData"}', Buffer.from('{"action":"getInitialData"}')]) {
    const local = await listen((req, res) => {
      req.body = body;
      return proxyDotnetApi(req, res, upstream.url, "/api/pos", { env: {} });
    });
    const result = await fetch(local.url, { method: "POST" });
    assert.equal(result.status, 200);
  }
});

test("401, 403, conflict and rate limit preserve status/code without leaking raw upstream errors", async () => {
  for (const [status, code] of [[401, "SESSION_STALE"], [403, "FORBIDDEN"], [409, "ORDER_CONFLICT"], [429, "RATE_LIMITED"]]) {
    const { call } = await pair((_req, res) => json(res, status, { ok: false, code, error: "PRIVATE_BACKEND_DETAIL", stack: "private" }));
    const result = await call();
    assert.equal(result.status, status);
    const body = await result.json();
    assert.equal(body.code, code);
    assert.equal(body.stack, undefined);
    assert.doesNotMatch(body.error, /PRIVATE_BACKEND_DETAIL/);
  }
});

test("body limits, malformed JSON, unsupported action/method and forbidden origins never reach upstream", async () => {
  let requests = 0;
  const { call, local } = await pair((_req, res) => { requests++; json(res); });
  assert.equal((await call({ action: "getInitialData", data: "x".repeat(200_001) })).status, 413);
  assert.equal((await call(null, { body: "{" })).status, 400);
  assert.equal((await call({ action: "setupDatabase" })).status, 400);
  assert.equal((await call({ action: "createOrder", order: "invalid" })).status, 400);
  assert.equal((await call({ action: "createPorkReceipt", receipt: [] })).status, 400);
  assert.equal((await call({}, { headers: { origin: "https://evil.example" } })).status, 403);
  const wrongMethod = await fetch(local.url);
  assert.equal(wrongMethod.status, 405);
  assert.equal(wrongMethod.headers.get("allow"), "POST");
  assert.equal(requests, 0);
});

test("upstream timeout, redirects, HTML, malformed JSON and unsafe cookies fail safely without retry", async () => {
  for (const [handler, expected] of [
    [() => {}, 504],
    [(_req, res) => { res.writeHead(302, { location: "https://evil.example" }); res.end(); }, 502],
    [(_req, res) => res.end("<html>private</html>"), 502],
    [(_req, res) => { res.setHeader("content-type", "application/json"); res.end("broken"); }, 502],
    [(_req, res) => json(res, 200, { ok: true }, { "set-cookie": "pork_pos_session=fake; Domain=example.com; HttpOnly; SameSite=Strict" }), 502],
    [(_req, res) => json(res, 503, { ok: false, code: "DB_UNAVAILABLE", error: "private" }), 503],
  ]) {
    let count = 0;
    const { call } = await pair((req, res) => { count++; handler(req, res); }, "/api/pos", { timeoutMs: 40 });
    const response = await call();
    assert.equal(response.status, expected);
    assert.equal(response.headers.get("location"), null);
    assert.doesNotMatch(JSON.stringify(await response.json()), /private|example.com/);
    assert.equal(count, 1);
  }
});

test("connection refusal becomes a safe 502", async () => {
  const upstream = await listen((_req, res) => json(res));
  await new Promise((resolve) => upstream.server.close(resolve));
  const local = await listen((req, res) => proxyDotnetApi(req, res, upstream.url, "/api/auth", { env: {} }));
  const result = await fetch(local.url);
  assert.equal(result.status, 502);
  assert.equal((await result.json()).code, "UPSTREAM_REQUEST_FAILED");
});

test("parsed Vercel bodies and upstream responses obey size limits", async () => {
  let requests = 0;
  const upstream = await listen((_req, res) => { requests++; json(res, 200, { ok: true, data: "x".repeat(4_000_001) }); });
  const parsed = await listen((req, res) => {
    req.body = { action: "getInitialData", data: "x".repeat(200_001) };
    return proxyDotnetApi(req, res, upstream.url, "/api/pos", { env: {} });
  });
  assert.equal((await fetch(parsed.url, { method: "POST" })).status, 413);
  assert.equal(requests, 0);
  const local = await listen((req, res) => proxyDotnetApi(req, res, upstream.url, "/api/auth", { env: {} }));
  const response = await fetch(local.url);
  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, "UPSTREAM_INVALID_RESPONSE");
  assert.equal(requests, 1);
});

test("login limiter blocks excess requests before upstream and ignores spoofed generic IP", async () => {
  let requests = 0;
  const { call } = await pair((_req, res) => { requests++; json(res); }, "/api/auth");
  let response;
  for (let attempt = 0; attempt < 11; attempt++) response = await call({ sellerId: "TST-QA", pin: "0000" }, { headers: { "x-forwarded-for": `192.0.2.${attempt}` } });
  assert.equal(response.status, 429);
  assert.equal((await response.json()).code, "RATE_LIMITED");
  assert.ok(requests <= 10);
});
