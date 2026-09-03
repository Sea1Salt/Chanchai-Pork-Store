import React from "react";
import { PackagePlus, ShoppingBasket } from "lucide-react";

const SECTION_CONFIG = {
  sales: {
    id: "dashboard-sales-section",
    title: "หมูออก · การขาย",
    subtitle: "ยอดขาย ลูกค้า สินค้า การชำระเงิน และงานจัดส่ง",
    label: "หมูออก",
    Icon: ShoppingBasket,
    shellClass: "border-[#EAC8C4] bg-[#FFF7F5]",
    accentClass: "bg-[#A84B43]",
    iconClass: "bg-[#F4DEDB] text-[#A84B43]",
    labelClass: "border-[#E4B9B4] bg-white/80 text-[#96342F]",
  },
  receiving: {
    id: "dashboard-receiving-section",
    title: "หมูเข้า · การรับหมู",
    subtitle: "ต้นทุนรับเข้า น้ำหนัก ต้นทุนเฉลี่ย และรายละเอียดชิ้นส่วน",
    label: "หมูเข้า",
    Icon: PackagePlus,
    shellClass: "border-[#D8B9BD] bg-[#F8EFF0]",
    accentClass: "bg-[#65272D]",
    iconClass: "bg-[#65272D] text-white shadow-sm",
    labelClass: "border-[#CFA7AC] bg-[#F2E3E5] text-[#65272D]",
  },
};

export default function DashboardSection({ tone = "sales", children }) {
  const config = SECTION_CONFIG[tone] || SECTION_CONFIG.sales;
  const Icon = config.Icon;

  return (
    <section
      aria-labelledby={config.id}
      className={`relative mt-3 min-w-0 overflow-hidden rounded-2xl border p-2.5 pt-4 shadow-sm sm:p-3 sm:pt-5 lg:mt-6 lg:rounded-3xl lg:p-5 lg:pt-6 ${config.shellClass}`}
    >
      <div className={`absolute inset-x-0 top-0 h-1.5 ${config.accentClass}`} aria-hidden="true" />
      <header className="flex min-w-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 lg:rounded-2xl ${config.iconClass}`}>
            <Icon size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id={config.id} className="text-base font-black text-[#2A1718] sm:text-lg lg:text-xl">
              {config.title}
            </h2>
            <p className="mt-0.5 truncate text-[9px] font-bold text-[#777] sm:text-[10px] lg:text-xs" title={config.subtitle}>
              {config.subtitle}
            </p>
          </div>
        </div>
        <span className={`shrink-0 rounded-full border px-2 py-1 text-[9px] font-black sm:px-2.5 sm:text-[10px] ${config.labelClass}`}>
          {config.label}
        </span>
      </header>
      <div className="mt-3 min-w-0 lg:mt-5">{children}</div>
    </section>
  );
}
