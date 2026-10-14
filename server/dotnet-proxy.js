import http from "node:http";
import https from "node:https";
import { apiError, assertSameOrigin, getRequestIp, isDeployed, sendError, sendJson } from "./http.js";
import { assertRateLimit } from "./rate-limit.js";
import { isReadDataAction, POS_ACTION_ROLES } from "./repositories/contract.js";

export const REMOTE_DOTNET_API_URL = "https://pork-store-api.nextgensea.com";
export const LOCAL_DOTNET_API_URL = "http://127.0.0.1:5081";
const RESPONSE_LIMIT = 4_000_000;
const METHODS = { "/api/auth": ["GET", "POST", "DELETE"], "/api/pos": ["POST"] };

export function parseDotnetApiUrl(value, localPort = 5173, { deployed = false } = {}) {
  let target;
  try { target = new URL(value); } catch {
    throw apiError(503, "SERVER_NOT_CONFIGURED", "The .NET API origin is not configured.");
  }
  const local = !deployed && target.protocol === "http:" &&
    ["127.0.0.1", "localhost"].includes(target.hostname) && target.port && Number(target.port) !== Number(localPort);
  if ((!local && target.origin !== REMOTE_DOTNET_API_URL) || target.pathname !== "/" ||
      target.search || target.hash || target.username || target.password) {
    throw apiError(503, "SERVER_NOT_CONFIGURED", "The .NET API origin is not an approved target.");
  }
  return target;
}

export function createDotnetHandler(pathname, options = {}) {
  return (req, res) => proxyDotnetApi(req, res, null, pathname, options);
}

export async function proxyDotnetApi(req, res, target, pathname, options = {}) {
  const env = options.env || process.env;
  try {
    const methods = METHODS[pathname];
    if (!methods) throw apiError(404, "NOT_FOUND", "API route not found.");
    if (!methods.includes(req.method)) {
      res.setHeader("Allow", methods.join(", "));
      throw apiError(405, "METHOD_NOT_ALLOWED", "Method not allowed.");
    }
    const deployed = isDeployed(env);
    target = parseDotnetApiUrl(target?.href || target || env.PORK_POS_DOTNET_API_URL ||
      (deployed ? "" : LOCAL_DOTNET_API_URL), options.localPort, { deployed });
    assertSameOrigin(req, { env, localPort: options.localPort });
    const body = await readBody(req, pathname === "/api/auth" ? 10_000 : 200_000);
    if (pathname === "/api/pos") {
      if (!Object.hasOwn(POS_ACTION_ROLES, body.action)) throw apiError(400, "UNKNOWN_ACTION", "Unknown action.");
      sanitizeIdentity(body);
    }
    const login = pathname === "/api/auth" && req.method === "POST";
    const read = pathname === "/api/auth" || isReadDataAction(body.action);
    assertRateLimit(`${pathname}:${req.method}:${read}:${getRequestIp(req, env)}`, {
      limit: login ? 10 : read ? 120 : 60, windowMs: login ? 600_000 : 60_000,
    });
    const result = await forwardRequest(req, target, pathname, body, options.timeoutMs || 30_000);
    if (res.destroyed) return;
    // .NET owns signatures, expiry and cookie flags. Never create a frontend session.
    const cookies = (result.headers["set-cookie"] || []).filter((value) => value.startsWith("pork_pos_session="));
    if (cookies.some((cookie) => /;\s*domain=/i.test(cookie) || !/;\s*httponly(?:;|$)/i.test(cookie) ||
      !/;\s*samesite=strict(?:;|$)/i.test(cookie) || (deployed && !/;\s*secure(?:;|$)/i.test(cookie)))) {
      throw apiError(502, "UPSTREAM_INVALID_RESPONSE", "Backend returned an invalid session cookie.");
    }
    if (cookies.length) res.setHeader("Set-Cookie", cookies);
    if (/^\d{1,6}$/.test(result.headers["retry-after"] || "")) res.setHeader("Retry-After", result.headers["retry-after"]);
    sendJson(res, result.status, result.body);
  } catch (error) {
    if (!res.destroyed && !res.headersSent) sendError(res, error);
  }
}

function sanitizeIdentity(body) {
  delete body.token;
  delete body.actor;
  // .NET reinserts these fields from its verified session before dispatching actions.
  if (["createOrder", "updateOrder"].includes(body.action) && body.order) {
    if (typeof body.order !== "object" || Array.isArray(body.order)) throw apiError(400, "INVALID_JSON", "Order must be a JSON object.");
    delete body.order.seller;
    delete body.order.sellerId;
  }
  if (["createPorkReceipt", "updatePorkReceipt"].includes(body.action) && body.receipt) {
    if (typeof body.receipt !== "object" || Array.isArray(body.receipt)) throw apiError(400, "INVALID_JSON", "Receipt must be a JSON object.");
    delete body.receipt.receiverId;
    delete body.receipt.receiverName;
  }
}

async function readBody(req, limit) {
  if (Number(req.headers["content-length"]) > limit) throw apiError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  if (req.method !== "POST") return {};
  let bytes;
  // Vercel parses JSON before calling handlers; local Node requests are streams.
  if (req.body !== undefined) {
    bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.from(typeof req.body === "string" ? req.body : JSON.stringify(req.body));
  } else {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      const part = Buffer.from(chunk);
      size += part.length;
      if (size > limit) throw apiError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
      chunks.push(part);
    }
    bytes = Buffer.concat(chunks);
  }
  if (bytes.length > limit) throw apiError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  let body;
  try { body = JSON.parse(bytes.toString("utf8")); } catch {
    throw apiError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw apiError(400, "INVALID_JSON", "Request body must be a JSON object.");
  }
  return body;
}

function forwardRequest(req, target, pathname, body, timeoutMs) {
  return new Promise((resolve, reject) => {
    const encoded = req.method === "POST" ? Buffer.from(JSON.stringify(body)) : Buffer.alloc(0);
    // Browser CSRF is checked above; upstream receives a fixed same-origin server request.
    const headers = { accept: "application/json", "content-type": "application/json", origin: target.origin, "content-length": encoded.length };
    const session = String(req.headers.cookie || "").split(";").map((part) => part.trim()).filter((part) => part.startsWith("pork_pos_session="));
    if (session.length === 1) headers.cookie = session[0];
    const request = target.protocol === "https:" ? https.request : http.request;
    const upstream = request(new URL(pathname, target), { method: req.method, headers }, (response) => {
      const parts = [];
      let size = 0;
      response.on("data", (chunk) => {
        size += chunk.length;
        if (size > RESPONSE_LIMIT) upstream.destroy(apiError(502, "UPSTREAM_INVALID_RESPONSE", "Backend returned an invalid response."));
        else parts.push(chunk);
      });
      response.on("error", finishError);
      response.on("end", () => {
        clearTimeout(timer);
        try {
          const status = response.statusCode || 502;
          if (status < 200 || status >= 300 && status < 400 || !String(response.headers["content-type"] || "").includes("application/json")) throw new Error();
          const parsed = JSON.parse(Buffer.concat(parts).toString("utf8"));
          if (!parsed || typeof parsed.ok !== "boolean") throw new Error();
          if (status >= 500) throw apiError(status, "UPSTREAM_REQUEST_FAILED", "Backend is unavailable.");
          if (status >= 400) {
            // Forward a stable code, never a raw upstream error body or stack trace.
            const code = typeof parsed.code === "string" && /^[A-Z_]{1,80}$/.test(parsed.code) ? parsed.code : "REQUEST_FAILED";
            const messages = { 401: "Please sign in again or check your credentials.", 403: "You do not have permission for this request.", 409: "The record changed or conflicts with existing data. Please refresh and try again.", 429: "Too many requests. Please try again later." };
            resolve({ status, headers: response.headers, body: { ok: false, code, error: messages[status] || "The request could not be completed. Check the supplied values." } });
          } else resolve({ status, headers: response.headers, body: parsed });
        } catch (error) {
          reject(error.statusCode ? error : apiError(502, "UPSTREAM_INVALID_RESPONSE", "Backend returned an invalid response."));
        }
      });
    });
    const timer = setTimeout(() => upstream.destroy(apiError(504, "UPSTREAM_TIMEOUT", "Backend is unavailable.")), timeoutMs);
    function finishError(error) { clearTimeout(timer); reject(error); }
    upstream.on("error", finishError);
    upstream.end(encoded);
  });
}
