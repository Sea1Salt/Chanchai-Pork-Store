import React from "react";
import { PackagePlus, ShoppingBasket } from "lucide-react";

const SECTION_CONFIG = {
  sales: {
    id: "dashboard-sales-section",
    title: "หมูออก · การขาย",
    subtitle: "รายได้ · ลูกค้า · สินค้า · การชำระเงิน · การจัดส่ง",
    label: "หมูออก",
    Icon: ShoppingBasket,
    shellClass: "border-[#EAC8C4] bg-[#FFF7F5]",
    headerClass: "bg-[#96342F]",
    iconClass: "bg-white/15 text-white ring-1 ring-white/20",
    labelClass: "border-white/25 bg-white/10 text-white",
    cardAccentClass: "[&_.dashboard-card]:border-l-[5px] [&_.dashboard-card]:border-l-[#C47A73]",
    spacingClass: "mt-3 lg:mt-6",
  },
  receiving: {
    id: "dashboard-receiving-section",
    title: "หมูเข้า · การรับหมู",
    subtitle: "ต้นทุน · น้ำหนัก · ราคาต่อกก. · ประเภทชิ้นส่วน",
    label: "หมูเข้า",
    Icon: PackagePlus,
    shellClass: "border-[#D8B9BD] bg-[#F8EFF0]",
    headerClass: "bg-[#65272D]",
    iconClass: "bg-white/15 text-white ring-1 ring-white/20",
    labelClass: "border-white/25 bg-white/10 text-white",
    cardAccentClass: "[&_.dashboard-card]:border-l-[5px] [&_.dashboard-card]:border-l-[#9B5960]",
    spacingClass: "mt-8 lg:mt-10",
  },
};

export default function DashboardSection({ tone = "sales", children }) {
  const config = SECTION_CONFIG[tone] || SECTION_CONFIG.sales;
  const Icon = config.Icon;

  return (
    <section
      aria-labelledby={config.id}
      className={`min-w-0 overflow-hidden rounded-2xl border shadow-sm lg:rounded-3xl ${config.spacingClass} ${config.shellClass}`}
    >
      <header className={`flex min-w-0 items-center justify-between gap-3 px-3 py-3 sm:px-4 sm:py-3.5 lg:px-5 lg:py-4 ${config.headerClass}`}>
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 lg:rounded-2xl ${config.iconClass}`}>
            <Icon size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id={config.id} className="text-base font-black text-white sm:text-lg lg:text-xl">
              {config.title}
            </h2>
            <p className="mt-0.5 truncate text-[9px] font-bold text-white/75 sm:text-[10px] lg:text-xs" title={config.subtitle}>
              {config.subtitle}
            </p>
          </div>
        </div>
        <span className={`shrink-0 rounded-full border px-2 py-1 text-[9px] font-black sm:px-2.5 sm:text-[10px] ${config.labelClass}`}>
          {config.label}
        </span>
      </header>
      <div className={`min-w-0 p-2.5 sm:p-3 lg:p-5 ${config.cardAccentClass}`}>{children}</div>
    </section>
  );
}
