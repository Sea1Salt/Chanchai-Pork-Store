import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft, ChevronRight, FileDown, PackagePlus, Pencil, Plus, Printer, RefreshCw, Search, Trash2, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppShell, PageTitle, SegmentedControl } from "@/components/pos/common";
import {
  buildCalendarDays, calculateOrderLine, formatInputNumber, formatThaiDate, formatThaiMonth,
  getOrderLineDrivers, hasArithmeticOperator, shiftMonth,
} from "@/domain/pos";
import {
  calculateReceiptLine,
  getReceiptDateKey,
  limitReceiptWeightInput,
  normalizeReceiptAmountInput,
} from "@/features/receiving/receivingDomain";
import ReceivingReceiptSurface from "@/features/receiving/ReceivingReceiptSurface";
import useReceivingReceiptManager from "@/features/receiving/hooks/useReceivingReceiptManager";
import NumericExpressionInput from "@/features/sales/components/NumericExpressionInput";

function CompactPicker({ open, categories, products, selectedIds, customProducts, onAdd, onAddCustom, onClose }) {
  const [category, setCategory] = useState("primary");
  const [search, setSearch] = useState("");
  const [customName, setCustomName] = useState("");
  const [customError, setCustomError] = useState("");
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscroll;
    };
  }, [open]);
  if (!open || typeof document === "undefined") return null;
  const visible = products.filter((product) => search.trim()
    ? product.name.toLowerCase().includes(search.trim().toLowerCase())
    : product.category === category);
  const addCustom = () => {
    const result = onAddCustom(customName);
    if (!result.ok) return setCustomError(result.error);
    setCustomName("");
    setCustomError("");
  };
  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-end bg-black/50 sm:items-center sm:justify-center sm:p-4">
      <div className="flex h-[92dvh] w-full flex-col bg-white shadow-2xl sm:h-[620px] sm:max-h-[86vh] sm:max-w-3xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b px-3 py-2.5 sm:px-4">
          <div><h2 className="text-lg font-black">เพิ่มสินค้ารับเข้า</h2><p className="text-[11px] font-bold text-[#777]">เลือกสินค้าโดยไม่แสดงรูป</p></div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F3F3]" aria-label="ปิด"><X size={17} /></button>
        </div>
        <div className="shrink-0 border-b px-3 py-2.5 sm:px-4">
          <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#777]" size={15} /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหารายการ" className="h-9 rounded-lg pl-9 text-sm" /></div>
          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1" role="tablist">
            {categories.map((item) => <button key={item.id} onClick={() => { setCategory(item.id); setSearch(""); }} className={`h-8 shrink-0 rounded-full border px-2.5 text-[11px] font-black ${category === item.id ? "border-[#96342F] bg-[#F8ECEB] text-[#96342F]" : "border-[#E5E5E5] bg-white text-[#666]"}`}>{item.label}</button>)}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-3">
          <div className="space-y-3"><div className="grid gap-1.5 sm:grid-cols-2">{visible.map((product) => {
            const added = selectedIds.has(product.id);
            return <button key={product.id} disabled={added} onClick={() => onAdd(product)} className={`flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left ${added ? "border-[#96342F] bg-[#F8ECEB]" : "border-[#E7E7E7] bg-white"}`}><span className="min-w-0 truncate text-sm font-black">{product.name}</span><span className={`flex h-7 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${added ? "bg-[#96342F] px-2 text-white" : "w-7 bg-[#F3F3F3] text-[#96342F]"}`}>{added ? "เพิ่มแล้ว" : <Plus size={15} />}</span></button>;
          })}</div>{category === "other" && <div className="mx-auto max-w-lg rounded-xl border bg-white p-3">
            <label className="text-xs font-black">ชื่อสินค้าอื่นๆ</label>
            <div className="mt-2 flex gap-2"><Input value={customName} maxLength={160} onChange={(event) => { setCustomName(event.target.value); setCustomError(""); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addCustom(); } }} className="h-9 rounded-lg" placeholder="กรอกชื่อสินค้า" /><Button onClick={addCustom} disabled={!customName.trim()} className="h-9 rounded-lg bg-[#96342F] px-3 font-black">เพิ่ม</Button></div>
            {customError && <p className="mt-2 text-[11px] font-bold text-[#B94A43]">{customError}</p>}
            {customProducts.length > 0 && <div className="mt-3 space-y-1.5">{customProducts.map((product) => <div key={product.id} className="flex items-center justify-between rounded-lg bg-[#F8ECEB] px-3 py-2 text-xs font-black"><span className="truncate">{product.name}</span><span className="text-[#96342F]">เพิ่มแล้ว</span></div>)}</div>}
          </div>}</div>
        </div>
        <div className="border-t p-2.5 sm:px-4"><Button onClick={onClose} className="h-10 w-full rounded-lg bg-[#96342F] text-sm font-black">เสร็จสิ้น · เลือกแล้ว {selectedIds.size} รายการ</Button></div>
      </div>
    </div>, document.body
  );
}

function CompactLineInput({ label, value, derived, footer, onChange, normalizeCommittedValue, maximumFractionDigits = 6, limitFractionDigitsWhileTyping = false }) {
  return <NumericExpressionInput label={label} value={value} derived={derived} footer={footer} onChange={onChange} normalizeCommittedValue={normalizeCommittedValue} maximumFractionDigits={maximumFractionDigits} limitFractionDigitsWhileTyping={limitFractionDigitsWhileTyping} labelClassName="text-[9px] font-bold text-[#666] sm:text-[10px]" inputClassName="mt-0.5 h-7 rounded-md px-1.5 text-[10px] font-black sm:mt-1 sm:h-8 sm:rounded-lg sm:px-2 sm:text-xs" footerClassName="mt-0.5 block min-h-2.5 truncate text-[7px] font-bold sm:min-h-3 sm:text-[8px]" />;
}

function CompactLineCard({ product, line, onUpdate, onRemove, onClear }) {
  const calculated = calculateReceiptLine(line);
  const amountBeforeRounding = calculateOrderLine(line).amount;
  const drivers = getOrderLineDrivers(line);
  const amountDerived = drivers.length === 2 && !drivers.includes("amount");
  const weightDerived = drivers.length === 2 && !drivers.includes("weight");
  const priceDerived = drivers.length === 2 && !drivers.includes("price");
  const amountIsExpression = drivers.includes("amount") && hasArithmeticOperator(line.amount);
  const showAmountBeforeRounding = amountBeforeRounding > 0 && (
    amountDerived
    || amountIsExpression
    || Math.abs(amountBeforeRounding - calculated.amount) > Number.EPSILON
  );
  return <div className="rounded-lg border bg-white p-2 shadow-sm sm:rounded-xl sm:p-2.5">
    <div className="mb-1.5 flex items-center gap-1.5 sm:mb-2 sm:gap-2"><div className="min-w-0 flex-1"><div className="flex items-center gap-1"><p className="truncate text-xs font-black sm:text-sm">{product.name}</p>{product.isCustomItem && <span className="rounded-full bg-[#F8ECEB] px-1 py-px text-[7px] font-black text-[#96342F] sm:px-1.5 sm:py-0.5 sm:text-[8px]">อื่นๆ</span>}</div><p className="text-[8px] font-bold leading-tight text-[#777] sm:text-[9px]">ต้นทุนรับเข้า · คำนวณแบบกิโลกรัม</p></div><button onClick={onRemove} className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F8ECEB] text-[#96342F] sm:h-7 sm:w-7 sm:rounded-full" aria-label={`ลบ ${product.name}`}><Trash2 size={12} className="sm:h-3.5 sm:w-3.5" /></button></div>
    <div className="grid grid-cols-3 gap-1 sm:gap-1.5">
      <CompactLineInput label="ราคารวม" value={amountDerived && calculated.amount > 0 ? formatInputNumber(calculated.amount, 0) : amountDerived ? "" : line.amount} derived={amountDerived} footer={showAmountBeforeRounding ? `ก่อนปัด ฿${formatInputNumber(amountBeforeRounding, 6)}` : amountDerived ? "คำนวณอัตโนมัติ · ปัดลงแล้ว" : amountIsExpression ? `รวม ${formatInputNumber(calculated.amount, 0)}` : ""} onChange={(value) => onUpdate("amount", value)} normalizeCommittedValue={normalizeReceiptAmountInput} />
      <CompactLineInput label="ต้นทุน/กก." value={priceDerived && calculated.price > 0 ? formatInputNumber(calculated.price, 2) : priceDerived ? "" : line.price} derived={priceDerived} footer={priceDerived ? "คำนวณอัตโนมัติ" : hasArithmeticOperator(line.price) ? `รวม ${formatInputNumber(calculated.price, 2)}` : ""} onChange={(value) => onUpdate("price", value)} />
      <CompactLineInput label="น้ำหนัก (กก.)" value={weightDerived && calculated.weight > 0 ? calculated.weight.toFixed(3) : weightDerived ? "" : limitReceiptWeightInput(line.weight)} derived={weightDerived} footer={weightDerived ? "คำนวณอัตโนมัติ" : hasArithmeticOperator(line.weight) ? `รวม ${calculated.weight.toFixed(3)}` : ""} maximumFractionDigits={3} limitFractionDigitsWhileTyping onChange={(value) => onUpdate("weight", limitReceiptWeightInput(value))} />
    </div>
    <div className="mt-1 flex items-center justify-between rounded-md bg-[#F8ECEB] px-2 py-1 sm:mt-1.5 sm:rounded-lg sm:px-2.5 sm:py-1.5"><span className="text-[9px] font-bold text-[#777] sm:text-[10px]">ยอดรายการ</span><b className="text-xs text-[#96342F] sm:text-sm">฿{formatInputNumber(calculated.amount, 0)} <span className="ml-0.5 text-[8px] text-[#777] sm:ml-1 sm:text-[10px]">{calculated.weight.toFixed(3)} กก.</span></b></div>
    <button onClick={onClear} className="mt-0.5 text-[8px] font-bold text-[#777] underline sm:mt-1 sm:text-[9px]">ล้างค่า</button>
  </div>;
}

function ReceiveForm({ controller, products, categories, pickerOpen, setPickerOpen }) {
  const { draft } = controller;
  return <div>
    <div className="grid gap-1.5 rounded-lg border bg-white p-2 shadow-sm sm:grid-cols-3 sm:gap-2 sm:rounded-xl sm:p-3">
      <label className="text-[10px] font-black text-[#555] sm:text-xs">วันที่รับ<Input type="date" value={controller.receivedDate} onChange={(event) => controller.setReceivedDate(event.target.value)} className="mt-0.5 h-8 rounded-md text-xs sm:mt-1 sm:h-9 sm:rounded-lg" /></label>
      <label className="text-[10px] font-black text-[#555] sm:text-xs">แหล่งที่มา (ไม่บังคับ)<Input value={controller.sourceName} onChange={(event) => controller.setSourceName(event.target.value)} maxLength={160} placeholder="เช่น ฟาร์ม A" className="mt-0.5 h-8 rounded-md text-xs sm:mt-1 sm:h-9 sm:rounded-lg" /></label>
      <label className="text-[10px] font-black text-[#555] sm:text-xs">หมายเหตุ (ไม่บังคับ)<Input value={controller.note} onChange={(event) => controller.setNote(event.target.value)} maxLength={500} placeholder="รายละเอียดเพิ่มเติม" className="mt-0.5 h-8 rounded-md text-xs sm:mt-1 sm:h-9 sm:rounded-lg" /></label>
    </div>
    <div className="my-2 flex items-end justify-between gap-2 sm:my-3"><div><p className="text-[9px] font-black uppercase tracking-[0.12em] text-[#777] sm:text-[10px] sm:tracking-[0.15em]">รายการสินค้า</p><h3 className="text-base font-black sm:text-lg">{draft.selectedOrderProducts.length ? `${draft.selectedOrderProducts.length} รายการรับเข้า` : "เริ่มเพิ่มสินค้ารับเข้า"}</h3></div><Button onClick={() => setPickerOpen(true)} className="h-8 rounded-md bg-[#96342F] px-2.5 text-[10px] font-black sm:h-9 sm:rounded-lg sm:px-3 sm:text-xs"><Plus size={13} className="mr-1 sm:mr-1.5 sm:h-[15px] sm:w-[15px]" />เพิ่มสินค้า</Button></div>
    <div className="grid gap-1.5 sm:gap-2 lg:grid-cols-2">{draft.selectedOrderProducts.length === 0 ? <button onClick={() => setPickerOpen(true)} className="col-span-full flex min-h-20 flex-col items-center justify-center rounded-lg border-2 border-dashed bg-white text-center sm:min-h-28 sm:rounded-xl"><PackagePlus className="text-[#96342F]" size={20} /><b className="mt-1 text-xs sm:mt-2 sm:text-sm">ยังไม่มีรายการรับเข้า</b></button> : draft.selectedOrderProducts.map((product) => <CompactLineCard key={product.id} product={product} line={draft.orderLineItems[product.id]} onUpdate={(field, value) => draft.updateOrderLine(product.id, field, value)} onRemove={() => draft.removeProduct(product.id)} onClear={() => draft.clearOrderLine(product)} />)}</div>
    {controller.formError && <p className="mt-3 rounded-lg bg-[#F8ECEB] px-3 py-2 text-xs font-bold text-[#B94A43]">{controller.formError}</p>}
    <div className="sticky bottom-2 mt-2 flex items-center justify-between gap-2 rounded-lg border bg-white p-2 shadow-lg sm:mt-3 sm:gap-3 sm:rounded-xl sm:p-3"><div className="min-w-0"><p className="truncate text-[9px] font-bold text-[#777] sm:text-[10px]">รวม {draft.selectedOrderProducts.length} รายการ · {controller.totals.totalWeight.toFixed(3)} กก.</p><b className="text-lg text-[#96342F] sm:text-xl">฿{formatInputNumber(controller.totals.totalCost, 0)}</b></div><div className="flex shrink-0 gap-1 sm:gap-2">{controller.editingReceiptId && <Button variant="outline" onClick={controller.resetForm} className="h-8 rounded-md px-2 text-[10px] font-black sm:h-10 sm:rounded-lg sm:px-3 sm:text-xs">ยกเลิกแก้ไข</Button>}<Button onClick={controller.save} className="h-8 rounded-md bg-[#96342F] px-2.5 text-[10px] font-black sm:h-10 sm:rounded-lg sm:px-4 sm:text-xs">{controller.editingReceiptId ? "บันทึกการแก้ไข" : "บันทึกรับหมู"}</Button></div></div>
    <CompactPicker open={pickerOpen} categories={categories} products={products} selectedIds={draft.selectedProductIds} customProducts={draft.customOrderProducts} onAdd={draft.addProduct} onAddCustom={draft.addCustomProduct} onClose={() => setPickerOpen(false)} />
  </div>;
}

function Calendar({ selectedDate, receipts, loading, onChange }) {
  const summary = receipts.reduce((record, receipt) => { const key = getReceiptDateKey(receipt); const current = record[key] || { count: 0, totalWeight: 0 }; record[key] = { count: current.count + 1, totalWeight: current.totalWeight + Number(receipt.totalWeight || 0) }; return record; }, {});
  const days = buildCalendarDays(selectedDate, summary);
  return (
    <div className="h-fit w-full self-start rounded-xl border bg-white p-2.5 shadow-sm lg:w-[320px]">
      <div className="mb-2 flex items-center justify-between">
        <button onClick={() => onChange(shiftMonth(selectedDate, -1))} className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F3F3F3]"><ChevronLeft size={15} /></button>
        <div className="text-center"><h3 className="text-sm font-black">{formatThaiMonth(selectedDate)}</h3>{loading && <p className="text-[9px] font-bold text-[#2563EB]">กำลังโหลด...</p>}</div>
        <button onClick={() => onChange(shiftMonth(selectedDate, 1))} className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F3F3F3]"><ChevronRight size={15} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"].map((day) => <span key={day} className="text-center text-[9px] font-black text-[#777]">{day}</span>)}
        {days.map((day, index) => day ? <button key={day.key} onClick={() => onChange(day.key)} className={`min-h-9 rounded-lg border p-1 text-left text-[10px] ${day.key === selectedDate ? "border-[#96342F] bg-[#F8ECEB] text-[#742622]" : "border-[#ECECEC]"}`}><b>{day.day}</b>{day.summary && <span className="block text-[8px] font-bold">{day.summary.count} ครั้ง</span>}</button> : <span key={`blank-${index}`} />)}
      </div>
    </div>
  );
}

function History({ controller, receiptManager }) {
  const month = controller.selectedDate.slice(0, 7);
  const monthReceipts = controller.receipts.filter((receipt) => getReceiptDateKey(receipt).slice(0, 7) === month);
  const dayReceipts = monthReceipts.filter((receipt) => getReceiptDateKey(receipt) === controller.selectedDate);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const confirmDelete = async () => { if (!deleteTarget) return; setDeleteError(""); try { await controller.remove(deleteTarget.receiptId); setDeleteTarget(null); } catch (error) { setDeleteError(error?.message || "ลบไม่สำเร็จ"); } };
  return <div className="grid gap-2 sm:gap-3 lg:grid-cols-[320px_1fr]">
    <Calendar selectedDate={controller.selectedDate} receipts={monthReceipts} loading={controller.loadingMonth === month} onChange={controller.setSelectedDate} />
    <section className="min-w-0">
      <div className="mb-1.5 flex min-w-0 items-center justify-between gap-2 sm:mb-2">
        <div className="min-w-0"><p className="text-[9px] font-black uppercase tracking-[0.12em] text-[#777] sm:text-[10px]">ประวัติรับหมู</p><h3 className="truncate text-base font-black sm:text-lg">{formatThaiDate(controller.selectedDate)}</h3></div>
        <Button variant="outline" onClick={controller.reloadMonth} className="h-7 shrink-0 whitespace-nowrap rounded-md px-2 text-[9px] font-black sm:h-8 sm:rounded-lg sm:px-2.5 sm:text-[10px]"><RefreshCw size={11} className="mr-1 shrink-0 sm:h-[13px] sm:w-[13px]" />โหลดใหม่</Button>
      </div>
      {controller.historyError && <p className="mb-2 rounded-lg bg-[#F8ECEB] p-2 text-xs font-bold text-[#B94A43]">{controller.historyError}</p>}
      {receiptManager.error && <p className="mb-2 rounded-lg bg-[#F8ECEB] p-2 text-xs font-bold text-[#B94A43]" role="alert">{receiptManager.error}</p>}
      <div className="grid gap-1.5 sm:gap-2 xl:grid-cols-2">
        {dayReceipts.length === 0
          ? <div className="col-span-full rounded-lg border border-dashed bg-white p-5 text-center text-xs font-bold text-[#777] sm:rounded-xl sm:p-8 sm:text-sm">ไม่มีรายการรับหมูในวันนี้</div>
          : dayReceipts.map((receipt) => {
            const outputReady = receipt.sheetSyncStatus === "synced";
            const outputTitle = outputReady ? undefined : "ใช้งานได้หลังบันทึกลง Google Sheets สำเร็จ";
            const pdfBusy = Boolean(receiptManager.busyReceiptId);
            return <div key={receipt.clientRequestId || receipt.receiptId} className={`rounded-lg border bg-white p-2 shadow-sm sm:rounded-xl sm:p-3 ${receipt.sheetSyncStatus === "failed" ? "border-[#D9AAA6]" : ""}`}>
              <div className="flex items-start gap-1.5 sm:gap-2"><div className="min-w-0 flex-1"><p className="truncate text-xs font-black sm:text-sm">{receipt.receiptId}</p><p className="truncate text-[9px] font-bold text-[#777] sm:text-[10px]">{receipt.sourceName || "ไม่ระบุแหล่งที่มา"} · {receipt.receiverName}</p></div><b className="text-sm text-[#96342F] sm:text-base">฿{formatInputNumber(receipt.totalCost, 2)}</b></div>
              <div className="mt-1.5 flex items-center justify-between rounded-md bg-[#F7F7F7] px-2 py-1 sm:mt-2 sm:rounded-lg sm:px-2.5 sm:py-1.5"><span className="text-[9px] font-bold sm:text-[10px]">{receipt.items.length} รายการ</span><span className="text-[9px] font-black sm:text-[10px]">{Number(receipt.totalWeight).toFixed(3)} กก.</span></div>
              {receipt.sheetSyncStatus === "pending" && <p className="mt-1.5 text-[9px] font-bold text-[#2563EB] sm:mt-2 sm:text-[10px]">กำลังซิงก์...</p>}
              {receipt.sheetSyncStatus === "failed" && <div className="mt-1.5 rounded-md bg-[#F8ECEB] p-1.5 text-[9px] font-bold text-[#B94A43] sm:mt-2 sm:rounded-lg sm:p-2 sm:text-[10px]"><p>{receipt.sheetSyncError}</p><button onClick={() => controller.retry(receipt.receiptId)} className="mt-1 underline">ลองบันทึกอีกครั้ง</button></div>}
              <div className="mt-1.5 grid grid-cols-4 gap-1 sm:mt-2 sm:gap-1.5" role="group" aria-label={`จัดการใบรับหมู ${receipt.receiptId}`}>
                <button disabled={!outputReady} title={outputTitle} onClick={() => receiptManager.print(receipt)} className="flex h-8 min-w-0 items-center justify-center gap-1 rounded-md border px-1 text-[8px] font-black disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:rounded-lg sm:text-[9px]" aria-label={`พิมพ์ ${receipt.receiptId}`}><Printer size={12} className="shrink-0 sm:h-3.5 sm:w-3.5" /><span className="truncate">พิมพ์</span></button>
                <button disabled={!outputReady || pdfBusy} title={outputTitle} onClick={() => receiptManager.exportPdf(receipt)} className="flex h-8 min-w-0 items-center justify-center gap-1 rounded-md border px-1 text-[8px] font-black disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:rounded-lg sm:text-[9px]" aria-label={`ดาวน์โหลด PDF ${receipt.receiptId}`} aria-busy={receiptManager.busyReceiptId === receipt.receiptId}><FileDown size={12} className="shrink-0 sm:h-3.5 sm:w-3.5" /><span className="truncate">PDF</span></button>
                <button disabled={!outputReady} title={outputTitle} onClick={() => controller.edit(receipt.receiptId)} className="flex h-8 min-w-0 items-center justify-center gap-1 rounded-md border px-1 text-[8px] font-black disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:rounded-lg sm:text-[9px]" aria-label={`แก้ไข ${receipt.receiptId}`}><Pencil size={12} className="shrink-0 sm:h-3.5 sm:w-3.5" /><span className="truncate">แก้</span></button>
                <button disabled={receipt.sheetSyncStatus === "pending"} onClick={() => setDeleteTarget(receipt)} className="flex h-8 min-w-0 items-center justify-center gap-1 rounded-md bg-[#F8ECEB] px-1 text-[8px] font-black text-[#96342F] disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:rounded-lg sm:text-[9px]" aria-label={`ลบ ${receipt.receiptId}`}><Trash2 size={12} className="shrink-0 sm:h-3.5 sm:w-3.5" /><span className="truncate">ลบ</span></button>
              </div>
            </div>;
          })}
      </div>
    </section>
    {deleteTarget && createPortal(<div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-3"><div className="w-full max-w-sm rounded-2xl bg-white p-4"><h3 className="text-lg font-black">ลบรายการรับหมูถาวร?</h3><p className="mt-1 text-xs text-[#777]">{deleteTarget.receiptId} · {deleteTarget.sourceName || "ไม่ระบุแหล่งที่มา"}</p>{deleteError && <p className="mt-2 rounded-lg bg-[#F8ECEB] p-2 text-xs font-bold text-[#B94A43]">{deleteError}</p>}<div className="mt-4 grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={controller.busyReceiptId === deleteTarget.receiptId} className="rounded-lg">ยกเลิก</Button><Button onClick={confirmDelete} disabled={controller.busyReceiptId === deleteTarget.receiptId} className="rounded-lg bg-[#96342F] font-black">{controller.busyReceiptId === deleteTarget.receiptId ? "กำลังลบ..." : "ลบถาวร"}</Button></div></div></div>, document.body)}
  </div>;
}

export default function PorkReceivingPage({ appShellProps, products, categories, controller }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const receiptManager = useReceivingReceiptManager();
  return <AppShell {...appShellProps}><div className="mb-2 flex flex-col gap-1.5 sm:mb-3 sm:gap-2 sm:flex-row sm:items-end sm:justify-between"><PageTitle title="รับหมู" subtitle="บันทึกข้อมูลรับเข้าโดยไม่กระทบยอดขายและสต็อก" compact dense /><SegmentedControl compact value={controller.tab} onChange={controller.setTab} options={[["new", controller.editingReceiptId ? "แก้ไขรายการ" : "รับหมูใหม่"], ["history", "ประวัติรับหมู"]]} /></div>{controller.tab === "new" ? <ReceiveForm controller={controller} products={products} categories={categories} pickerOpen={pickerOpen} setPickerOpen={setPickerOpen} /> : <History controller={controller} receiptManager={receiptManager} />}<ReceivingReceiptSurface ref={receiptManager.rootRef} receipt={receiptManager.snapshot} /></AppShell>;
}
