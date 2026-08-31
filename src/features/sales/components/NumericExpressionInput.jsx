import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  commitNumericExpression,
  limitExpressionFractionDigits,
} from "@/domain/pos";

export default function NumericExpressionInput({
  label,
  value,
  derived = false,
  maximumFractionDigits = 6,
  limitFractionDigitsWhileTyping = false,
  placeholder = "0",
  footer = "",
  onChange,
  normalizeCommittedValue,
  labelClassName = "",
  inputClassName = "",
  footerClassName = "",
  id,
  disabled = false,
}) {
  const [error, setError] = useState("");

  useEffect(() => {
    if (derived) setError("");
  }, [derived]);

  const commit = (rawValue) => {
    if (derived || disabled) return;
    const result = commitNumericExpression(rawValue, maximumFractionDigits);
    if (!result.ok) {
      setError("ใช้เฉพาะตัวเลข + และ -");
      return;
    }
    setError("");
    const normalizedValue = typeof normalizeCommittedValue === "function"
      ? normalizeCommittedValue(result.value, result.number)
      : result.value;
    const nextValue = normalizedValue == null ? result.value : String(normalizedValue);
    if (nextValue !== String(rawValue ?? "")) onChange(nextValue);
  };

  return (
    <label className={`min-w-0 ${labelClassName}`} htmlFor={id}>
      {label}
      <Input
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          setError("");
          const nextValue = limitFractionDigitsWhileTyping
            ? limitExpressionFractionDigits(event.target.value, maximumFractionDigits)
            : event.target.value;
          onChange(nextValue);
        }}
        onFocus={(event) => {
          if (derived) event.currentTarget.select();
        }}
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        aria-invalid={Boolean(error)}
        inputMode="text"
        placeholder={placeholder}
        className={`${inputClassName} ${derived || disabled ? "bg-[#F3F3F3] text-[#777]" : "bg-white"}`}
      />
      <span className={`${footerClassName} ${error ? "text-[#B94A43]" : derived ? "text-[#96342F]" : "text-[#888]"}`}>
        {error || footer || "\u00A0"}
      </span>
    </label>
  );
}
