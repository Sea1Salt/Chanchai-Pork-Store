import React from "react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

const variants = {
  default: "bg-[#D71920] text-white hover:bg-[#B9151B]",
  outline: "border border-[#DDD] bg-white text-[#222] hover:bg-[#F7F7F7]",
  ghost: "bg-transparent text-[#222] hover:bg-[#F7F7F7]",
};

export function Button({
  className = "",
  variant = "default",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-bold transition disabled:pointer-events-none disabled:opacity-50",
        variants[variant] || variants.default,
        className
      )}
      {...props}
    />
  );
}
