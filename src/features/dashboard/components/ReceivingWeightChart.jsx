import React from "react";
import { PackagePlus } from "lucide-react";
import DashboardScrollArea from "@/features/dashboard/components/DashboardScrollArea";

export default function ReceivingWeightChart({
  summary = {},
  data = [],
  loading,
  error,
  periodLabel,
  range = "monthly",
  onRetry,
}) {
  const maxValue = Math.max(...data.map((item) => Number(item.totalWeight || 0)), 1);
  const fallbackPeriodLabel = range === "yearly" ? "ปีนี้" : "เดือนนี้";
  const displayPeriodLabel = periodLabel || fallbackPeriodLabel;

  return (
    <div>
      <div className="mb-2.5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-[#D8B9BD] bg-[#F2E3E5] p-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold text-[#777]">น้ำหนักรวม · {displayPeriodLabel}</p>
          <b className="mt-0.5 block truncate text-xl font-black text-[#65272D] tabular-nums sm:text-2xl">
            {Number(summary.totalWeight || 0).toFixed(3)} กก.
          </b>
          <p className="mt-0.5 text-[9px] font-bold text-[#777] sm:text-[10px]">
            {summary.receiptCount || 0} บิล · {summary.typeCount || 0} ประเภท
          </p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#65272D] text-white shadow-sm sm:h-11 sm:w-11">
          <PackagePlus size={21} aria-hidden="true" />
        </span>
      </div>

      {loading ? (
        <p role="status" className="rounded-xl border border-dashed p-5 text-center text-xs text-[#777]">กำลังโหลดข้อมูลรับหมู...</p>
      ) : error ? (
        <div role="alert" className="rounded-xl bg-[#F8ECEB] p-3 text-[10px] font-bold text-[#96342F]">
          <p>{error}</p>
          <button type="button" onClick={onRetry} className="mt-2 underline underline-offset-2">ลองใหม่</button>
        </div>
      ) : data.length === 0 ? (
        <p className="rounded-xl border border-dashed p-5 text-center text-xs text-[#777]">
          {range === "yearly" ? "ยังไม่มีรายการรับหมูในปีนี้" : "ยังไม่มีรายการรับหมูในเดือนนี้"}
        </p>
      ) : (
        <DashboardScrollArea
          className="space-y-2"
          label={`กราฟน้ำหนักรับหมูแยกตามประเภท ประจำ${displayPeriodLabel}`}
          size="compact"
          edgeAligned
        >
          {data.map((item, index) => {
            const width = Math.max(6, (Number(item.totalWeight || 0) / maxValue) * 100);
            const barColor = ["#65272D", "#8C3E44", "#B76C71"][Math.min(index, 2)];
            return (
              <div key={item.key} className="w-full rounded-lg border border-[#ECECEC] bg-white p-2.5">
                <div className="mb-1.5 flex min-w-0 items-end justify-between gap-2">
                  <div className="min-w-0">
                    <b className="block truncate text-xs" title={item.label}>{item.label}</b>
                    <span className="text-[9px] text-[#777]">{item.itemCount} รายการ</span>
                  </div>
                  <b className="shrink-0 text-xs font-black text-[#65272D] tabular-nums">{Number(item.totalWeight || 0).toFixed(3)} กก.</b>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#F1F1F1]">
                  <div className="h-full rounded-full" style={{ width: `${width}%`, backgroundColor: barColor }} />
                </div>
              </div>
            );
          })}
        </DashboardScrollArea>
      )}
    </div>
  );
}
