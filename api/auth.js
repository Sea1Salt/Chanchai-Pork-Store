import {
  dataBackendSupportsLegacyAuth,
  executeDataAction,
} from "../server/repositories/index.js";
import {
  assertBodySize,
  assertSameOrigin,
  getRequestIp,
  methodNotAllowed,
  readBody,
  sendError,
  sendJson,
} from "../server/http.js";
import { assertRateLimit } from "../server/rate-limit.js";
import {
  clearSessionCookie,
  readSession,
  setSessionCookie,
} from "../server/session.js";

let legacyBackendDetected = false;
let loginSellerCache = {
  sellers: [],
  expiresAt: 0,
  staleUntil: 0,
};

const LOGIN_SELLER_CACHE_TTL_MS = 5 * 60_000;
const LOGIN_SELLER_STALE_TTL_MS = 30 * 60_000;
const AUTH_UPSTREAM_RETRY_DELAY_MS = 350;
const AUTH_UPSTREAM_RETRY_MAX_FIRST_ATTEMPT_MS = 15_000;
const TRANSIENT_UPSTREAM_CODES = new Set([
  "UPSTREAM_INVALID_RESPONSE",
  "UPSTREAM_REQUEST_FAILED",
  "INTERNAL_ERROR",
]);

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      assertRateLimit(`auth-state:${getRequestIp(req)}`, { limit: 60, windowMs: 60_000 });
      const session = readSession(req);

      if (session) {
        return sendJson(res, 200, {
          ok: true,
          sellers: [{
            id: session.sellerId,
            name: session.name,
            role: session.role,
            todayOrders: 0,
          }],
          session,
          initialData: null,
        });
      }

      const sellers = await loadLoginSellers();
      return sendJson(res, 200, {
        ok: true,
        sellers,
        session: null,
        initialData: null,
      });
    }

    if (req.method === "POST") {
      assertSameOrigin(req);
      assertBodySize(req, 10_000);
      const ip = getRequestIp(req);
      assertRateLimit(`auth-login:${ip}`, { limit: 10, windowMs: 10 * 60_000 });
      const body = readBody(req);
      const sellerId = String(body.sellerId || "").trim();
      const pin = String(body.pin || "");

      if (!/^[A-Za-z0-9_-]{1,80}$/.test(sellerId) || !/^\d{4,12}$/.test(pin)) {
        const error = new Error("Seller or PIN is incorrect.");
        error.code = "INVALID_CREDENTIALS";
        error.statusCode = 401;
        throw error;
      }

      const authenticated = await authenticateWithRepository(sellerId, pin);
      setSessionCookie(req, res, authenticated.seller);
      return sendJson(res, 200, {
        ok: true,
        seller: authenticated.seller,
        initialData: authenticated.initialData,
      });
    }

    if (req.method === "DELETE") {
      assertSameOrigin(req);
      clearSessionCookie(req, res);
      return sendJson(res, 200, { ok: true });
    }

    return methodNotAllowed(res, ["GET", "POST", "DELETE"]);
  } catch (error) {
    return sendError(res, error);
  }
}

async function loadLoginSellers() {
  const now = Date.now();
  if (loginSellerCache.sellers.length > 0 && loginSellerCache.expiresAt > now) {
    return loginSellerCache.sellers;
  }

  try {
    const sellers = await fetchLoginSellers();
    loginSellerCache = {
      sellers,
      expiresAt: now + LOGIN_SELLER_CACHE_TTL_MS,
      staleUntil: now + LOGIN_SELLER_STALE_TTL_MS,
    };
    return sellers;
  } catch (error) {
    if (loginSellerCache.sellers.length > 0 && loginSellerCache.staleUntil > now) {
      console.warn(JSON.stringify({
        event: "login_seller_cache_fallback",
        result: "stale",
        code: String(error?.code || "UPSTREAM_ERROR"),
      }));
      return loginSellerCache.sellers;
    }
    throw error;
  }
}

async function fetchLoginSellers() {
  if (legacyBackendDetected && canUseLegacyBackendFallback()) {
    const data = await callAuthActionWithRetry("getInitialData");
    return (data.sellers || []).map(toPublicSeller);
  }

  try {
    const data = await callAuthActionWithRetry("getLoginSellers");
    return (data.sellers || []).map(toPublicSeller);
  } catch (error) {
    if (!canUseLegacyBackend(error)) throw error;
    legacyBackendDetected = true;
    const data = await callAuthActionWithRetry("getInitialData");
    return (data.sellers || []).map(toPublicSeller);
  }
}

export async function callAuthActionWithRetry(action, payload = {}, dependencies = {}) {
  const execute = dependencies.execute || executeDataAction;
  const wait = dependencies.wait || delay;
  const now = dependencies.now || Date.now;
  const onRetry = dependencies.onRetry || logAuthRetry;
  const startedAt = now();

  try {
    return await execute(action, payload);
  } catch (error) {
    const elapsedMs = now() - startedAt;
    if (!isFastTransientUpstreamError(error, elapsedMs)) throw error;

    onRetry({
      action,
      code: String(error?.code || "UPSTREAM_ERROR"),
      firstAttemptMs: elapsedMs,
    });
    await wait(AUTH_UPSTREAM_RETRY_DELAY_MS);
    return execute(action, payload);
  }
}

function isFastTransientUpstreamError(error, elapsedMs) {
  if (elapsedMs > AUTH_UPSTREAM_RETRY_MAX_FIRST_ATTEMPT_MS) return false;
  if (TRANSIENT_UPSTREAM_CODES.has(String(error?.code || ""))) return true;
  return error?.name === "TypeError";
}

function logAuthRetry(entry) {
  console.warn(JSON.stringify({
    event: "auth_upstream_retry",
    action: String(entry.action || "unknown"),
    code: String(entry.code || "UPSTREAM_ERROR"),
    firstAttemptMs: Number(entry.firstAttemptMs || 0),
  }));
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function authenticateWithRepository(sellerId, pin) {
  if (legacyBackendDetected && canUseLegacyBackendFallback()) {
    return authenticateFromLegacyInitialData(
      await callAuthActionWithRetry("getInitialData"),
      sellerId,
      pin
    );
  }

  try {
    const data = await callAuthActionWithRetry("loginSeller", { sellerId, pin });
    return {
      seller: toPublicSeller(data.seller),
      initialData: sanitizeInitialData(data.initialData),
    };
  } catch (error) {
    if (!canUseLegacyBackend(error)) throw error;
    legacyBackendDetected = true;
    return authenticateFromLegacyInitialData(
      await callAuthActionWithRetry("getInitialData"),
      sellerId,
      pin
    );
  }
}

function authenticateFromLegacyInitialData(data, sellerId, pin) {
  const seller = (data.sellers || []).find((item) =>
    String(item.id || "") === sellerId && String(item.pin || "") === pin
  );
  if (!seller) {
    const credentialsError = new Error("Seller or PIN is incorrect.");
    credentialsError.code = "INVALID_CREDENTIALS";
    credentialsError.statusCode = 401;
    throw credentialsError;
  }
  return {
    seller: toPublicSeller(seller),
    initialData: sanitizeInitialData(data),
  };
}

function canUseLegacyBackendFallback() {
  return dataBackendSupportsLegacyAuth() && process.env.ALLOW_LEGACY_APPS_SCRIPT === "1";
}

function canUseLegacyBackend(error) {
  return canUseLegacyBackendFallback() && error?.code === "UNKNOWN_ACTION";
}

function toPublicSeller(seller = {}) {
  return {
    id: String(seller.id || ""),
    name: String(seller.name || ""),
    role: String(seller.role || "Seller"),
    todayOrders: Number(seller.todayOrders || 0),
  };
}

function sanitizeInitialData(data) {
  if (!data || typeof data !== "object") return null;
  return {
    ok: true,
    sellers: (data.sellers || []).map(toPublicSeller),
    customers: Array.isArray(data.customers) ? data.customers : [],
    products: Array.isArray(data.products) ? data.products : [],
    orders: Array.isArray(data.orders) ? data.orders : [],
  };
}
