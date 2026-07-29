const REQUEST_TIMEOUT_MS = 25_000;

export function assertAppsScriptConfigured() {
  if (!process.env.GOOGLE_SCRIPT_URL || !process.env.GOOGLE_SCRIPT_TOKEN) {
    const error = new Error("Google Sheets backend is not configured.");
    error.code = "SERVER_NOT_CONFIGURED";
    error.statusCode = 503;
    throw error;
  }
}

export async function callAppsScript(action, payload = {}) {
  assertAppsScriptConfigured();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(process.env.GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify({
        action,
        token: process.env.GOOGLE_SCRIPT_TOKEN,
        ...payload,
      }),
      signal: controller.signal,
      redirect: "follow",
    });

    let data;
    try {
      data = await response.json();
    } catch {
      const error = new Error("Google Sheets returned an invalid response.");
      error.code = "UPSTREAM_INVALID_RESPONSE";
      error.statusCode = 502;
      throw error;
    }

    if (!response.ok || data?.ok === false) {
      const error = new Error(data?.error || "Google Sheets request failed.");
      error.code = data?.code || "UPSTREAM_REQUEST_FAILED";
      error.statusCode = mapUpstreamStatus(error.code);
      throw error;
    }

    return data;
  } catch (error) {
    if (error?.name === "AbortError") {
      const timeoutError = new Error("Google Sheets request timed out.");
      timeoutError.code = "UPSTREAM_TIMEOUT";
      timeoutError.statusCode = 504;
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function mapUpstreamStatus(code) {
  if (code === "UNAUTHORIZED") return 502;
  if (code === "SERVER_NOT_CONFIGURED") return 503;
  if (code === "INVALID_CREDENTIALS") return 401;
  if (code === "ORDER_CONFLICT") return 409;
  if (code === "ORDER_NOT_FOUND" || code === "PRODUCT_NOT_FOUND") return 404;
  if (String(code || "").startsWith("INVALID_") || code === "REQUIRED_FIELD" || code === "TEXT_TOO_LONG") {
    return 400;
  }
  return 502;
}
