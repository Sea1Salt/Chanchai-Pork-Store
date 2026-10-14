export function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(data));
}

export function apiError(statusCode, code, message) {
  return Object.assign(new Error(message), { statusCode, code });
}

export function sendError(res, error) {
  return sendJson(res, error?.statusCode || 502, {
    ok: false,
    code: error?.statusCode ? error.code : "UPSTREAM_REQUEST_FAILED",
    error: error?.statusCode ? error.message : "Backend is unavailable.",
  });
}

export function isDeployed(env) {
  return env.VERCEL === "1" || env.NODE_ENV === "production";
}

function exactOrigin(value) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
        url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch { return null; }
}

export function assertSameOrigin(req, { env = process.env, localPort = 5173 } = {}) {
  // Request Host and forwarding headers are client-controlled; use server configuration only.
  const allowed = new Set();
  for (const value of String(env.ALLOWED_ORIGINS || "").split(",").filter((item) => item.trim())) {
    const origin = exactOrigin(value.trim());
    if (!origin || (isDeployed(env) && !origin.startsWith("https://"))) {
      throw apiError(503, "SERVER_NOT_CONFIGURED", "Allowed frontend origins are not configured correctly.");
    }
    allowed.add(origin);
  }
  if (env.VERCEL === "1") {
    for (const name of ["VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_BRANCH_URL"]) {
      const origin = env[name] && exactOrigin(`https://${env[name]}`);
      if (origin) allowed.add(origin);
    }
  }
  if (!isDeployed(env)) {
    allowed.add(`http://127.0.0.1:${localPort}`);
    allowed.add(`http://localhost:${localPort}`);
  }
  const origin = req.headers.origin;
  const fetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
  if (origin ? !allowed.has(origin) : (fetchSite === "cross-site" || (req.method !== "GET" && req.headers.cookie))) {
    throw apiError(403, "ORIGIN_NOT_ALLOWED", "Request origin is not allowed.");
  }
}

export function getRequestIp(req, env = process.env) {
  // Vercel overwrites this header. Never trust generic x-forwarded-for from callers.
  const platformIp = env.VERCEL === "1" ? req.headers["x-vercel-forwarded-for"] : "";
  return String(platformIp || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
}
