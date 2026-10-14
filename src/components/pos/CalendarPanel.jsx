import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateKey, formatThaiMonth, shiftMonth } from "@/domain/pos";

const WEEK_DAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

export default function CalendarPanel({ selectedDate, calendarDays, onDateChange, countLabel = "บิล", loading = false }) {
  return (
    <Card className="w-full max-w-[340px] self-start rounded-xl border bg-white shadow-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:w-[320px] lg:max-w-none lg:overflow-y-auto lg:rounded-3xl lg:overscroll-contain">
      <CardContent className="p-2 lg:p-4">
        <div className="mb-1 flex items-center justify-between gap-1.5 lg:mb-3 lg:gap-2">
          <button type="button" onClick={() => onDateChange(shiftMonth(selectedDate, -1))} className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] hover:bg-[#F8ECEB] hover:text-[#96342F] lg:h-8 lg:w-8" aria-label="เดือนก่อนหน้า">
            <ArrowLeft size={13} />
          </button>
          <div className="text-center">
            <p className="text-[8px] font-black uppercase tracking-[0.12em] text-[#96342F] lg:text-xs lg:tracking-[0.18em]">Calendar</p>
            <h3 className="text-sm font-black lg:text-xl">{formatThaiMonth(selectedDate)}</h3>
            {loading && <p role="status" className="text-[9px] font-bold text-[#2563EB]">กำลังโหลด...</p>}
          </div>
          <button type="button" onClick={() => onDateChange(shiftMonth(selectedDate, 1))} className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] hover:bg-[#F8ECEB] hover:text-[#96342F] lg:h-8 lg:w-8" aria-label="เดือนถัดไป">
            <ArrowRight size={13} />
          </button>
        </div>
        <Button onClick={() => onDateChange(formatDateKey(new Date()))} variant="outline" className="mb-1 h-7 w-full rounded-md border-[#96342F] text-[10px] font-black text-[#96342F] hover:bg-[#F8ECEB] lg:mb-3 lg:h-9 lg:rounded-xl lg:text-xs">
          <CalendarDays size={12} className="mr-1 lg:mr-2 lg:h-[17px] lg:w-[17px]" />วันนี้
        </Button>
        <div className="grid grid-cols-7 gap-0.5 text-center text-[8px] font-black text-[#777] lg:gap-1.5 lg:text-[11px]">
          {WEEK_DAYS.map((day) => <div key={day} className="py-px lg:py-1.5">{day}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-0.5 lg:gap-1.5">
          {calendarDays.map((day, index) => day ? (
            <button type="button" key={day.key} onClick={() => onDateChange(day.key)} aria-pressed={day.key === selectedDate} aria-label={`${day.day} ${formatThaiMonth(day.key)}${day.summary ? ` · ${day.summary.count} ${countLabel}` : ""}`} className={`relative h-10 overflow-hidden rounded-md border px-1 py-0.5 text-left transition lg:h-12 lg:rounded-xl lg:p-1.5 ${day.key === selectedDate ? "border-[#96342F] bg-[#F8ECEB] text-[#742622]" : day.summary ? "border-[#D9AAA6] bg-white text-[#222] hover:bg-[#FCF8F7]" : "border-[#ECECEC] bg-white text-[#999] hover:bg-[#F7F7F7]"}`}>
              <span className="text-[9px] font-black lg:text-xs">{day.day}</span>
              {day.isToday && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#2563EB] lg:right-2 lg:top-2 lg:h-2 lg:w-2" />}
              {day.summary && <span className="block rounded-full bg-[#96342F] px-0.5 text-center text-[7px] font-black leading-3 text-white lg:mt-1 lg:px-1 lg:text-[9px]">{day.summary.count > 9 ? "9+" : day.summary.count}</span>}
            </button>
          ) : <div key={`blank-${index}`} />)}
        </div>
      </CardContent>
    </Card>
  );
}
