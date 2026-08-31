import React from "react";

const HEIGHT_CLASSES = {
  default: "max-h-[320px] sm:max-h-[380px] lg:max-h-[440px]",
  compact: "max-h-56 sm:max-h-64",
  short: "max-h-[220px] sm:max-h-[260px] lg:max-h-[300px]",
};

export default function DashboardScrollArea({ children, label, size = "default", className = "" }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={`${HEIGHT_CLASSES[size] || HEIGHT_CLASSES.default} min-h-0 overflow-y-auto overscroll-contain pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F] focus-visible:ring-offset-2 ${className}`}
      style={{ scrollbarGutter: "stable" }}
    >
      {children}
    </div>
  );
}
