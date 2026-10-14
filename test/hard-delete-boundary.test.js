import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import http from "node:http";
import { afterEach, test } from "node:test";
import { proxyDotnetApi } from "../server/dotnet-proxy.js";
import { assertDataAction, isReadDataAction, POS_ACTION_ROLES } from "../server/repositories/contract.js";

const servers = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  })));
});

async function listen(handler) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  servers.push(server);
  return `http://127.0.0.1:${server.address().port}`;
}

async function proxyPair(upstreamHandler) {
  const upstreamUrl = await listen(upstreamHandler);
  let localUrl;
  localUrl = await listen((req, res) => proxyDotnetApi(req, res, upstreamUrl, "/api/pos", {
    env: { ALLOWED_ORIGINS: localUrl },
    localPort: new URL(localUrl).port,
  }));
  return async (body) => fetch(`${localUrl}/api/pos`, {
    method: "POST",
    headers: {
      origin: localUrl,
      cookie: "unrelated=private; pork_pos_session=opaque",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

test("hard delete is a write action restricted to Admin while legacy safe delete retains its roles", () => {
  const contract = JSON.parse(readFileSync(new URL("../contracts/actions.json", import.meta.url), "utf8"));
  assert.deepEqual(contract.actions.hardDeleteOrder, {
    channel: "pos", readOnly: false, roles: ["Admin"],
  });
  assert.deepEqual(POS_ACTION_ROLES.hardDeleteOrder, ["Admin"]);
  assert.equal(assertDataAction("hardDeleteOrder"), "hardDeleteOrder");
  assert.equal(isReadDataAction("hardDeleteOrder"), false);
  assert.deepEqual(contract.actions.deleteOrder.roles, ["Seller", "Manager", "Admin"]);
  assert.deepEqual(POS_ACTION_ROLES.deleteOrder, ["Seller", "Manager", "Admin"]);
});

test("hard delete forwards impact confirmation and session while stripping forged actor identity", async () => {
  let seen;
  const call = await proxyPair(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    seen = { path: req.url, cookie: req.headers.cookie, body: JSON.parse(Buffer.concat(chunks)) };
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, orderId: "TST-QA-ORDER-1", deletedMergedBillIds: [] }));
  });
  const body = {
    action: "hardDeleteOrder",
    orderId: "TST-QA-ORDER-1",
    expectedUpdatedAt: "2026-10-13T01:00:00.000Z",
    expectedMergedBills: [{ mergedBillId: "TST-QA-MERGED-1", expectedUpdatedAt: "2026-10-13T01:01:00.000Z" }],
    expectedAffectedOrderIds: ["TST-QA-ORDER-2"],
    confirmPermanentDelete: true,
    token: "forged",
    actor: { role: "Admin" },
  };
  const result = await call(body);
  assert.equal(result.status, 200);
  assert.equal((await result.json()).orderId, body.orderId);
  assert.equal(seen.path, "/api/pos");
  assert.equal(seen.cookie, "pork_pos_session=opaque");
  assert.deepEqual(seen.body, Object.fromEntries(Object.entries(body).filter(([key]) => !["token", "actor"].includes(key))));
});

test("hard delete denial and changed-impact conflict retain safe status and code", async () => {
  for (const [status, code] of [[403, "FORBIDDEN"], [409, "DELETE_IMPACT_CHANGED"]]) {
    const call = await proxyPair((_req, res) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: false, code, error: "PRIVATE_BACKEND_DETAIL", stack: "private" }));
    });
    const result = await call({ action: "hardDeleteOrder", orderId: "TST-QA-ORDER-1", confirmPermanentDelete: true });
    const body = await result.json();
    assert.equal(result.status, status);
    assert.equal(body.code, code);
    assert.equal(body.stack, undefined);
    assert.doesNotMatch(body.error, /PRIVATE_BACKEND_DETAIL/);
  }
});
