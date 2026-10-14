import React from "react";
import { UserRound, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function AppShell({
  header,
  mobileNavOpen,
  navItems,
  onNavigate,
  onCloseMobileNav,
  children,
}) {
  return (
    <main className="relative min-h-screen bg-[#FBFAF8] text-[#2A1718]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="login-hero-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-32 top-[38%] h-80 w-80 rounded-full border-[52px] border-[#7A2027]/[0.035]" />
      </div>

      {header}

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 md:hidden">
          <div className="ml-auto h-full w-[82%] max-w-sm rounded-l-3xl bg-white p-5 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-lg font-bold">เมนู</p>
              <button onClick={onCloseMobileNav} className="rounded-full bg-gray-100 p-2">
                <X size={20} />
              </button>
            </div>
            <div className="grid gap-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className="flex items-center gap-3 rounded-2xl bg-[#F7F7F7] p-4 text-left font-bold"
                  >
                    <Icon size={20} />
                    {item.label}
                  </button>
                );
              })}
              <button
                onClick={() => onNavigate("login")}
                className="flex items-center gap-3 rounded-2xl bg-[#F8ECEB] p-4 text-left font-bold text-[#96342F]"
              >
                <UserRound size={20} />
                เปลี่ยนผู้ขาย
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-3 py-3 sm:px-4 sm:py-4 md:px-5 md:py-5 lg:px-8 lg:py-8">
        {children}
      </div>
    </main>
  );
}

export function PageTitle({ title, subtitle, compact = false, dense = false }) {
  return (
    <div className={compact ? "" : "mb-4 lg:mb-6"}>
      <p className={`${dense ? "mb-0.5 text-[9px] lg:mb-1 lg:text-[10px]" : "mb-1 text-[10px] lg:mb-2 lg:text-xs"} font-black uppercase tracking-[0.18em] text-[#96342F] lg:tracking-[0.25em]`}>
        ร้านหมูชาญชัย
      </p>
      <h2 className={`${dense ? "text-xl sm:text-2xl lg:text-3xl" : "text-2xl sm:text-3xl lg:text-4xl"} font-black uppercase leading-tight`}>{title}</h2>
      <p className={`${dense ? "text-xs lg:text-sm" : "text-xs lg:text-base"} mt-0.5 text-[#777] lg:mt-1`}>{subtitle}</p>
    </div>
  );
}

export function CardBlock({ title, action, children, compact = false, className = "" }) {
  return (
    <Card className={`dashboard-card ${compact ? "rounded-xl lg:rounded-2xl" : "rounded-2xl lg:rounded-3xl"} border bg-white shadow-sm ${className}`}>
      <CardContent className={compact ? "p-3 lg:p-4" : "p-3.5 sm:p-4 lg:p-6"}>
        <div className={`${compact ? "mb-2 gap-2 lg:mb-3" : "mb-3 gap-2 lg:mb-4 lg:gap-3"} flex flex-col md:flex-row md:items-center md:justify-between`}>
          <h3 className={`${compact ? "text-base lg:text-lg" : "text-lg sm:text-xl lg:text-2xl"} font-black uppercase`}>{title}</h3>
          {action}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

export function SegmentedControl({ value, onChange, options, compact = false }) {
  return (
    <div
      className={`grid w-full bg-[#F3F3F3] sm:w-auto lg:rounded-3xl ${compact ? "rounded-xl p-0.5 sm:rounded-2xl sm:p-1" : "rounded-2xl p-1"}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map(([id, label]) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`flex items-center justify-center text-center font-black transition lg:min-h-11 lg:min-w-[88px] lg:rounded-2xl lg:px-5 lg:text-sm ${compact ? "min-h-8 min-w-[60px] rounded-lg px-2 text-[10px] sm:min-h-9 sm:min-w-[72px] sm:rounded-xl sm:px-3 sm:text-xs" : "min-h-9 min-w-[72px] rounded-xl px-3 text-xs"} ${
            value === id ? "bg-[#96342F] text-white shadow-sm" : "text-[#777] hover:text-[#96342F]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function InfoBox({ label, value, compact = false }) {
  return (
    <div className={`${compact ? "min-w-0 rounded-lg p-2 lg:rounded-xl lg:p-3" : "rounded-xl p-3 lg:rounded-2xl lg:p-4"} bg-[#F7F7F7]`}>
      <p className={`${compact ? "text-[9px] lg:text-xs" : "text-xs lg:text-sm"} text-[#777]`}>{label}</p>
      <b className={compact ? "break-words text-[10px] sm:text-xs lg:text-sm" : "text-sm lg:text-base"}>{value}</b>
    </div>
  );
}

export function StatusButton({ active, color, onClick, children, compact = false }) {
  const activeClass = {
    green: "border-[#22C55E] bg-[#ECFDF5] text-[#16A34A]",
    red: "border-[#B94A43] bg-[#F8ECEB] text-[#B94A43]",
    blue: "border-[#3B82F6] bg-[#EFF6FF] text-[#3B82F6]",
    orange: "border-[#F59E0B] bg-[#FFFBEB] text-[#F59E0B]",
  };

  return (
    <button
      onClick={onClick}
      className={`${compact ? "min-h-8 rounded-lg p-2 text-xs lg:min-h-10 lg:rounded-xl lg:p-3 lg:text-sm" : "rounded-xl p-3 text-sm lg:rounded-2xl lg:p-4 lg:text-base"} border text-left font-black ${
        active ? activeClass[color] : "border-[#ECECEC] bg-white text-[#222]"
      }`}
    >
      {children}
    </button>
  );
}

export function DashCard({ label, value, icon: Icon, color, valueClassName = "" }) {
  return (
    <Card className="min-w-0 rounded-xl border bg-white shadow-sm sm:rounded-2xl lg:rounded-3xl" style={{ containerType: "inline-size" }}>
      <CardContent className="min-w-0 p-2 sm:p-3.5 lg:p-5">
        <div
          className="mb-1 flex h-7 w-7 items-center justify-center rounded-md text-white sm:mb-2 sm:h-9 sm:w-9 sm:rounded-lg lg:mb-4 lg:h-12 lg:w-12 lg:rounded-xl"
          style={{ backgroundColor: color }}
        >
          <Icon size={14} className="sm:h-[18px] sm:w-[18px] lg:h-6 lg:w-6" />
        </div>
        <p className="text-[9px] leading-tight text-[#777] sm:text-xs lg:text-sm">{label}</p>
        <p className={`mt-0.5 min-w-0 max-w-full font-black leading-tight tabular-nums [overflow-wrap:anywhere] sm:mt-1 lg:mt-2 ${valueClassName}`} style={{ color, fontSize: "clamp(0.875rem, 10cqw, 1.875rem)" }} title={String(value)}>{value}</p>
      </CardContent>
    </Card>
  );
}
