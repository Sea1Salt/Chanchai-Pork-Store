import test from "node:test";
import assert from "node:assert/strict";
import {
  assertSessionMatchesInitialData,
  normalizeSessionError,
} from "../api/pos.js";

const session = { sellerId: "S001", name: "RYU", role: "Admin" };

test("active seller in the current database keeps the session", () => {
  const seller = assertSessionMatchesInitialData(session, {
    sellers: [{ id: "S001", name: "RYU", role: "Admin", active: true }],
  });
  assert.equal(seller.id, "S001");
});

test("missing, inactive, renamed, or role-changed sellers expire the session", () => {
  const cases = [
    { sellers: [] },
    { sellers: [{ id: "S001", name: "RYU", role: "Admin", active: false }] },
    { sellers: [{ id: "S001", name: "คนใหม่", role: "Admin", active: true }] },
    { sellers: [{ id: "S001", name: "RYU", role: "Seller", active: true }] },
  ];
  cases.forEach((data) => assert.throws(
    () => assertSessionMatchesInitialData(session, data),
    (error) => error.code === "SESSION_STALE" && error.statusCode === 401
  ));
});

test("Apps Script active-seller rejection becomes a stale session error", () => {
  const normalized = normalizeSessionError({
    code: "FORBIDDEN",
    message: "Active seller permission is required.",
    statusCode: 403,
  });
  assert.equal(normalized.code, "SESSION_STALE");
  assert.equal(normalized.statusCode, 401);

  const ordinaryForbidden = { code: "FORBIDDEN", message: "Admin permission is required." };
  assert.equal(normalizeSessionError(ordinaryForbidden), ordinaryForbidden);
});
