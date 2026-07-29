import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const COOKIE_NAME = "pork_pos_session";
const SESSION_DURATION_SECONDS = 8 * 60 * 60;

export function createSessionToken(seller) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sellerId: String(seller.id || ""),
    name: String(seller.name || ""),
    role: normalizeRole(seller.role),
    iat: now,
    exp: now + SESSION_DURATION_SECONDS,
    nonce: randomBytes(12).toString("base64url"),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encodedPayload}.${sign(encodedPayload)}`;
}

export function readSession(req) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  if (!token) return null;

  const [encodedPayload, signature, extra] = token.split(".");
  if (!encodedPayload || !signature || extra) return null;
  const expectedSignature = sign(encodedPayload);
  if (!safeEqual(signature, expectedSignature)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    if (
      !payload?.sellerId ||
      !payload?.name ||
      !payload?.role ||
      !Number.isFinite(payload?.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return {
      sellerId: String(payload.sellerId),
      name: String(payload.name),
      role: normalizeRole(payload.role),
      expiresAt: new Date(payload.exp * 1000).toISOString(),
    };
  } catch {
    return null;
  }
}

export function setSessionCookie(req, res, seller) {
  const token = createSessionToken(seller);
  res.setHeader("Set-Cookie", serializeCookie(req, token, SESSION_DURATION_SECONDS));
}

export function clearSessionCookie(req, res) {
  res.setHeader("Set-Cookie", serializeCookie(req, "", 0));
}

export function requireSession(req) {
  const session = readSession(req);
  if (!session) {
    const error = new Error("Please sign in again.");
    error.code = "UNAUTHENTICATED";
    error.statusCode = 401;
    throw error;
  }
  return session;
}

export function assertRole(session, allowedRoles) {
  if (!allowedRoles.includes(session.role)) {
    const error = new Error("You do not have permission for this action.");
    error.code = "FORBIDDEN";
    error.statusCode = 403;
    throw error;
  }
}

export function normalizeRole(value) {
  const role = String(value || "").trim().toLowerCase();
  if (role === "admin") return "Admin";
  if (role === "manager") return "Manager";
  return "Seller";
}

function getSessionSecret() {
  const secret = String(process.env.SESSION_SECRET || "");
  if (secret.length < 32) {
    const error = new Error("Session secret is not configured.");
    error.code = "SERVER_NOT_CONFIGURED";
    error.statusCode = 503;
    throw error;
  }
  return secret;
}

function sign(value) {
  return createHmac("sha256", getSessionSecret()).update(value).digest("base64url");
}

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(String(left));
  const rightBuffer = Buffer.from(String(right));
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function parseCookies(header) {
  return String(header || "")
    .split(";")
    .reduce((cookies, part) => {
      const separatorIndex = part.indexOf("=");
      if (separatorIndex < 1) return cookies;
      const key = part.slice(0, separatorIndex).trim();
      const value = part.slice(separatorIndex + 1).trim();
      try {
        cookies[key] = decodeURIComponent(value);
      } catch {
        cookies[key] = value;
      }
      return cookies;
    }, {});
}

function serializeCookie(req, value, maxAge) {
  const forwardedProto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  const secure = process.env.VERCEL === "1" || forwardedProto === "https";
  return [
    `${COOKIE_NAME}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    secure ? "Secure" : "",
    `Max-Age=${Math.max(0, maxAge)}`,
  ].filter(Boolean).join("; ");
}
