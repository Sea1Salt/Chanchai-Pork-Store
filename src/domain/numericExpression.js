const COMPLETE_EXPRESSION = /^[+-]?\s*(?:\d+(?:\.\d*)?|\.\d+)(?:\s*[+-]\s*(?:\d+(?:\.\d*)?|\.\d+))*$/;
const NUMBER_TOKEN = /([+-]?)(\d+(?:\.\d*)?|\.\d+)/gy;

function roundTo(value, maximumFractionDigits) {
  const factor = 10 ** maximumFractionDigits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function isPotentiallyIncompleteExpression(value) {
  if (/^[+-]?$/.test(value) || /^[+-]?\.$/.test(value)) return true;
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[+-](?:\d+(?:\.\d*)?|\.\d+))*[+-.]$/.test(value);
}

/**
 * Evaluates a decimal expression containing only + and - operators.
 * This intentionally uses a small parser instead of eval/Function.
 */
export function evaluateNumericExpression(input) {
  const raw = String(input ?? "");
  const trimmed = raw.trim();
  const expression = trimmed.replace(/\s+/g, "");
  if (!trimmed) return { status: "empty", value: 0 };
  if (!COMPLETE_EXPRESSION.test(trimmed)) {
    return {
      status: isPotentiallyIncompleteExpression(expression) ? "incomplete" : "invalid",
      value: 0,
    };
  }

  let total = 0;
  let cursor = 0;
  NUMBER_TOKEN.lastIndex = 0;
  for (let match = NUMBER_TOKEN.exec(expression); match; match = NUMBER_TOKEN.exec(expression)) {
    if (match.index !== cursor) return { status: "invalid", value: 0 };
    const operand = Number(match[2]);
    if (!Number.isFinite(operand)) return { status: "invalid", value: 0 };
    total += match[1] === "-" ? -operand : operand;
    if (!Number.isFinite(total)) return { status: "invalid", value: 0 };
    cursor = NUMBER_TOKEN.lastIndex;
  }

  if (cursor !== expression.length || total < 0) return { status: "invalid", value: 0 };
  return { status: "valid", value: roundTo(total, 6) };
}

export function parseNumericExpression(input) {
  const result = evaluateNumericExpression(input);
  return result.status === "valid" ? result.value : 0;
}

export function commitNumericExpression(input, maximumFractionDigits = 6) {
  const result = evaluateNumericExpression(input);
  if (result.status === "empty") return { ok: true, value: "", number: 0 };
  if (result.status !== "valid") {
    return { ok: false, value: String(input ?? ""), number: 0 };
  }

  const number = roundTo(result.value, maximumFractionDigits);
  if (!Number.isFinite(number) || number < 0) {
    return { ok: false, value: String(input ?? ""), number: 0 };
  }
  return { ok: true, value: String(number), number };
}

export function limitExpressionFractionDigits(input, maximumFractionDigits) {
  const limit = Math.max(0, Number(maximumFractionDigits) || 0);
  return String(input ?? "").replace(/(\d*\.)(\d+)/g, (_, prefix, fraction) => (
    `${prefix}${fraction.slice(0, limit)}`
  ));
}

export function hasArithmeticOperator(input) {
  const value = String(input ?? "").trim();
  return value.slice(1).includes("+") || value.slice(1).includes("-");
}
