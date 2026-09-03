import React from "react";
import { RefreshCw } from "lucide-react";
import { MiniLineChart } from "@/components/pos/charts";

function formatCurrency(value, fractionDigits = 0) {
  return `฿${Number(value || 0).toLocaleString("th-TH", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}`;
}

export default function ReceivingTrendChart({ summary = {}, trend = [], loading, error, onRetry }) {
  if (loading) {
    return (
      <div role="status" className="space-y-2" aria-label="กำลังโหลดกราฟยอดรับหมู">
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-14 animate-pulse rounded-xl bg-[#F3F3F3] sm:h-16 lg:rounded-2xl" />
          ))}
        </div>
        <div className="h-[120px] animate-pulse rounded-xl bg-[#F7F7F7] sm:h-[170px] lg:h-[220px]" />
        <span className="sr-only">กำลังโหลดข้อมูลยอดรับหมู...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-[#E0AAA5] bg-[#F8ECEB] p-3 text-[#96342F] sm:p-4">
        <p className="text-xs font-bold sm:text-sm">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#D9AAA6] bg-white px-3 text-xs font-black transition hover:bg-[#FCF8F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F] focus-visible:ring-offset-2"
        >
          <RefreshCw size={14} aria-hidden="true" /> ลองใหม่
        </button>
      </div>
    );
  }

  const totalWeight = Number(summary.totalWeight || 0);
  const summaryItems = [
    { label: "ต้นทุนรับหมูรวม", value: formatCurrency(summary.totalCost), accent: true },
    { label: "น้ำหนักรวม", value: `${totalWeight.toFixed(3)} กก.` },
    { label: "ต้นทุนเฉลี่ย/กก.", value: formatCurrency(summary.averageCostPerKg, 2) },
    { label: "จำนวนบิลรับหมู", value: `${Number(summary.receiptCount || 0).toLocaleString("th-TH")} บิล` },
  ];

  return (
    <MiniLineChart
      data={trend}
      summaryItems={summaryItems}
      ariaLabel="กราฟต้นทุนรับหมู"
      emptyText="ยังไม่มีรายการรับหมูในช่วงนี้"
      accentColor="#65272D"
      lineColor="#8C3E44"
      accentBackground="#F2E3E5"
      accentBorder="#D8B9BD"
    />
  );
}
