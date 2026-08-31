import { executeDataAction } from "../server/repositories/index.js";
import {
  isReadDataAction,
  POS_ACTION_ROLES,
} from "../server/repositories/contract.js";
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
  clearSessionCookie,
  requireSession,
} from "../server/session.js";

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);

    assertSameOrigin(req);
    assertBodySize(req);
    const session = requireSession(req);
    const body = readBody(req);
    const action = String(body.action || "").trim();
    const roles = POS_ACTION_ROLES[action];
    if (!roles) {
      const error = new Error("Unknown action.");
      error.code = "UNKNOWN_ACTION";
      error.statusCode = 400;
      throw error;
    }
    assertRole(session, roles);

    const ip = getRequestIp(req);
    const isRead = isReadDataAction(action);
    assertRateLimit(
      `pos:${isRead ? "read" : "write"}:${session.sellerId}:${ip}`,
      isRead
        ? { limit: 120, windowMs: 60_000 }
        : { limit: 60, windowMs: 60_000 }
    );

    const payload = buildUpstreamPayload(action, body, session);
    const data = await executeDataAction(action, payload);
    if (action === "getInitialData") assertSessionMatchesInitialData(session, data);
    return sendJson(res, 200, filterResponse(action, data));
  } catch (error) {
    const sessionError = normalizeSessionError(error);
    if (sessionError.code === "SESSION_STALE") clearSessionCookie(req, res);
    return sendError(res, sessionError);
  }
}

export function assertSessionMatchesInitialData(session, data) {
  const seller = (data?.sellers || []).find((item) =>
    String(item?.id || "") === String(session?.sellerId || "") && item?.active !== false
  );
  const matches = seller &&
    String(seller.role || "Seller") === String(session?.role || "Seller") &&
    String(seller.name || "").trim() === String(session?.name || "").trim();
  if (matches) return seller;

  const error = new Error("Session ผู้ขายไม่ตรงกับฐานข้อมูลปัจจุบัน กรุณาเข้าสู่ระบบใหม่");
  error.code = "SESSION_STALE";
  error.statusCode = 401;
  throw error;
}

export function normalizeSessionError(error) {
  if (
    error?.code !== "FORBIDDEN" ||
    String(error?.message || "") !== "Active seller permission is required."
  ) return error;

  const sessionError = new Error("Session ผู้ขายไม่ตรงกับฐานข้อมูลปัจจุบัน กรุณาเข้าสู่ระบบใหม่");
  sessionError.code = "SESSION_STALE";
  sessionError.statusCode = 401;
  return sessionError;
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

  if ((action === "createPorkReceipt" || action === "updatePorkReceipt") && payload.receipt) {
    payload.receipt = {
      ...payload.receipt,
      receiverId: session.sellerId,
      receiverName: session.name,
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
  if (action !== "getInitialData" && action !== "getSellers") return data;
  return {
    ...data,
    sellers: (data.sellers || []).map((seller) => ({
      id: String(seller.id || ""),
      name: String(seller.name || ""),
      role: String(seller.role || "Seller"),
      todayOrders: Number(seller.todayOrders || 0),
      ...(action === "getSellers" ? { active: seller.active !== false } : {}),
    })),
  };
}
