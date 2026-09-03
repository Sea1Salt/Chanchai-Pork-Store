import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  FileDown,
  FileText,
  Link2,
  LockKeyhole,
  Printer,
  Search,
  Truck,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell, InfoBox, PageTitle } from "@/components/pos/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  calculateOrderLine,
  calculateSalesOrderLine,
  formatDateKey,
  formatInputNumber,
  formatThaiDate,
  formatThaiMonth,
  getBillTotals,
  getOrderLineDrivers,
  getOrderTimeLabel,
  hasArithmeticOperator,
  shiftMonth,
} from "@/domain/pos";
import {
  ORDER_CATEGORY_FILTER_ALL,
  ORDER_CATEGORY_FILTER_GENERAL,
  ORDER_CATEGORY_FILTER_UNASSIGNED,
  ORDER_CATEGORY_GENERAL_LABEL,
  ORDER_CATEGORY_UNASSIGNED_LABEL,
} from "@/features/orders/orderCategory";
import NumericExpressionInput from "@/features/sales/components/NumericExpressionInput";
import OrderPaymentDialog from "@/features/orders/OrderPaymentDialog";
import { getOrderPaymentSummary } from "@/features/payments/orderPayments";

const FILTERS = [
  ["all", "ทั้งหมด"],
  ["needs_action", "ต้องดำเนินการ"],
  ["completed", "สำเร็จแล้ว"],
  ["unpaid", "ยังไม่จ่าย"],
  ["pending", "รอจัดส่ง"],
  ["pickup", "รับเอง"],
  ["delivered", "ส่งแล้ว"],
  ["cancelled", "ยกเลิก"],
];
const WEEK_DAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

function MergedBillIndicator({ mergedBill, canManageMergedBills }) {
  if (!mergedBill) return null;

  const paid = mergedBill.paymentStatus === "paid";
  const label = paid
    ? `ล็อกโดย ${mergedBill.mergedBillId} ที่ชำระแล้ว กรุณายกเลิกการชำระบิลรวมก่อนแก้ไข`
    : canManageMergedBills
      ? `อยู่ใน ${mergedBill.mergedBillId} แก้ไขรายการได้ และสถานะชำระเงินควบคุมจากบิลรวม`
      : `อยู่ใน ${mergedBill.mergedBillId} ต้องใช้สิทธิ์ Manager หรือ Admin เพื่อแก้ไข`;
  const Icon = paid ? LockKeyhole : Link2;

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full lg:h-7 lg:w-7 ${paid ? "bg-[#F8ECEB] text-[#B94A43]" : "bg-[#FFF3D8] text-[#A86500]"}`}
    >
      <Icon aria-hidden="true" className="h-3 w-3 lg:h-4 lg:w-4" />
    </span>
  );
}

function FilterChip({ active, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={label}
      className={`h-6 max-w-[220px] shrink-0 truncate rounded-full px-2 text-[9px] font-bold transition sm:h-7 sm:px-2.5 sm:text-[10px] lg:h-auto lg:max-w-[260px] lg:px-4 lg:py-2 lg:text-sm ${
        active
          ? "bg-[#96342F] text-white"
          : "bg-[#F3F3F3] text-[#777] hover:bg-[#E8E8E8]"
      }`}
    >
      {label}
    </button>
  );
}

function OrderFilters({ list }) {
  const categoryChips = [
    {
      value: ORDER_CATEGORY_FILTER_ALL,
      label: `ทุกหมวด · ${list.categorySummary.totalCount}`,
    },
    ...list.categorySummary.categories.map((category) => ({
      value: category.value,
      label: `${category.label} · ${category.count}`,
    })),
    {
      value: ORDER_CATEGORY_FILTER_GENERAL,
      label: `${ORDER_CATEGORY_GENERAL_LABEL} · ${list.categorySummary.generalCount}`,
    },
    {
      value: ORDER_CATEGORY_FILTER_UNASSIGNED,
      label: `${ORDER_CATEGORY_UNASSIGNED_LABEL} · ${list.categorySummary.unassignedCount}`,
    },
  ];

  return (
    <Card className="min-w-0 overflow-hidden rounded-lg border bg-white shadow-sm sm:rounded-xl lg:rounded-3xl">
      <CardContent className="min-w-0 space-y-1.5 p-2 sm:space-y-2 sm:p-3 lg:space-y-4 lg:p-5">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#777] lg:left-4" size={13} />
          <Input
            value={list.search}
            onChange={(event) => list.onSearchChange(event.target.value)}
            placeholder="ค้นหาเลขบิล ลูกค้า หรือผู้ขาย"
            className="h-7 rounded-md border-[#DDD] pl-7 text-[10px] focus-visible:ring-[#96342F] sm:h-8 sm:rounded-lg sm:pl-8 sm:text-[11px] lg:h-12 lg:rounded-2xl lg:pl-12 lg:text-base"
          />
        </div>
        <div
          className="flex max-w-full gap-1 overflow-x-auto pb-0.5 sm:gap-1.5 sm:pb-1 lg:flex-wrap lg:gap-2 lg:overflow-visible lg:pb-0"
          role="group"
          aria-label="กรองบิลตามสถานะ"
        >
          {FILTERS.map(([id, label]) => (
            <FilterChip
              key={id}
              active={list.filter === id}
              label={label}
              onClick={() => list.onFilterChange(id)}
            />
          ))}
        </div>
        <div>
          <p className="mb-1 text-[9px] font-black text-[#777] sm:text-[10px] lg:mb-2 lg:text-xs">
            หมวดหมู่ลูกค้า
          </p>
          <div
            className="flex max-w-full gap-1 overflow-x-auto pb-0.5 sm:gap-1.5 sm:pb-1 lg:flex-wrap lg:gap-2 lg:overflow-visible lg:pb-0"
            role="group"
            aria-label="กรองบิลตามหมวดหมู่ลูกค้า"
          >
            {categoryChips.map((category) => (
              <FilterChip
                key={category.value}
                active={list.categoryFilter === category.value}
                label={category.label}
                onClick={() => list.onCategoryFilterChange(category.value)}
              />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CalendarPanel({ selectedDate, calendarDays, onDateChange }) {
  return (
    <Card className="w-full self-start rounded-xl border bg-white shadow-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:w-[380px] lg:overflow-y-auto lg:rounded-3xl lg:overscroll-contain xl:w-[390px]">
      <CardContent className="p-2 lg:p-5">
        <div className="mb-1 flex items-center justify-between gap-1.5 lg:mb-4 lg:gap-3">
          <button onClick={() => onDateChange(shiftMonth(selectedDate, -1))} className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] hover:bg-[#F8ECEB] hover:text-[#96342F] lg:h-10 lg:w-10" aria-label="เดือนก่อนหน้า">
            <ArrowLeft size={13} />
          </button>
          <div className="text-center">
            <p className="text-[8px] font-black uppercase tracking-[0.12em] text-[#96342F] lg:text-xs lg:tracking-[0.18em]">Calendar</p>
            <h3 className="text-sm font-black lg:text-2xl">{formatThaiMonth(selectedDate)}</h3>
          </div>
          <button onClick={() => onDateChange(shiftMonth(selectedDate, 1))} className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] hover:bg-[#F8ECEB] hover:text-[#96342F] lg:h-10 lg:w-10" aria-label="เดือนถัดไป">
            <ArrowRight size={13} />
          </button>
        </div>
        <Button onClick={() => onDateChange(formatDateKey(new Date()))} variant="outline" className="mb-1 h-7 w-full rounded-md border-[#96342F] text-[10px] font-black text-[#96342F] hover:bg-[#F8ECEB] lg:mb-4 lg:h-11 lg:rounded-2xl lg:text-sm">
          <CalendarDays size={12} className="mr-1 lg:mr-2 lg:h-[17px] lg:w-[17px]" />วันนี้
        </Button>
        <div className="grid grid-cols-7 gap-0.5 text-center text-[8px] font-black text-[#777] lg:gap-2 lg:text-xs">
          {WEEK_DAYS.map((day) => <div key={day} className="py-px lg:py-2">{day}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-0.5 lg:gap-2">
          {calendarDays.map((day, index) => day ? (
            <button key={day.key} onClick={() => onDateChange(day.key)} className={`relative min-h-8 rounded-md border px-1 py-0.5 text-left transition lg:min-h-[58px] lg:rounded-2xl lg:p-2 ${day.key === selectedDate ? "border-[#96342F] bg-[#F8ECEB] text-[#742622]" : day.summary ? "border-[#D9AAA6] bg-white text-[#222] hover:bg-[#FCF8F7]" : "border-[#ECECEC] bg-white text-[#999] hover:bg-[#F7F7F7]"}`}>
              <span className="text-[9px] font-black lg:text-sm">{day.day}</span>
              {day.isToday && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#2563EB] lg:right-2 lg:top-2 lg:h-2 lg:w-2" />}
              {day.summary && <span className="block rounded-full bg-[#96342F] px-0.5 text-center text-[7px] font-black leading-3 text-white lg:mt-2 lg:px-2 lg:py-0.5 lg:text-[10px]">{day.summary.count > 9 ? "9+" : day.summary.count} บิล</span>}
            </button>
          ) : <div key={`blank-${index}`} />)}
        </div>
      </CardContent>
    </Card>
  );
}

function OrderCard({ order, mergedBill, canManageMergedBills, synced, renderStatusBadge, renderSyncBadge, onRetry, onRequestPayment, onDelivered, onOpen, onPrint, onExport, onRequestDelete, receiptBusy }) {
  const customerName = order.customerName || "ลูกค้าทั่วไป";
  const sellerName = order.seller || "-";
  const mergedBillIsPaid = mergedBill?.paymentStatus === "paid";
  const mergedBillEditLocked = Boolean(mergedBill) && (mergedBillIsPaid || !canManageMergedBills);
  const deleteLocked = order.sheetSyncStatus === "pending" || Boolean(mergedBill);
  const payment = getOrderPaymentSummary(order);
  const timeLabel = getOrderTimeLabel(order);

  return (
    <Card className={`rounded-xl border bg-white shadow-sm lg:rounded-3xl ${order.sheetSyncStatus === "failed" ? "border-[#D9AAA6]" : ""}`}>
      <CardContent className="p-2 lg:p-5">
        <div className="mb-1.5 flex min-w-0 items-start justify-between gap-1.5 lg:mb-4 lg:gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-1 lg:gap-2"><h3 title={`${customerName} · ${sellerName}`} className="min-w-0 truncate text-xs font-black lg:text-xl">{customerName} · {sellerName}</h3><span className="shrink-0">{renderSyncBadge(order)}</span><MergedBillIndicator mergedBill={mergedBill} canManageMergedBills={canManageMergedBills} /></div>
            <p title={timeLabel ? `${order.orderId} · ${timeLabel}` : order.orderId} className="mt-px truncate text-[9px] leading-tight text-[#777] lg:mt-1 lg:text-sm">{order.orderId}{timeLabel ? ` · ${timeLabel}` : ""}</p>
          </div>
          <div className="flex shrink-0 items-start gap-1.5 lg:gap-2">
            <div className="text-right"><p className="text-sm font-black leading-tight text-[#96342F] lg:text-2xl">฿{order.total.toLocaleString()}</p>{renderStatusBadge(order.orderStatus, true)}</div>
            <button
              type="button"
              onClick={() => onRequestDelete(order)}
              disabled={deleteLocked}
              aria-label={`ลบบิล ${order.orderId}`}
              title={mergedBill ? "ยกเลิกการรวมก่อนลบบิลต้นทาง" : order.sheetSyncStatus === "pending" ? "รอให้บิลซิงก์เสร็จก่อนลบ" : `ลบบิล ${order.orderId}`}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F8ECEB] text-[#B94A43] transition hover:bg-[#F3DAD8] disabled:cursor-not-allowed disabled:opacity-40 lg:h-9 lg:w-9 lg:rounded-xl"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
        <div className="mb-1.5 flex flex-wrap gap-1 lg:mb-4 lg:gap-2">{renderStatusBadge(order.paymentStatus, true)}{renderStatusBadge(order.deliveryStatus, true)}</div>
        {order.sheetSyncStatus === "pending" && <p className="mb-2 rounded-lg bg-[#EFF6FF] px-2 py-1.5 text-[10px] font-bold text-[#2563EB] lg:mb-3 lg:rounded-xl lg:px-3 lg:py-2 lg:text-xs">กำลังบันทึกบิลลง Google Sheets...</p>}
        {order.sheetSyncStatus === "failed" && <div className="mb-2 rounded-lg bg-[#F8ECEB] px-2 py-1.5 text-[10px] font-bold text-[#B94A43] lg:mb-3 lg:rounded-xl lg:px-3 lg:py-2 lg:text-xs"><p>บันทึกลง Google Sheets ไม่สำเร็จ: {order.sheetSyncError || "ไม่ทราบสาเหตุ"}</p><Button onClick={() => onRetry(order.orderId)} className="mt-2 h-7 rounded-lg bg-[#96342F] px-2 text-[10px] font-black hover:bg-[#742622] lg:h-9 lg:rounded-xl lg:px-3 lg:text-xs">ลองบันทึกอีกครั้ง</Button></div>}
        {(order.paymentStatus === "unpaid" || order.deliveryStatus === "pending") && <div className="mb-2 flex flex-wrap gap-1.5 sm:gap-2">
          {order.paymentStatus === "unpaid" && <Button onClick={() => onRequestPayment(order)} disabled={!synced || Boolean(mergedBill) || payment.outstandingAmount <= 0} title={mergedBill ? "สถานะชำระเงินควบคุมจากบิลรวม" : "รับชำระเงินเพิ่ม"} className="h-7 rounded-lg bg-[#B94A43] px-2 text-[10px] font-bold hover:bg-[#96342F] disabled:opacity-45 lg:h-10 lg:rounded-xl lg:px-3 lg:text-sm"><XCircle size={12} className="mr-1 lg:mr-1.5" />รับชำระ · ฿{payment.outstandingAmount.toLocaleString()}</Button>}
          {order.deliveryStatus === "pending" && <Button onClick={() => onDelivered(order.orderId)} disabled={!synced || mergedBillEditLocked} title={mergedBillEditLocked ? "บิลนี้ยังไม่อนุญาตให้แก้ไข" : "แตะเพื่อเปลี่ยนเป็นส่งแล้ว"} className="h-7 rounded-lg bg-[#F59E0B] px-2 text-[10px] font-bold hover:bg-[#D97706] disabled:opacity-45 lg:h-10 lg:rounded-xl lg:px-3 lg:text-sm"><Truck size={12} className="mr-1 lg:mr-1.5" />รอจัดส่ง</Button>}
        </div>}
        <div className="grid grid-cols-3 gap-1 sm:gap-2">
          <Button onClick={() => onOpen(order.orderId)} variant="outline" className="h-6 gap-1 whitespace-nowrap rounded-md px-1 text-[8px] font-black lg:h-10 lg:gap-2 lg:rounded-xl lg:px-3 lg:text-sm"><FileText size={11} />ดูบิล</Button>
          <Button onClick={() => onPrint(order)} variant="outline" className="h-6 gap-1 whitespace-nowrap rounded-md px-1 text-[8px] font-black lg:h-10 lg:gap-2 lg:rounded-xl lg:px-3 lg:text-sm"><Printer size={11} />พิมพ์</Button>
          <Button onClick={() => onExport(order)} disabled={receiptBusy} variant="outline" className="h-6 gap-1 whitespace-nowrap rounded-md px-1 text-[8px] font-black disabled:opacity-50 lg:h-10 lg:gap-2 lg:rounded-xl lg:px-3 lg:text-sm"><FileDown aria-hidden="true" size={11} className="shrink-0" />ดาวน์โหลด</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function DeleteOrderDialog({ order, deleting, error, onCancel, onConfirm }) {
  if (!order) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4 py-6" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="delete-order-title" className="w-full max-w-md rounded-2xl border bg-white p-5 shadow-2xl lg:rounded-3xl lg:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8ECEB] text-[#B94A43]"><Trash2 size={19} /></div>
          <div>
            <h3 id="delete-order-title" className="text-lg font-black lg:text-xl">ลบบิลถาวร?</h3>
            <p className="mt-1 text-sm text-[#777]">ข้อมูลบิลและรายการสินค้าจะถูกลบจาก Google Sheets และไม่สามารถกู้คืนได้</p>
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-[#F7F7F7] p-3 text-sm lg:rounded-2xl lg:p-4">
          <p className="font-black">{order.orderId}</p>
          <p className="mt-1 text-[#666]">{order.customerName || "ลูกค้าทั่วไป"} · ฿{Number(order.total || 0).toLocaleString()}</p>
        </div>
        {error && <p role="alert" className="mt-3 rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-sm font-bold text-[#B94A43]">{error}</p>}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button type="button" onClick={onCancel} disabled={deleting} variant="outline" className="h-11 rounded-xl font-black">ยกเลิก</Button>
          <Button type="button" onClick={onConfirm} disabled={deleting} className="h-11 rounded-xl bg-[#B94A43] font-black hover:bg-[#96342F] disabled:opacity-60">{deleting ? "กำลังลบ..." : "ลบบิลถาวร"}</Button>
        </div>
      </div>
    </div>
  );
}

function createEditableOrderLine(item) {
  const amount = String(item.amount ?? "");
  const price = String(item.price ?? "");
  const weight = Number(item.weight || 0) > 0 ? Number(item.weight).toFixed(3) : "";
  const drivers = amount && price ? ["amount", "price"] : weight && price ? ["weight", "price"] : [];
  return { amount, price, weight, drivers };
}

function updateEditableOrderLine(line, field, value) {
  const hasValue = String(value ?? "").trim() !== "";
  let drivers = getOrderLineDrivers(line).filter((driver) => driver !== field);
  if (hasValue) drivers = [...drivers, field].slice(-2);
  return { ...line, [field]: value, drivers };
}

function EditableOrderLineCard({ orderId, item, line, onChange, disabled }) {
  const calculated = calculateSalesOrderLine(line);
  const amountBeforeRounding = calculateOrderLine(line).amount;
  const drivers = getOrderLineDrivers(line);
  const amountDerived = drivers.length === 2 && !drivers.includes("amount");
  const priceDerived = drivers.length === 2 && !drivers.includes("price");
  const weightDerived = drivers.length === 2 && !drivers.includes("weight");
  const amountIsExpression = drivers.includes("amount") && hasArithmeticOperator(line.amount);
  const showAmountBeforeRounding = amountBeforeRounding > 0 && (
    amountDerived
    || amountIsExpression
    || Math.abs(amountBeforeRounding - calculated.amount) > Number.EPSILON
  );
  const inputClasses = "mt-0.5 h-8 rounded-lg border-[#DDD] px-2 text-[10px] font-black focus-visible:ring-[#96342F] sm:text-xs lg:h-9 lg:rounded-xl";
  const labelClasses = "text-[9px] font-black uppercase text-[#777] sm:text-[10px]";
  const footerClasses = "mt-0.5 block min-h-3 truncate text-[8px] font-bold";

  return (
    <div className="rounded-xl border border-[#ECECEC] p-2 sm:rounded-2xl sm:p-3">
      <p className="truncate text-xs font-black lg:text-base">{item.name}</p>
      <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:mt-2 sm:gap-2">
        <NumericExpressionInput
          id={`edit-order-amount-${orderId}-${item.productId}`}
          label="ราคารวม"
          value={amountDerived && calculated.amount > 0 ? formatInputNumber(calculated.amount, 0) : amountDerived ? "" : line.amount}
          derived={amountDerived}
          maximumFractionDigits={0}
          footer={showAmountBeforeRounding ? `ก่อนปัด ฿${formatInputNumber(amountBeforeRounding, 6)}` : amountDerived ? "คำนวณอัตโนมัติ" : amountIsExpression ? `รวม ${formatInputNumber(calculated.amount, 0)}` : ""}
          labelClassName={labelClasses}
          inputClassName={inputClasses}
          footerClassName={footerClasses}
          onChange={(value) => onChange("amount", value)}
          disabled={disabled}
        />
        <NumericExpressionInput
          id={`edit-order-price-${orderId}-${item.productId}`}
          label="ราคา/กก."
          value={priceDerived && calculated.price > 0 ? formatInputNumber(calculated.price, 2) : priceDerived ? "" : line.price}
          derived={priceDerived}
          footer={priceDerived ? "คำนวณอัตโนมัติ" : hasArithmeticOperator(line.price) ? `รวม ${formatInputNumber(calculated.price, 2)}` : ""}
          labelClassName={labelClasses}
          inputClassName={inputClasses}
          footerClassName={footerClasses}
          onChange={(value) => onChange("price", value)}
          disabled={disabled}
        />
        <NumericExpressionInput
          id={`edit-order-weight-${orderId}-${item.productId}`}
          label="น้ำหนัก"
          value={weightDerived && calculated.weight > 0 ? calculated.weight.toFixed(3) : weightDerived ? "" : line.weight}
          derived={weightDerived}
          maximumFractionDigits={3}
          limitFractionDigitsWhileTyping
          placeholder="0.000"
          footer={weightDerived ? "คำนวณอัตโนมัติ" : hasArithmeticOperator(line.weight) ? `รวม ${calculated.weight.toFixed(3)}` : ""}
          labelClassName={labelClasses}
          inputClassName={inputClasses}
          footerClassName={footerClasses}
          onChange={(value) => onChange("weight", value)}
          disabled={disabled}
        />
      </div>
    </div>
  );
}

function OrderDetailModal({ order, mergedBill, canManageMergedBills, synced, updating, syncError, receiptBusy, receiptError, renderStatusBadge, renderSyncBadge, onClose, onRetry, onUpdate, onPrint, onExport }) {
  const items = order.items || [];
  const [editLines, setEditLines] = useState(() => Object.fromEntries(
    items.map((item) => [item.productId, createEditableOrderLine(item)])
  ));
  const [lineError, setLineError] = useState("");
  const mergedBillIsPaid = mergedBill?.paymentStatus === "paid";
  const editLocked = Boolean(mergedBill) && (mergedBillIsPaid || !canManageMergedBills);
  const payment = getOrderPaymentSummary(order);
  const financialEditLocked = editLocked || order.paymentStatus === "paid" || payment.outstandingAmount <= 0;
  const calculatedItems = items.map((item) => {
    const calculated = calculateSalesOrderLine(editLines[item.productId]);
    return { ...item, amount: calculated.amount, price: calculated.price, weight: calculated.weight };
  });
  const subtotal = calculatedItems.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const { total } = getBillTotals(subtotal);
  const updateLine = (productId, field, value) => {
    setLineError("");
    setEditLines((current) => ({
      ...current,
      [productId]: updateEditableOrderLine(current[productId], field, value),
    }));
  };
  const submitUpdate = () => {
    if (calculatedItems.length === 0 || calculatedItems.some((item) => (
      !(item.amount > 0) || !(item.price > 0) || !(item.weight > 0)
    ))) {
      setLineError("กรุณากรอกยอดเงิน ราคา/กก. และน้ำหนักให้ครบ โดยใช้รูปแบบตัวเลขที่ถูกต้อง");
      return;
    }
    setLineError("");
    onUpdate(order.orderId, calculatedItems);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-2 pb-2 pt-12 sm:px-4 sm:pb-4 sm:pt-[68px] lg:pt-[88px]">
      <Card className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-xl border bg-white shadow-2xl lg:rounded-2xl">
        <CardContent className="min-h-0 overflow-y-auto p-3 overscroll-contain lg:p-4">
          <div className="mb-3 flex items-start justify-between gap-2 sm:gap-3">
            <div><p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#96342F] sm:text-[10px]">Saved Order</p><div className="mt-0.5 flex flex-wrap items-center gap-2"><h3 className="text-lg font-black sm:text-2xl">{order.orderId}</h3>{renderSyncBadge(order)}<MergedBillIndicator mergedBill={mergedBill} canManageMergedBills={canManageMergedBills} /></div><p className="mt-0.5 text-[10px] text-[#777] sm:text-xs">{order.customerName}{getOrderTimeLabel(order) ? ` · ${getOrderTimeLabel(order)}` : ""} · ผู้ขาย {order.seller}</p></div>
            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777]"><X size={15} /></button>
          </div>
          <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_250px] lg:gap-4">
            <div className="space-y-3">
              <div><h4 className="mb-2 text-sm font-black sm:text-lg">แก้ไขรายการสินค้า</h4>{financialEditLocked && !editLocked && <p className="mb-2 rounded-xl bg-[#FFF3D8] px-3 py-2 text-[11px] font-bold leading-tight text-[#A86500] lg:whitespace-nowrap xl:text-xs">บิลชำระครบแล้ว จึงล็อกรายการและยอดเงิน แต่ยังแก้ที่อยู่ หมายเหตุ และสถานะจัดส่งได้</p>}<div className="space-y-2">{items.map((item) => <EditableOrderLineCard key={item.productId} orderId={order.orderId} item={item} line={editLines[item.productId]} onChange={(field, value) => updateLine(item.productId, field, value)} disabled={financialEditLocked} />)}</div>{lineError && <p role="alert" className="mt-2 rounded-xl bg-[#F8ECEB] px-3 py-2 text-xs font-bold text-[#B94A43]">{lineError}</p>}</div>
              <div className="grid grid-cols-2 gap-2 lg:gap-3">
                <div><h4 className="mb-1.5 text-xs font-black sm:text-base">สถานะชำระเงิน</h4><div className="rounded-xl border border-[#ECECEC] p-3"><div>{renderStatusBadge(order.paymentStatus, true)}</div><p className="mt-2 text-[10px] text-[#777]">สถานะคำนวณจากยอดค้างอัตโนมัติ</p>{payment.paymentAware && <p className="mt-1 text-xs font-black text-[#A86500]">ค้าง ฿{payment.outstandingAmount.toLocaleString()}</p>}</div></div>
                <div><h4 className="mb-1.5 text-xs font-black sm:text-base">สถานะจัดส่ง</h4><div className="grid gap-1.5 lg:gap-2">{[["pickup", "รับเอง"], ["pending", "รอจัดส่ง"], ["delivered", "ส่งแล้ว"]].map(([value, label]) => <label key={value} className="flex cursor-pointer items-center justify-between rounded-lg border border-[#ECECEC] p-2 text-[10px] font-black lg:rounded-xl lg:p-3 lg:text-sm"><span>{label}</span><input name={`edit-delivery-${order.orderId}`} type="radio" defaultChecked={order.deliveryStatus === value} value={value} disabled={editLocked} /></label>)}</div></div>
              </div>
              <div className="space-y-2"><textarea id={`edit-delivery-address-${order.orderId}`} defaultValue={order.deliveryAddress || ""} disabled={editLocked} placeholder="ที่อยู่จัดส่ง / หมายเหตุการส่ง" className="min-h-[58px] w-full rounded-lg border border-[#DDD] p-2 text-xs outline-none focus:ring-2 focus:ring-[#96342F] disabled:bg-[#F3F3F3] disabled:text-[#777] lg:min-h-16 lg:rounded-xl lg:p-3 lg:text-sm" /><textarea id={`edit-order-note-${order.orderId}`} defaultValue={order.note || ""} disabled={editLocked} placeholder="หมายเหตุในบิล" className="min-h-[58px] w-full rounded-lg border border-[#DDD] p-2 text-xs outline-none focus:ring-2 focus:ring-[#96342F] disabled:bg-[#F3F3F3] disabled:text-[#777] lg:min-h-16 lg:rounded-xl lg:p-3 lg:text-sm" /></div>
            </div>
            <aside className="self-start rounded-xl bg-[#F7F7F7] p-3 lg:sticky lg:top-0 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:rounded-2xl">
              <h4 className="text-sm font-black sm:text-lg">สรุปบิลเดิม</h4><div className="mt-2 grid grid-cols-2 gap-2 sm:mt-3 sm:block sm:space-y-2"><InfoBox label="ลูกค้า" value={order.customerName} compact /><InfoBox label="ที่อยู่จัดส่ง" value={order.deliveryAddress || "-"} compact /><div className="rounded-lg bg-white p-2 sm:rounded-xl sm:p-3"><p className="text-[9px] text-[#777] sm:text-xs">ยอดรวมเดิม</p><p className="text-lg font-black text-[#96342F] sm:text-2xl">฿{order.total.toLocaleString()}</p></div><div className="rounded-lg bg-white p-2 sm:rounded-xl sm:p-3"><p className="text-[9px] text-[#777] sm:text-xs">ยอดรวมจากรายการปัจจุบัน</p><p className="text-base font-black sm:text-xl">฿{total.toLocaleString()}</p><p className="mt-1 text-[10px] font-bold text-[#777]">รวมจากราคารายการที่ปัดแล้ว</p></div><div className="col-span-2 flex flex-wrap gap-1.5 sm:gap-2">{renderStatusBadge(order.paymentStatus, true)}{renderStatusBadge(order.deliveryStatus, true)}</div></div>
              {!synced && <p className="mt-3 rounded-xl bg-[#EFF6FF] px-3 py-2 text-xs font-bold text-[#2563EB]">บิลนี้ยังไม่ซิงก์สำเร็จ แก้ไขได้หลังบันทึกลง Google Sheets แล้ว</p>}
              <div className="mt-3 grid gap-2">
                {order.sheetSyncStatus === "failed" && <Button onClick={() => onRetry(order.orderId)} className="h-9 rounded-lg bg-[#96342F] text-xs font-black hover:bg-[#742622] lg:h-10 lg:rounded-xl lg:text-sm">ลองบันทึกลงชีทอีกครั้ง</Button>}
                <Button onClick={submitUpdate} disabled={updating || !synced || editLocked} className="h-9 rounded-lg bg-[#96342F] text-xs font-black hover:bg-[#742622] disabled:opacity-60 lg:h-10 lg:rounded-xl lg:text-sm">{editLocked ? "ไม่สามารถแก้ไขได้" : updating ? "กำลังบันทึกลงชีท..." : "บันทึกแก้ไขบิล"}</Button>
                {syncError && <p className="rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-sm font-bold text-[#B94A43]">บันทึกไม่สำเร็จ: {syncError}</p>}
                <div className="grid grid-cols-2 gap-2"><Button onClick={() => onPrint(order)} variant="outline" className="h-9 rounded-lg px-2 text-xs font-black lg:h-10 lg:rounded-xl lg:text-sm"><Printer size={16} className="mr-1.5" />พิมพ์</Button><Button onClick={() => onExport(order)} disabled={receiptBusy} variant="outline" className="h-9 rounded-lg px-2 text-xs font-black disabled:opacity-50 lg:h-10 lg:rounded-xl lg:text-sm"><FileDown aria-hidden="true" size={16} className="mr-1.5 shrink-0" />ดาวน์โหลด</Button></div>
                {receiptError && <p className="rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-xs font-bold text-[#B94A43]">PDF: {receiptError}</p>}
                <Button onClick={onClose} variant="outline" className="h-9 rounded-lg text-xs font-black lg:h-10 lg:rounded-xl lg:text-sm">ปิด</Button>
              </div>
            </aside>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function OrdersPage({ appShellProps, calendar, list, receipt, actions, renderStatusBadge, renderSyncBadge, isOrderSynced }) {
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [paymentTarget, setPaymentTarget] = useState(null);
  const viewingOrder = list.selectedViewOrderId ? list.orders.find((order) => order.orderId === list.selectedViewOrderId) : null;
  const currentPaymentTarget = paymentTarget
    ? list.orders.find((order) => String(order.orderId) === String(paymentTarget.orderId))
    : null;
  useEffect(() => {
    if (paymentTarget && currentPaymentTarget && currentPaymentTarget.updatedAt !== paymentTarget.updatedAt) {
      setPaymentTarget(currentPaymentTarget);
    }
  }, [currentPaymentTarget, paymentTarget]);
  function requestDelete(order) {
    if (order.sheetSyncStatus === "pending") return;
    setDeleteTarget(order);
    setDeleteError("");
  }
  function cancelDelete() {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteError("");
  }
  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await actions.deleteOrder(deleteTarget.orderId);
      setDeleteTarget(null);
    } catch (error) {
      if (error?.code === "ORDER_CONFLICT") {
        setDeleteError("บิลนี้ถูกแก้ไขจากอุปกรณ์อื่น กรุณารีเฟรชข้อมูลก่อนลบอีกครั้ง");
      } else if (error?.code === "UNKNOWN_ACTION") {
        setDeleteError("Google Apps Script ยังเป็นเวอร์ชันเก่า กรุณา Deploy Code.gs เวอร์ชันล่าสุดก่อนลบบิล");
      } else {
        setDeleteError(error?.message || "ลบบิลไม่สำเร็จ กรุณาลองใหม่");
      }
    } finally {
      setDeleting(false);
    }
  }
  return (
    <AppShell {...appShellProps}>
      <div className="mb-2 flex flex-col gap-2 lg:mb-6 lg:gap-4 md:flex-row md:items-center md:justify-between"><PageTitle title="รายการติดตามบิล" subtitle={`ดูรายการของ ${formatThaiDate(calendar.selectedDate)}`} compact dense /><Button onClick={actions.goToFreshSale} variant="outline" className="h-8 rounded-lg border-[#96342F] px-2.5 text-[11px] font-black text-[#96342F] hover:bg-[#F8ECEB] lg:h-12 lg:rounded-2xl lg:px-5 lg:text-sm"><ArrowLeft size={14} className="mr-1.5" />กลับไปเลือกรายการ</Button></div>
      {receipt.surface}
      {receipt.error && <p className="mb-3 rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-xs font-bold text-[#B94A43] lg:rounded-2xl lg:px-4 lg:py-3 lg:text-sm">PDF: {receipt.error}</p>}
      <div className="grid min-w-0 items-start gap-2 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[390px_minmax(0,1fr)]">
        <CalendarPanel selectedDate={calendar.selectedDate} calendarDays={calendar.days} onDateChange={calendar.onDateChange} />
        <div className="min-w-0 space-y-2 lg:space-y-5">
          <div className="grid grid-cols-4 gap-1.5 lg:gap-3"><InfoBox label="จำนวนบิล" value={`${calendar.summary.count} บิล`} compact /><InfoBox label="ยอดรวม" value={`฿${calendar.summary.total.toLocaleString()}`} compact /><InfoBox label="ยังไม่จ่าย" value={`${calendar.summary.unpaid} บิล`} compact /><InfoBox label="รอจัดส่ง" value={`${calendar.summary.pending} บิล`} compact /></div>
          <OrderFilters list={list} />
          {list.filteredOrders.length === 0 ? <Card className="rounded-xl border border-dashed bg-white shadow-sm lg:rounded-3xl"><CardContent className="p-5 text-center lg:p-10"><CalendarDays className="mx-auto mb-2 h-5 w-5 text-[#96342F] lg:h-[34px] lg:w-[34px]" /><h3 className="text-sm font-black lg:text-xl">ไม่มีบิลในวันที่เลือก</h3><p className="mt-1 text-[11px] text-[#777] lg:text-sm">ลองเลือกวันอื่น หรือปรับตัวกรองและคำค้นหา</p></CardContent></Card> : <div className="grid gap-2 lg:grid-cols-2 lg:gap-4">{list.filteredOrders.map((order) => <OrderCard key={order.syncClientId || order.orderId} order={order} mergedBill={list.activeMergedBillsByOrderId.get(String(order.orderId))} canManageMergedBills={list.canManageMergedBills} synced={isOrderSynced(order)} renderStatusBadge={renderStatusBadge} renderSyncBadge={renderSyncBadge} onRetry={actions.retrySync} onRequestPayment={setPaymentTarget} onDelivered={actions.markDelivered} onOpen={actions.openOrder} onPrint={receipt.print} onExport={receipt.exportPdf} onRequestDelete={requestDelete} receiptBusy={receipt.busy} />)}</div>}
        </div>
      </div>
      {viewingOrder && <OrderDetailModal order={viewingOrder} mergedBill={list.activeMergedBillsByOrderId.get(String(viewingOrder.orderId))} canManageMergedBills={list.canManageMergedBills} synced={isOrderSynced(viewingOrder)} updating={list.updatingOrderId === viewingOrder.orderId} syncError={list.syncError} receiptBusy={receipt.busy} receiptError={receipt.error} renderStatusBadge={renderStatusBadge} renderSyncBadge={renderSyncBadge} onClose={actions.closeOrder} onRetry={actions.retrySync} onUpdate={actions.updateOrder} onPrint={receipt.print} onExport={receipt.exportPdf} />}
      <DeleteOrderDialog order={deleteTarget} deleting={deleting} error={deleteError} onCancel={cancelDelete} onConfirm={confirmDelete} />
      <OrderPaymentDialog order={paymentTarget} onClose={() => setPaymentTarget(null)} onSubmit={actions.recordPayment} />
    </AppShell>
  );
}
