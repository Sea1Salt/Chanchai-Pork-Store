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
  assertRole,
  requireSession,
} from "../server/session.js";

const ACTION_ROLES = {
  getInitialData: ["Seller", "Manager", "Admin"],
  createOrder: ["Seller", "Manager", "Admin"],
  updateOrder: ["Seller", "Manager", "Admin"],
  updateOrderStatus: ["Seller", "Manager", "Admin"],
  upsertCustomer: ["Seller", "Manager", "Admin"],
  deleteCustomer: ["Manager", "Admin"],
  upsertSeller: ["Admin"],
  deleteSeller: ["Admin"],
  updateProductPrice: ["Manager", "Admin"],
};

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);

    assertSameOrigin(req);
    assertBodySize(req);
    const session = requireSession(req);
    const body = readBody(req);
    const action = String(body.action || "").trim();
    const roles = ACTION_ROLES[action];
    if (!roles) {
      const error = new Error("Unknown action.");
      error.code = "UNKNOWN_ACTION";
      error.statusCode = 400;
      throw error;
    }
    assertRole(session, roles);

    const ip = getRequestIp(req);
    const isRead = action === "getInitialData";
    assertRateLimit(
      `pos:${isRead ? "read" : "write"}:${session.sellerId}:${ip}`,
      isRead
        ? { limit: 120, windowMs: 60_000 }
        : { limit: 60, windowMs: 60_000 }
    );

    const payload = buildUpstreamPayload(action, body, session);
    const data = await callAppsScript(action, payload);
    return sendJson(res, 200, filterResponse(action, data));
  } catch (error) {
    return sendError(res, error);
  }
}

function buildUpstreamPayload(action, body, session) {
  const payload = { ...body };
  delete payload.action;
  delete payload.token;

  if ((action === "createOrder" || action === "updateOrder") && payload.order) {
    payload.order = {
      ...payload.order,
      seller: session.name,
      sellerId: session.sellerId,
    };
  }

  payload.actor = {
    sellerId: session.sellerId,
    name: session.name,
    role: session.role,
  };
  return payload;
}

function filterResponse(action, data) {
  if (action !== "getInitialData") return data;
  return {
    ...data,
    sellers: (data.sellers || []).map((seller) => ({
      id: String(seller.id || ""),
      name: String(seller.name || ""),
      role: String(seller.role || "Seller"),
      todayOrders: Number(seller.todayOrders || 0),
    })),
  };
}
