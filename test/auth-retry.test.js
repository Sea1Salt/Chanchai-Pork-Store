import test from "node:test";
import assert from "node:assert/strict";
import { callAuthActionWithRetry } from "../api/auth.js";

test("login retries once after a fast invalid upstream response", async () => {
  let calls = 0;
  const waits = [];
  const retries = [];
  const timestamps = [1_000, 1_100];
  const payload = { sellerId: "S001", pin: "1234" };

  const result = await callAuthActionWithRetry("loginSeller", payload, {
    execute: async (action, receivedPayload) => {
      calls += 1;
      assert.equal(action, "loginSeller");
      assert.deepEqual(receivedPayload, payload);
      if (calls === 1) {
        const error = new Error("invalid response");
        error.code = "UPSTREAM_INVALID_RESPONSE";
        throw error;
      }
      return { ok: true, seller: { id: "S001" } };
    },
    wait: async (milliseconds) => waits.push(milliseconds),
    now: () => timestamps.shift() ?? 1_100,
    onRetry: (entry) => retries.push(entry),
  });

  assert.equal(calls, 2);
  assert.deepEqual(waits, [350]);
  assert.deepEqual(retries, [{
    action: "loginSeller",
    code: "UPSTREAM_INVALID_RESPONSE",
    firstAttemptMs: 100,
  }]);
  assert.equal(result.seller.id, "S001");
});

test("invalid credentials are returned without retrying", async () => {
  let calls = 0;
  let waited = false;
  const credentialsError = new Error("Seller or PIN is incorrect.");
  credentialsError.code = "INVALID_CREDENTIALS";

  await assert.rejects(
    callAuthActionWithRetry("loginSeller", { sellerId: "S001", pin: "9999" }, {
      execute: async () => {
        calls += 1;
        throw credentialsError;
      },
      wait: async () => { waited = true; },
      now: () => 1_000,
      onRetry: () => assert.fail("invalid credentials must not be retried"),
    }),
    (error) => error === credentialsError
  );

  assert.equal(calls, 1);
  assert.equal(waited, false);
});

test("slow transient failures are returned without retrying", async () => {
  let calls = 0;
  const timestamps = [1_000, 17_000];
  const transientError = new Error("invalid response");
  transientError.code = "UPSTREAM_INVALID_RESPONSE";

  await assert.rejects(
    callAuthActionWithRetry("loginSeller", {}, {
      execute: async () => {
        calls += 1;
        throw transientError;
      },
      wait: async () => assert.fail("slow failures must not be retried"),
      now: () => timestamps.shift() ?? 17_000,
      onRetry: () => assert.fail("slow failures must not be retried"),
    }),
    (error) => error === transientError
  );

  assert.equal(calls, 1);
});
