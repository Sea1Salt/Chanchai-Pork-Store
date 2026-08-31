import { randomUUID } from "node:crypto";

const REQUEST_TIMEOUT_MS = 50_000;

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

  const requestId = randomUUID();
  const startedAt = Date.now();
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

    const responseText = await response.text();
    const upstreamMetadata = {
      upstreamStatus: Number(response.status || 0),
      upstreamContentType: String(response.headers?.get?.("content-type") || "").slice(0, 120),
      upstreamBodyLength: Buffer.byteLength(responseText, "utf8"),
    };

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      const error = new Error("Google Sheets returned an invalid response.");
      error.code = "UPSTREAM_INVALID_RESPONSE";
      error.statusCode = 502;
      Object.assign(error, upstreamMetadata);
      throw error;
    }

    if (!response.ok || data?.ok === false) {
      const error = new Error(data?.error || "Google Sheets request failed.");
      error.code = data?.code || "UPSTREAM_REQUEST_FAILED";
      error.statusCode = mapUpstreamStatus(error.code);
      Object.assign(error, upstreamMetadata);
      throw error;
    }

    logRequest({
      action,
      requestId,
      result: "ok",
      durationMs: Date.now() - startedAt,
      upstreamDurationMs: data?.durationMs,
      ...upstreamMetadata,
    });
    return data;
  } catch (error) {
    if (error?.name === "AbortError") {
      const timeoutError = new Error("Google Sheets request timed out.");
      timeoutError.code = "UPSTREAM_TIMEOUT";
      timeoutError.statusCode = 504;
      logRequest({
        action,
        requestId,
        result: "timeout",
        code: timeoutError.code,
        durationMs: Date.now() - startedAt,
      });
      throw timeoutError;
    }
    logRequest({
      action,
      requestId,
      result: "error",
      code: String(error?.code || "UPSTREAM_ERROR"),
      durationMs: Date.now() - startedAt,
      upstreamStatus: error?.upstreamStatus,
      upstreamContentType: error?.upstreamContentType,
      upstreamBodyLength: error?.upstreamBodyLength,
    });
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function logRequest(entry) {
  const normalized = {
    event: "apps_script_request",
    action: String(entry.action || "unknown"),
    requestId: entry.requestId,
    result: entry.result,
    code: entry.code,
    durationMs: Number(entry.durationMs || 0),
    upstreamDurationMs: Number.isFinite(Number(entry.upstreamDurationMs))
      ? Number(entry.upstreamDurationMs)
      : undefined,
    upstreamStatus: Number.isFinite(Number(entry.upstreamStatus))
      ? Number(entry.upstreamStatus)
      : undefined,
    upstreamContentType: entry.upstreamContentType
      ? String(entry.upstreamContentType).slice(0, 120)
      : undefined,
    upstreamBodyLength: Number.isFinite(Number(entry.upstreamBodyLength))
      ? Number(entry.upstreamBodyLength)
      : undefined,
  };
  const write = entry.result === "ok" ? console.info : console.warn;
  write(JSON.stringify(normalized));
}

export function mapUpstreamStatus(code) {
  if (code === "UNAUTHORIZED") return 502;
  if (code === "SERVER_NOT_CONFIGURED") return 503;
  if (code === "SCHEMA_MIGRATION_REQUIRED") return 503;
  if (code === "INVALID_CREDENTIALS") return 401;
  if (code === "SESSION_STALE") return 401;
  if (code === "FORBIDDEN") return 403;
  if (
    code === "ORDER_CONFLICT" ||
    code === "CREATE_REQUEST_CONFLICT" ||
    code === "PAYMENT_REQUEST_CONFLICT" ||
    code === "PAYMENT_DATA_CONFLICT" ||
    code === "PAYMENT_CONTROLLED_BY_MERGED_BILL" ||
    code === "ORDER_TOTAL_BELOW_APPLIED_PAYMENT" ||
    code === "ORDER_HAS_PAYMENTS" ||
    code === "PAYMENT_STATUS_DERIVED" ||
    code === "MERGE_CUSTOMER_MISMATCH" ||
    code === "MERGE_ORDER_NOT_UNPAID" ||
    code === "ORDER_LOCKED_BY_MERGE" ||
    code === "MERGE_SOURCE_CHANGED" ||
    code === "MERGED_BILL_INACTIVE" ||
    code === "MERGED_BILL_PAID" ||
    code === "MERGED_BILL_PAID_LOCKED" ||
    code === "MERGED_BILL_PAYMENT_CONTROLLED" ||
    code === "MERGED_BILL_SOURCE_STATUS_CONTROLLED" ||
    code === "MERGED_BILL_STATUS_UNCHANGED" ||
    code === "MERGED_BILL_DATA_CONFLICT" ||
    code === "MERGE_SOURCE_NOT_FOUND"
  ) return 409;
  if (code === "ORDER_VERSION_REQUIRED" || code === "PAYMENT_VERSION_REQUIRED") return 400;
  if (code === "SELLER_NAME_EXISTS") return 409;
  if (code === "PRODUCT_NAME_EXISTS") return 409;
  if (
    code === "ORDER_NOT_FOUND" ||
    code === "CUSTOMER_NOT_FOUND" ||
    code === "PRODUCT_NOT_FOUND" ||
    code === "SELLER_NOT_FOUND" ||
    code === "MERGED_BILL_NOT_FOUND"
  ) return 404;
  if (code === "CANNOT_MODIFY_SELF" || code === "LAST_ADMIN_REQUIRED") return 400;
  if (String(code || "").startsWith("INVALID_") || code === "REQUIRED_FIELD" || code === "TEXT_TOO_LONG") {
    return 400;
  }
  return 502;
}
