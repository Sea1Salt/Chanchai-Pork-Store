export function setApiHeaders(res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
}

export function sendJson(res, statusCode, data) {
  setApiHeaders(res);
  return res.status(statusCode).json(data);
}

export function sendError(res, error) {
  const statusCode = Number(error?.statusCode) || 500;
  const exposeMessage = statusCode >= 400 && statusCode < 500;
  const safeServerMessage = getSafeServerErrorMessage(error?.code);
  return sendJson(res, statusCode, {
    ok: false,
    code: error?.code || "INTERNAL_ERROR",
    error: exposeMessage
      ? String(error?.message || "Request failed.")
      : safeServerMessage,
  });
}

function getSafeServerErrorMessage(code) {
  const messages = {
    SERVER_NOT_CONFIGURED: "ระบบยังตั้งค่าการเชื่อมต่อ Google Sheets ไม่ครบ",
    SCHEMA_MIGRATION_REQUIRED: "โครงสร้าง Google Sheets ยังไม่พร้อม กรุณารัน migration ที่ตรงกับฟีเจอร์ใน Google Apps Script",
    SCHEMA_MISMATCH: "โครงสร้าง Google Sheets ไม่ตรงกับระบบ กรุณาตรวจ header และ migration",
    UNKNOWN_ACTION: "Apps Script ยังไม่รองรับคำสั่งนี้ กรุณาตรวจว่า deploy เวอร์ชันล่าสุดแล้ว",
    UPSTREAM_TIMEOUT: "Google Sheets ตอบช้าเกินกำหนด กรุณาลองใหม่",
    UPSTREAM_INVALID_RESPONSE: "Google Sheets ตอบกลับไม่สมบูรณ์ กรุณาลองใหม่",
    UPSTREAM_REQUEST_FAILED: "ไม่สามารถอ่านข้อมูลจาก Google Sheets ได้ กรุณาลองใหม่",
  };
  return messages[String(code || "")] || "ระบบขัดข้องชั่วคราว กรุณาลองใหม่";
}

export function methodNotAllowed(res, allowedMethods) {
  res.setHeader("Allow", allowedMethods.join(", "));
  return sendJson(res, 405, {
    ok: false,
    code: "METHOD_NOT_ALLOWED",
    error: "Method not allowed.",
  });
}

export function assertSameOrigin(req) {
  const origin = String(req.headers.origin || "");
  if (!origin) return;

  const configuredOrigins = String(process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const forwardedProto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  const requestOrigin = host ? `${forwardedProto}://${host}` : "";
  const allowed = new Set([requestOrigin, ...configuredOrigins].filter(Boolean));

  if (!allowed.has(origin)) {
    const error = new Error("Request origin is not allowed.");
    error.code = "ORIGIN_NOT_ALLOWED";
    error.statusCode = 403;
    throw error;
  }
}

export function getRequestIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "");
  return forwarded.split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
}

export function assertBodySize(req, maximumBytes = 200_000) {
  const contentLength = Number(req.headers["content-length"] || 0);
  if (Number.isFinite(contentLength) && contentLength > maximumBytes) {
    const error = new Error("Request body is too large.");
    error.code = "PAYLOAD_TOO_LARGE";
    error.statusCode = 413;
    throw error;
  }
}

export function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      throw invalidJsonError();
    }
  }
  return {};
}

function invalidJsonError() {
  const error = new Error("Request body must be valid JSON.");
  error.code = "INVALID_JSON";
  error.statusCode = 400;
  return error;
}
