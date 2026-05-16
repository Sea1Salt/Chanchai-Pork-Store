import React from "react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function Input({ className = "", type = "text", ...props }) {
  return (
    <input
      type={type}
      className={cn(
        "flex w-full rounded-md border border-[#DDD] bg-white px-3 py-2 text-sm outline-none transition placeholder:text-[#999] focus-visible:ring-2 focus-visible:ring-[#D71920]",
        className
      )}
      {...props}
    />
  );
}
