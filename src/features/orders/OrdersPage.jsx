import {
  ArrowLeft,
  CalendarDays,
  FileDown,
  FileText,
  LayoutGrid,
  Link2,
  LockKeyhole,
  Printer,
  Search,
  Table2,
  Truck,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import "./OrdersPage.css";
import { AppShell, InfoBox, PageTitle } from "@/components/pos/common";
import CalendarPanel from "@/components/pos/CalendarPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  calculateOrderLine,
  calculateSalesOrderLine,
  formatInputNumber,
  formatThaiDate,
  getBillTotals,
  getOrderLineDrivers,
  getOrderTimeLabel,
  hasArithmeticOperator,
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
import OrdersTable from "@/features/orders/OrdersTable";
import { buildHardDeleteImpact } from "@/features/orders/hardDeleteOrder";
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

export function OrderCard({ order, mergedBill, mergedBills, canManageMergedBills, canHardDeleteOrders, synced, renderStatusBadge, renderSyncBadge, onRetry, onRequestPayment, onDelivered, onOpen, onPrint, onExport, onRequestDelete, receiptBusy }) {
  const customerName = order.customerName || "ลูกค้าทั่วไป";
  const sellerName = order.seller || "-";
  const mergedBillIsPaid = mergedBill?.paymentStatus === "paid";
  const mergedBillEditLocked = Boolean(mergedBill) && (mergedBillIsPaid || !canManageMergedBills);
  const linkedMergedBills = buildHardDeleteImpact(order.orderId, mergedBills).expectedMergedBills;
  const deleteLocked = order.sheetSyncStatus === "pending" || (linkedMergedBills.length > 0 && !canHardDeleteOrders);
  const payment = getOrderPaymentSummary(order);
  const timeLabel = getOrderTimeLabel(order);

  return (
    <Card className={`order-track-card shadow-sm ${order.sheetSyncStatus === "failed" ? "border-[#D9AAA6]" : ""}`}>
      <CardContent className="order-track-card__layout">
        <div className="order-track-card__header">
          <div className="flex min-w-0 items-center gap-1"><h3 title={`${customerName} · ${sellerName}`} className="min-w-0 truncate text-sm font-black lg:text-base">{customerName} · {sellerName}</h3><span className="shrink-0">{renderSyncBadge(order)}</span><MergedBillIndicator mergedBill={mergedBill} canManageMergedBills={canManageMergedBills} /></div>
            <button
              type="button"
              onClick={() => onRequestDelete(order)}
              disabled={deleteLocked}
              aria-label={`ลบบิล ${order.orderId}`}
              title={order.sheetSyncStatus === "pending" ? "รอให้บิลซิงก์เสร็จก่อนลบ" : linkedMergedBills.length > 0 && !canHardDeleteOrders ? "บิลนี้มีประวัติบิลรวม ต้องใช้สิทธิ์ Admin เพื่อลบถาวร" : `ลบบิล ${order.orderId}`}
              className="order-track-card__delete bg-[#F8ECEB] text-[#B94A43] transition hover:bg-[#F3DAD8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={15} />
            </button>
          <div className="order-track-card__document">
            <p title={timeLabel ? `${order.orderId} · ${timeLabel}` : order.orderId} className="min-w-0 truncate text-[10px] text-[#777]">{order.orderId}{timeLabel ? ` · ${timeLabel}` : ""}</p>
            <p className="order-track-card__total">฿{order.total.toLocaleString()}</p>
          </div>
        </div>
        <div className="order-track-card__badges">{renderStatusBadge(order.paymentStatus, true)}{renderStatusBadge(order.deliveryStatus, true)}<span className="ml-auto">{renderStatusBadge(order.orderStatus, true)}</span></div>
        <div className="order-track-card__actions">
          {order.sheetSyncStatus === "pending" ? <p role="status" className="order-track-card__sync-message text-[#2563EB]">กำลังบันทึกบิล...</p>
            : order.sheetSyncStatus === "failed" ? <><p role="alert" tabIndex={0} aria-label="รายละเอียดการบันทึกบิลไม่สำเร็จ" className="order-track-card__error">บันทึกบิลไม่สำเร็จ: {order.sheetSyncError || "ไม่ทราบสาเหตุ"}</p><Button onClick={() => onRetry(order.orderId)} className="order-track-card__retry" aria-label={`ลองบันทึกบิล ${order.orderId} อีกครั้ง`}>ลองใหม่</Button></>
            : <>{order.paymentStatus === "unpaid" && <Button onClick={() => onRequestPayment(order)} disabled={!synced || Boolean(mergedBill) || payment.outstandingAmount <= 0} title={mergedBill ? "สถานะชำระเงินควบคุมจากบิลรวม" : `รับชำระ ฿${payment.outstandingAmount.toLocaleString()}`} className="order-track-card__payment bg-[#B94A43] hover:bg-[#96342F] disabled:opacity-45"><XCircle size={13} /><span className="min-w-0 truncate">รับชำระ ฿{payment.outstandingAmount.toLocaleString()}</span></Button>}{order.deliveryStatus === "pending" && <Button onClick={() => onDelivered(order.orderId)} disabled={!synced || mergedBillEditLocked} title={mergedBillEditLocked ? "บิลนี้ยังไม่อนุญาตให้แก้ไข" : "แตะเพื่อเปลี่ยนเป็นส่งแล้ว"} className="order-track-card__delivery bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-45"><Truck size={13} />รอจัดส่ง</Button>}</>}
        </div>
        <div className="order-track-card__footer">
          <Button onClick={() => onOpen(order.orderId)} variant="outline"><FileText size={13} />ดูบิล</Button>
          <Button onClick={() => onPrint(order)} variant="outline"><Printer size={13} />พิมพ์</Button>
          <Button onClick={() => onExport(order)} disabled={receiptBusy} variant="outline"><FileDown aria-hidden="true" size={13} />ดาวน์โหลด</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function DeleteOrderDialog({ order, canHardDeleteOrders, deleting, error, onCancel, onConfirm }) {
  if (!order) return null;
  const linkedMergedBillIds = order.deleteImpact?.expectedMergedBills.map((bill) => bill.mergedBillId) || [];
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4 py-6" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="delete-order-title" className="max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border bg-white p-5 shadow-2xl lg:rounded-3xl lg:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8ECEB] text-[#B94A43]"><Trash2 size={19} /></div>
          <div>
            <h3 id="delete-order-title" className="text-lg font-black lg:text-xl">ลบบิลถาวร?</h3>
            <p className="mt-1 text-sm text-[#777]">{canHardDeleteOrders ? "ข้อมูลบิล รายการสินค้า และประวัติการชำระเงินจะถูกลบถาวรและไม่สามารถกู้คืนได้" : "ข้อมูลบิลและรายการสินค้าจะถูกลบถาวรและไม่สามารถกู้คืนได้"}</p>
          </div>
        </div>
        {linkedMergedBillIds.length > 0 && <div className="mt-3 rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] p-3 text-sm text-[#96342F]" role="alert">
          <p className="font-black">การลบนี้จะลบบิลรวมทั้งฉบับและประวัติการชำระเงินของบิลรวมถาวรด้วย</p>
          <p className="mt-1 break-words">บิลรวมที่ถูกลบ: {linkedMergedBillIds.join(", ")}</p>
          <p className="mt-1">บิลต้นทางอื่นยังอยู่ แต่ยอดชำระจากบิลรวมจะถูกย้อนกลับ</p>
        </div>}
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
              {!synced && <p className="mt-3 rounded-xl bg-[#EFF6FF] px-3 py-2 text-xs font-bold text-[#2563EB]">บิลนี้ยังบันทึกไม่สำเร็จ แก้ไขได้หลังบันทึกแล้ว</p>}
              <div className="mt-3 grid gap-2">
                {order.sheetSyncStatus === "failed" && <Button onClick={() => onRetry(order.orderId)} className="h-9 rounded-lg bg-[#96342F] text-xs font-black hover:bg-[#742622] lg:h-10 lg:rounded-xl lg:text-sm">ลองบันทึกอีกครั้ง</Button>}
                <Button onClick={submitUpdate} disabled={updating || !synced || editLocked} className="h-9 rounded-lg bg-[#96342F] text-xs font-black hover:bg-[#742622] disabled:opacity-60 lg:h-10 lg:rounded-xl lg:text-sm">{editLocked ? "ไม่สามารถแก้ไขได้" : updating ? "กำลังบันทึก..." : "บันทึกแก้ไขบิล"}</Button>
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
  const [viewMode, setViewMode] = useState("table");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteNotice, setDeleteNotice] = useState(null);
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
    if (deleting || order.sheetSyncStatus === "pending") return;
    const deleteImpact = buildHardDeleteImpact(order.orderId, list.mergedBills);
    if (deleteImpact.expectedMergedBills.length > 0 && !list.canHardDeleteOrders) return;
    setDeleteTarget({ ...order, deleteImpact });
    setDeleteError("");
    setDeleteNotice(null);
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
      await actions.deleteOrder(deleteTarget.orderId, deleteTarget);
      setDeleteTarget(null);
      setDeleteNotice({ kind: "success", message: `ลบบิล ${deleteTarget.orderId} ถาวรแล้ว` });
    } catch (error) {
      if (error?.code === "DELETE_IMPACT_CHANGED") {
        setDeleteTarget(null);
        setDeleteNotice({ kind: "error", message: "ข้อมูลบิลหรือบิลรวมเปลี่ยนไป ระบบพยายามโหลดข้อมูลล่าสุดแล้ว กรุณาตรวจสอบผลกระทบก่อนลบอีกครั้ง" });
      } else if (error?.code === "ORDER_CONFLICT") {
        setDeleteError("บิลนี้ถูกแก้ไขจากอุปกรณ์อื่น กรุณารีเฟรชข้อมูลก่อนลบอีกครั้ง");
      } else if (error?.code === "FORBIDDEN") {
        setDeleteError("บัญชีนี้ไม่มีสิทธิ์ลบบิลดังกล่าว");
      } else if (error?.code === "UNKNOWN_ACTION") {
        setDeleteError("ระบบข้อมูลยังไม่รองรับการลบบิล กรุณาติดต่อผู้ดูแลระบบ");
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
      {deleteNotice && <p role={deleteNotice.kind === "error" ? "alert" : "status"} className={`mb-3 rounded-xl border px-3 py-2 text-sm font-bold ${deleteNotice.kind === "error" ? "border-[#D9AAA6] bg-[#F8ECEB] text-[#B94A43]" : "border-[#BBE2C8] bg-[#ECFDF5] text-[#16803C]"}`}>{deleteNotice.message}</p>}
      <div className={`orders-tracking-layout orders-tracking-layout--${viewMode}`}>
        <CalendarPanel selectedDate={calendar.selectedDate} calendarDays={calendar.days} onDateChange={calendar.onDateChange} />
        <div className="orders-tracking-layout__controls min-w-0 space-y-2 lg:space-y-5">
          <div className="grid grid-cols-4 gap-1.5 lg:gap-3"><InfoBox label="จำนวนบิล" value={`${calendar.summary.count} บิล`} compact /><InfoBox label="ยอดรวม" value={`฿${calendar.summary.total.toLocaleString()}`} compact /><InfoBox label="ยังไม่จ่าย" value={`${calendar.summary.unpaid} บิล`} compact /><InfoBox label="รอจัดส่ง" value={`${calendar.summary.pending} บิล`} compact /></div>
          <OrderFilters list={list} />
        </div>
        <div className="orders-tracking-layout__results min-w-0 space-y-3">
          <div className="orders-results-toolbar">
            <div><h3 className="text-sm font-black">รายการบิล</h3><p className="text-[11px] text-[#777]" aria-live="polite">พบ {list.filteredOrders.length.toLocaleString()} บิล</p></div>
            <div className="orders-view-switch" role="group" aria-label="รูปแบบแสดงรายการบิล">
              <button type="button" aria-pressed={viewMode === "table"} onClick={() => setViewMode("table")}><Table2 size={15} aria-hidden="true" />ตาราง</button>
              <button type="button" aria-pressed={viewMode === "cards"} onClick={() => setViewMode("cards")}><LayoutGrid size={15} aria-hidden="true" />การ์ด</button>
            </div>
          </div>
          {list.filteredOrders.length === 0 ? <Card className="rounded-xl border border-dashed bg-white shadow-sm lg:rounded-3xl"><CardContent className="p-5 text-center lg:p-10"><CalendarDays className="mx-auto mb-2 h-5 w-5 text-[#96342F] lg:h-[34px] lg:w-[34px]" /><h3 className="text-sm font-black lg:text-xl">ไม่มีบิลในวันที่เลือก</h3><p className="mt-1 text-[11px] text-[#777] lg:text-sm">ลองเลือกวันอื่น หรือปรับตัวกรองและคำค้นหา</p></CardContent></Card> : viewMode === "table" ? (
            <OrdersTable orders={list.filteredOrders} activeMergedBillsByOrderId={list.activeMergedBillsByOrderId} mergedBills={list.mergedBills} canManageMergedBills={list.canManageMergedBills} canHardDeleteOrders={list.canHardDeleteOrders} isOrderSynced={isOrderSynced} renderStatusBadge={renderStatusBadge} renderSyncBadge={renderSyncBadge} onRetry={actions.retrySync} onRequestPayment={setPaymentTarget} onDelivered={actions.markDelivered} onOpen={actions.openOrder} onPrint={receipt.print} onExport={receipt.exportPdf} onRequestDelete={requestDelete} receiptBusy={receipt.busy} />
          ) : <div className="grid gap-2 lg:grid-cols-2 lg:gap-4">{list.filteredOrders.map((order) => <OrderCard key={order.syncClientId || order.orderId} order={order} mergedBill={list.activeMergedBillsByOrderId.get(String(order.orderId))} mergedBills={list.mergedBills} canManageMergedBills={list.canManageMergedBills} canHardDeleteOrders={list.canHardDeleteOrders} synced={isOrderSynced(order)} renderStatusBadge={renderStatusBadge} renderSyncBadge={renderSyncBadge} onRetry={actions.retrySync} onRequestPayment={setPaymentTarget} onDelivered={actions.markDelivered} onOpen={actions.openOrder} onPrint={receipt.print} onExport={receipt.exportPdf} onRequestDelete={requestDelete} receiptBusy={receipt.busy} />)}</div>}
        </div>
      </div>
      {viewingOrder && <OrderDetailModal order={viewingOrder} mergedBill={list.activeMergedBillsByOrderId.get(String(viewingOrder.orderId))} canManageMergedBills={list.canManageMergedBills} synced={isOrderSynced(viewingOrder)} updating={list.updatingOrderId === viewingOrder.orderId} syncError={list.syncError} receiptBusy={receipt.busy} receiptError={receipt.error} renderStatusBadge={renderStatusBadge} renderSyncBadge={renderSyncBadge} onClose={actions.closeOrder} onRetry={actions.retrySync} onUpdate={actions.updateOrder} onPrint={receipt.print} onExport={receipt.exportPdf} />}
      <DeleteOrderDialog order={deleteTarget} canHardDeleteOrders={list.canHardDeleteOrders} deleting={deleting} error={deleteError} onCancel={cancelDelete} onConfirm={confirmDelete} />
      <OrderPaymentDialog order={paymentTarget} onClose={() => setPaymentTarget(null)} onSubmit={actions.recordPayment} />
    </AppShell>
  );
}
