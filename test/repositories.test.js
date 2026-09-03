import test from "node:test";
import assert from "node:assert/strict";
import {
  dataBackendSupportsLegacyAuth,
  getDataRepository,
} from "../server/repositories/index.js";
import {
  assertDataAction,
  isReadDataAction,
  POS_ACTION_ROLES,
} from "../server/repositories/contract.js";

test("data backend defaults to the existing Google provider", () => {
  assert.equal(getDataRepository().name, "google");
  assert.equal(dataBackendSupportsLegacyAuth(), true);
});

test("repository contract exposes every protected POS action", () => {
  assert.equal(POS_ACTION_ROLES.createOrder.includes("Seller"), true);
  assert.equal(POS_ACTION_ROLES.createSeller.includes("Seller"), false);
  assert.deepEqual(POS_ACTION_ROLES.updateProductPrices, ["Manager", "Admin"]);
  assert.deepEqual(POS_ACTION_ROLES.deleteProduct, ["Manager", "Admin"]);
  assert.deepEqual(POS_ACTION_ROLES.getPorkReceivingDashboard, ["Manager", "Admin"]);
  assert.deepEqual(POS_ACTION_ROLES.getPorkReceivingWeightBreakdown, ["Manager", "Admin"]);
  assert.equal(isReadDataAction("getPorkReceivingDashboard"), true);
  assert.equal(isReadDataAction("getPorkReceivingWeightBreakdown"), true);
  assert.equal(assertDataAction("getLoginSellers"), "getLoginSellers");
  assert.equal(assertDataAction("getPorkReceivingDashboard"), "getPorkReceivingDashboard");
  assert.equal(assertDataAction("getPorkReceivingWeightBreakdown"), "getPorkReceivingWeightBreakdown");
  assert.equal(assertDataAction("updateProductPrices"), "updateProductPrices");
  assert.equal(assertDataAction("deleteProduct"), "deleteProduct");
  assert.throws(
    () => assertDataAction("maintenanceAction"),
    (error) => error.code === "UNKNOWN_ACTION" && error.statusCode === 400
  );
});
