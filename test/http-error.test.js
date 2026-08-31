import test from "node:test";
import assert from "node:assert/strict";
import { sendError } from "../server/http.js";
import { mapUpstreamStatus } from "../server/apps-script-client.js";

function responseDouble() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return body; },
  };
}

test("schema migration errors give a safe actionable message", () => {
  const response = responseDouble();
  sendError(response, { code: "SCHEMA_MIGRATION_REQUIRED", statusCode: 503, message: "internal sheet details" });
  assert.equal(response.statusCode, 503);
  assert.equal(response.body.code, "SCHEMA_MIGRATION_REQUIRED");
  assert.equal(response.body.error, "โครงสร้าง Google Sheets ยังไม่พร้อม กรุณารัน migration ที่ตรงกับฟีเจอร์ใน Google Apps Script");
  assert.equal(response.body.error.includes("internal sheet details"), false);
});

test("merged-bill source conflicts preserve their actionable upstream status", () => {
  assert.equal(mapUpstreamStatus("CUSTOMER_NOT_FOUND"), 404);
  assert.equal(mapUpstreamStatus("ORDER_NOT_FOUND"), 404);
  assert.equal(mapUpstreamStatus("MERGE_SOURCE_CHANGED"), 409);
  assert.equal(mapUpstreamStatus("ORDER_LOCKED_BY_MERGE"), 409);
  assert.equal(mapUpstreamStatus("MERGED_BILL_PAID_LOCKED"), 409);
  assert.equal(mapUpstreamStatus("MERGED_BILL_PAYMENT_CONTROLLED"), 409);
  assert.equal(mapUpstreamStatus("MERGED_BILL_STATUS_UNCHANGED"), 409);
});

test("payment conflicts and validation preserve safe HTTP semantics", () => {
  assert.equal(mapUpstreamStatus("PAYMENT_REQUEST_CONFLICT"), 409);
  assert.equal(mapUpstreamStatus("PAYMENT_DATA_CONFLICT"), 409);
  assert.equal(mapUpstreamStatus("PAYMENT_CONTROLLED_BY_MERGED_BILL"), 409);
  assert.equal(mapUpstreamStatus("ORDER_TOTAL_BELOW_APPLIED_PAYMENT"), 409);
  assert.equal(mapUpstreamStatus("ORDER_HAS_PAYMENTS"), 409);
  assert.equal(mapUpstreamStatus("PAYMENT_VERSION_REQUIRED"), 400);
});
