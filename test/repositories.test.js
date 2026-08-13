import test from "node:test";
import assert from "node:assert/strict";
import {
  dataBackendSupportsLegacyAuth,
  getDataRepository,
  normalizeDataBackend,
} from "../server/repositories/index.js";
import {
  assertDataAction,
  POS_ACTION_ROLES,
} from "../server/repositories/contract.js";

test("data backend defaults to the existing Google provider", () => {
  assert.equal(normalizeDataBackend(undefined), "google");
  assert.equal(getDataRepository(undefined).name, "google");
  assert.equal(dataBackendSupportsLegacyAuth(), true);
});

test("data backend names are normalized", () => {
  assert.equal(normalizeDataBackend(" SUPABASE "), "supabase");
  assert.equal(getDataRepository("SUPABASE").name, "supabase");
});

test("an unknown data backend fails closed", () => {
  assert.throws(
    () => getDataRepository("unknown"),
    (error) => error.code === "SERVER_NOT_CONFIGURED" && error.statusCode === 503
  );
});

test("Supabase provider cannot be enabled before the migration is implemented", () => {
  assert.throws(
    () => getDataRepository("supabase").execute("getInitialData"),
    (error) => error.code === "SERVER_NOT_CONFIGURED" && error.statusCode === 503
  );
});

test("repository contract exposes every protected POS action", () => {
  assert.equal(POS_ACTION_ROLES.createOrder.includes("Seller"), true);
  assert.equal(POS_ACTION_ROLES.createSeller.includes("Seller"), false);
  assert.equal(assertDataAction("getLoginSellers"), "getLoginSellers");
  assert.throws(
    () => assertDataAction("maintenanceAction"),
    (error) => error.code === "UNKNOWN_ACTION" && error.statusCode === 400
  );
});
