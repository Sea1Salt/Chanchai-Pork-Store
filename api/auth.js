import { callAppsScript } from "../server/apps-script-client.js";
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

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      assertRateLimit(`auth-state:${getRequestIp(req)}`, { limit: 60, windowMs: 60_000 });
      const sellers = await loadLoginSellers();
      return sendJson(res, 200, {
        ok: true,
        sellers,
        session: readSession(req),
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

      const authenticated = await authenticateWithAppsScript(sellerId, pin);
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
  if (legacyBackendDetected && process.env.ALLOW_LEGACY_APPS_SCRIPT === "1") {
    const data = await callAppsScript("getInitialData");
    return (data.sellers || []).map(toPublicSeller);
  }

  try {
    const data = await callAppsScript("getLoginSellers");
    return (data.sellers || []).map(toPublicSeller);
  } catch (error) {
    if (!canUseLegacyBackend(error)) throw error;
    legacyBackendDetected = true;
    const data = await callAppsScript("getInitialData");
    return (data.sellers || []).map(toPublicSeller);
  }
}

async function authenticateWithAppsScript(sellerId, pin) {
  if (legacyBackendDetected && process.env.ALLOW_LEGACY_APPS_SCRIPT === "1") {
    return authenticateFromLegacyInitialData(await callAppsScript("getInitialData"), sellerId, pin);
  }

  try {
    const data = await callAppsScript("loginSeller", { sellerId, pin });
    return {
      seller: toPublicSeller(data.seller),
      initialData: sanitizeInitialData(data.initialData),
    };
  } catch (error) {
    if (!canUseLegacyBackend(error)) throw error;
    legacyBackendDetected = true;
    return authenticateFromLegacyInitialData(await callAppsScript("getInitialData"), sellerId, pin);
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

function canUseLegacyBackend(error) {
  return process.env.ALLOW_LEGACY_APPS_SCRIPT === "1" && error?.code === "UNKNOWN_ACTION";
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
