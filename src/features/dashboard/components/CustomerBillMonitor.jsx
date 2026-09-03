import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, FileDown, FilePlus2, Files, FileText, FolderOpen, Printer, RotateCcw, UsersRound, X } from "lucide-react";
import { CardBlock } from "@/components/pos/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatThaiDate, getOrderDateKey, getOrderTimeLabel } from "@/domain/pos";
import { eligibleOrdersForMerge } from "@/features/merged-bills/mergedBills";
import { buildCustomerBillMonitor } from "@/features/dashboard/customerBillMonitor";
import DashboardScrollArea from "@/features/dashboard/components/DashboardScrollArea";

function CategoryGrid({ categories, onSelect }) {
  return <div className="grid gap-2 sm:grid-cols-2 lg:gap-3">{categories.map((item) => <button key={item.key} type="button" onClick={() => onSelect(item.key)} className="group min-w-0 rounded-xl border border-[#ECECEC] bg-white p-3 text-left transition hover:border-[#D9AAA6] hover:bg-[#FCF8F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F]"><div className="flex justify-between"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F8ECEB] text-[#96342F]"><FolderOpen size={18} /></span><ChevronRight size={18} className="text-[#AAA]" /></div><b className="mt-2 block truncate text-sm" title={item.label}>{item.label}</b><p className="mt-1 text-[10px] font-bold text-[#777]">{item.customerCount} ลูกค้า · {item.billCount} บิล</p></button>)}</div>;
}

function CustomerGrid({ customers, onSelect }) {
  return <div className="grid gap-2 sm:grid-cols-2 lg:gap-3">{customers.map((item) => <button key={item.key} type="button" onClick={() => onSelect(item.key)} className="group min-w-0 rounded-xl border border-[#ECECEC] bg-white p-3 text-left transition hover:border-[#D9AAA6] hover:bg-[#FCF8F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F]"><div className="flex justify-between"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F8ECEB] text-[#96342F]"><UsersRound size={18} /></span><ChevronRight size={18} className="text-[#AAA]" /></div><b className="mt-2 block truncate text-sm" title={item.name}>{item.name}</b><p className="mt-1 truncate text-[10px] font-bold text-[#96342F]">{item.synthetic ? "ลูกค้าเก่าที่ไม่อยู่ในโปรไฟล์" : item.categoryLabel}</p><p className="mt-1 text-[10px] text-[#777]">{item.billCount} บิล</p></button>)}</div>;
}

function OrderCard({ order, customerName, renderStatusBadge, onOpen, selectable, checked, onToggle }) {
  const timeLabel = getOrderTimeLabel(order);
  return <Card className="rounded-lg border bg-white shadow-sm"><CardContent className="p-2.5"><div className="flex items-start gap-1.5">{selectable && <input aria-label={`เลือก ${order.orderId} เพื่อรวมบิล`} type="checkbox" checked={checked} onChange={() => onToggle(order)} className="mt-0.5 h-4 w-4 accent-[#96342F]" />}<div className="min-w-0 flex-1"><h4 className="truncate text-xs font-black">{customerName} · {order.seller || "-"}</h4><p className="mt-px truncate text-[9px] text-[#777]">{order.orderId} · {timeLabel || formatThaiDate(getOrderDateKey(order))}</p></div><div className="shrink-0 text-right"><p className="text-sm font-black text-[#96342F]">฿{Number(order.total || 0).toLocaleString()}</p>{renderStatusBadge(order.orderStatus, true)}</div></div><div className="mt-1.5 flex flex-wrap gap-1">{renderStatusBadge(order.paymentStatus, true)}{renderStatusBadge(order.deliveryStatus, true)}</div><Button type="button" onClick={() => onOpen(order)} variant="outline" className="mt-2 h-8 w-full rounded-lg px-2 text-[10px] font-black"><FileText size={13} className="mr-1.5" />ดูบิล</Button></CardContent></Card>;
}

function MergedCard({ bill, canManage, onOpen, onPrint, onExportPdf, onMarkPaid, onRequestReversePayment, onCancel, busy }) {
  return (
    <Card className="overflow-hidden rounded-lg border border-[#E3C2BF] border-l-4 border-l-[#96342F] bg-white shadow-sm">
      <CardContent className="p-2.5">
        <div className="flex items-start justify-between gap-2 rounded-lg bg-[#FCF8F7] p-2">
          <div className="flex min-w-0 items-start gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#96342F] text-white">
              <Files aria-hidden="true" className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <span className="inline-flex rounded-full bg-[#EFD4D1] px-2 py-0.5 text-[8px] font-black text-[#742622]">บิลรวม</span>
              <h4 className="mt-0.5 truncate text-xs font-black text-[#742622]">{bill.mergedBillId}</h4>
              <p className="mt-px text-[9px] text-[#777]">รวมจาก {bill.lines.length} บิล</p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-sm font-black text-[#96342F]">฿{Number(bill.total || 0).toLocaleString()}</p>
            <span className="inline-flex rounded-full bg-[#FFF3D8] px-2 py-0.5 text-[9px] font-black text-[#A86500]">{bill.paymentStatus === "paid" ? "จ่ายแล้ว" : "ยังไม่จ่าย"}</span>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1">
          <Button type="button" variant="outline" onClick={() => onOpen(bill)} className="h-8 min-w-0 gap-1 px-1 text-[9px]"><FileText aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /><span className="whitespace-nowrap">ดู</span></Button>
          <Button type="button" variant="outline" onClick={() => onPrint(bill)} className="h-8 min-w-0 gap-1 px-1 text-[9px]"><Printer aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /><span className="whitespace-nowrap">พิมพ์</span></Button>
          <Button type="button" disabled={busy} variant="outline" onClick={() => onExportPdf(bill)} className="h-8 min-w-0 gap-1 px-1 text-[9px]"><FileDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /><span className="whitespace-nowrap">PDF</span></Button>
        </div>
        {canManage && (bill.paymentStatus === "unpaid" ? (
          <div className="mt-1 grid grid-cols-2 gap-1">
            <Button type="button" disabled={busy} onClick={() => onMarkPaid(bill)} className="h-8 min-w-0 whitespace-nowrap bg-[#96342F] px-1 text-[9px] hover:bg-[#742622]">ชำระบิลรวม</Button>
            <Button type="button" disabled={busy} variant="outline" onClick={() => onCancel(bill)} className="h-8 min-w-0 whitespace-nowrap px-1 text-[9px]">ยกเลิกการรวม</Button>
          </div>
        ) : (
          <Button type="button" disabled={busy} variant="outline" onClick={() => onRequestReversePayment(bill)} className="mt-1 h-8 w-full whitespace-nowrap border-[#D9AAA6] px-1 text-[9px] text-[#96342F]"><RotateCcw aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />ยกเลิกการชำระ</Button>
        ))}
      </CardContent>
    </Card>
  );
}

function ReversePaymentDialog({ bill, busy, error, onCancel, onConfirm }) {
  if (!bill) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 px-4 py-6" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="reverse-merged-payment-title" className="w-full max-w-md rounded-2xl border bg-white p-5 shadow-2xl lg:rounded-3xl lg:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8ECEB] text-[#96342F]"><RotateCcw size={19} /></div>
          <div>
            <h3 id="reverse-merged-payment-title" className="text-lg font-black lg:text-xl">ยกเลิกการชำระบิลรวม?</h3>
            <p className="mt-1 text-sm text-[#777]">บิลต้นทางทั้งหมดจะกลับเป็น “ยังไม่จ่าย” และสามารถแก้ไขได้อีกครั้ง</p>
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-[#F7F7F7] p-3 text-sm lg:rounded-2xl lg:p-4">
          <p className="font-black">{bill.mergedBillId}</p>
          <p className="mt-1 text-[#666]">{bill.lines.length} บิลต้นทาง · ฿{Number(bill.total || 0).toLocaleString()}</p>
        </div>
        {error && <p role="alert" className="mt-3 rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-sm font-bold text-[#B94A43]">{error}</p>}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button type="button" onClick={onCancel} disabled={busy} variant="outline" className="h-11 rounded-xl font-black">กลับ</Button>
          <Button type="button" onClick={onConfirm} disabled={busy} className="h-11 rounded-xl bg-[#96342F] px-2 font-black hover:bg-[#742622] disabled:opacity-60">{busy ? "กำลังยกเลิก..." : "ยืนยันยกเลิกชำระ"}</Button>
        </div>
      </div>
    </div>
  );
}

function Detail({ bill, onClose }) {
  const groups = bill.lines.reduce((result, line) => { const key = getOrderDateKey({ createdAt: line.sourceOrderDate }); const group = result.get(key) || { key, total: 0, lines: [] }; group.total += Number(line.sourceOutstanding ?? line.sourceTotal ?? 0); group.lines.push(line); result.set(key, group); return result; }, new Map());
  return <div className="mb-3 rounded-xl border border-[#D9AAA6] bg-[#FCF8F7] p-3"><div className="flex justify-between"><div><b className="text-xs">รายละเอียดบิลรวม {bill.mergedBillId}</b><p className="text-[10px] text-[#777]">แสดงเฉพาะวันที่และยอดค้างของบิลต้นทาง</p></div><Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="ปิดรายละเอียดบิลรวม"><X size={15} /></Button></div>{Array.from(groups.values()).map((group) => <div key={group.key} className="mt-2 rounded-lg bg-white p-2 text-[10px]"><div className="flex justify-between font-black"><span>{formatThaiDate(group.key)}</span><span>฿{group.total.toLocaleString()}</span></div>{group.lines.map((line) => <div className="mt-1 flex justify-between text-[#777]" key={line.sourceOrderId}><span>{line.sourceOrderId}</span><span>฿{Number(line.sourceOutstanding ?? line.sourceTotal ?? 0).toLocaleString()}</span></div>)}</div>)}<div className="mt-2 flex justify-between border-t pt-2 text-sm font-black"><span>ยอดรวม</span><span className="text-[#96342F]">฿{Number(bill.total || 0).toLocaleString()}</span></div></div>;
}

export default function CustomerBillMonitor(props) {
  const { customers, orders, mergedBills, mergedBillsMigrationRequired, mergedBillsBackendUnsupported, generalCustomerId, renderStatusBadge, onOpenOrder, canManageMergedBills, onMergeBills, onMarkMergedBillPaid, onReverseMergedBillPayment, onCancelMergedBill, onPrintMergedBill, onExportMergedBillPdf, mergedBillBusy, mergedBillError } = props;
  const monitor = useMemo(() => buildCustomerBillMonitor(customers, orders, generalCustomerId, mergedBills), [customers, generalCustomerId, mergedBills, orders]);
  const [categoryKey, setCategoryKey] = useState(null); const [customerKey, setCustomerKey] = useState(null); const [mergeMode, setMergeMode] = useState(false); const [orderIds, setOrderIds] = useState([]); const [detail, setDetail] = useState(null); const [reversePaymentTarget, setReversePaymentTarget] = useState(null);
  const category = categoryKey ? monitor.categoryByKey.get(categoryKey) : null; const customer = category?.customers.find((item) => item.key === customerKey) || null;
  const eligible = useMemo(() => customer ? eligibleOrdersForMerge(customer.orders, []) : [], [customer]); const selected = eligible.filter((order) => orderIds.includes(order.orderId));
  useEffect(() => { if (categoryKey && !category) { setCategoryKey(null); setCustomerKey(null); } if (customerKey && !customer) setCustomerKey(null); }, [category, categoryKey, customer, customerKey]);
  useEffect(() => { setMergeMode(false); setOrderIds([]); setDetail(null); setReversePaymentTarget(null); }, [customerKey]);
  const title = customer ? `บิลของ ${customer.name}` : category ? `ลูกค้าใน ${category.label}` : "ติดตามบิลตามลูกค้า";
  const back = () => { if (customerKey) setCustomerKey(null); else setCategoryKey(null); };
  const confirmMerge = async () => { if (selected.length >= 2 && await onMergeBills(customer, selected)) { setMergeMode(false); setOrderIds([]); } };
  const confirmReversePayment = async () => {
    if (!reversePaymentTarget || mergedBillBusy) return;
    if (await onReverseMergedBillPayment(reversePaymentTarget)) setReversePaymentTarget(null);
  };
  const mergeUnavailable = mergedBillsMigrationRequired || mergedBillsBackendUnsupported;
  const unavailableText = mergedBillsBackendUnsupported
    ? "ยังไม่พร้อมรวมบิล: Apps Script ที่เชื่อมต่อยังไม่รองรับฟีเจอร์นี้ กรุณาตรวจ Web App URL และ deploy เวอร์ชันล่าสุด"
    : "ยังไม่พร้อมรวมบิล: ต้อง migrate Google Sheets ก่อน";
  return (
    <>
      <CardBlock
        compact
        className="h-full min-w-0 max-w-full overflow-hidden"
        title={title}
        action={(category || customer) && (
          <Button type="button" onClick={back} variant="outline" className="h-8 rounded-lg px-2.5 text-[10px] font-black">
            <ArrowLeft size={14} className="mr-1.5" />ย้อนกลับ
          </Button>
        )}
      >
        <nav aria-label="ตำแหน่งในตัวติดตามบิลลูกค้า" className="mb-3 flex min-w-0 items-center gap-1 overflow-hidden text-[10px] font-bold text-[#777]">
          <button type="button" onClick={() => { setCategoryKey(null); setCustomerKey(null); }} className="shrink-0 rounded-md px-1 py-0.5 hover:text-[#96342F]">ทุกหมวด</button>
          {category && (
            <>
              <ChevronRight size={12} />
              <button type="button" onClick={() => setCustomerKey(null)} className="min-w-0 truncate rounded-md px-1 py-0.5 hover:text-[#96342F]">{category.label}</button>
            </>
          )}
          {customer && (
            <>
              <ChevronRight size={12} />
              <span className="min-w-0 truncate">{customer.name}</span>
              <ChevronRight size={12} />
              <span className="text-[#96342F]">บิล</span>
            </>
          )}
        </nav>

        {!category ? (
          <DashboardScrollArea label="รายการหมวดหมู่ลูกค้า" className="w-full max-w-full overflow-x-hidden">
            <CategoryGrid categories={monitor.categories} onSelect={setCategoryKey} />
          </DashboardScrollArea>
        ) : !customer ? (
          <DashboardScrollArea label={`รายชื่อลูกค้าในหมวด ${category.label}`} className="w-full max-w-full overflow-x-hidden">
            <CustomerGrid customers={category.customers} onSelect={setCustomerKey} />
          </DashboardScrollArea>
        ) : (
          <>
            {mergeUnavailable && <p className="mb-2 rounded-lg bg-[#FFF3D8] p-2 text-[10px] font-bold text-[#A86500]">{unavailableText}</p>}
            {canManageMergedBills && !customer.systemProfile && !customer.synthetic && eligible.length >= 2 && (
              <div className="mb-2 flex items-center gap-1 rounded-xl bg-[#F8ECEB] p-2">
                <p className="min-w-0 flex-1 text-[10px] font-bold text-[#742622]">{mergeMode ? `เลือกแล้ว ${selected.length} บิล` : "รวมบิลค้างชำระ"}</p>
                <Button type="button" disabled={mergeUnavailable || mergedBillBusy || (mergeMode && selected.length < 2)} onClick={() => mergeMode ? confirmMerge() : setMergeMode(true)} className="h-8 bg-[#96342F] px-2 text-[10px] hover:bg-[#742622]">
                  <FilePlus2 size={13} className="mr-1" />{mergeMode ? "สร้าง" : "รวมบิล"}
                </Button>
                {mergeMode && <Button type="button" variant="ghost" className="h-8 px-1 text-[10px]" onClick={() => { setMergeMode(false); setOrderIds([]); }}>ยกเลิก</Button>}
              </div>
            )}
            {mergedBillError && <p role="alert" className="mb-2 rounded-lg bg-[#F8ECEB] p-2 text-[10px] font-bold text-[#96342F]">{mergedBillError}</p>}
            <DashboardScrollArea label={`รายการบิลของ ${customer.name}`} className="w-full max-w-full overflow-x-hidden">
              {detail && <Detail bill={detail} onClose={() => setDetail(null)} />}
              {customer.orders.length === 0 && customer.mergedBills.length === 0 ? (
                <p className="rounded-xl border border-dashed p-5 text-center text-xs text-[#777]">ลูกค้ารายนี้ยังไม่มีบิล</p>
              ) : (
                <div className="grid gap-2 md:grid-cols-2">
                  {customer.mergedBills.map((bill) => (
                    <MergedCard key={bill.mergedBillId} bill={bill} canManage={canManageMergedBills} onOpen={setDetail} onPrint={onPrintMergedBill} onExportPdf={onExportMergedBillPdf} onMarkPaid={onMarkMergedBillPaid} onRequestReversePayment={setReversePaymentTarget} onCancel={onCancelMergedBill} busy={mergedBillBusy} />
                  ))}
                  {customer.orders.map((order) => (
                    <OrderCard key={order.syncClientId || order.orderId} order={order} customerName={customer.name} renderStatusBadge={renderStatusBadge} onOpen={onOpenOrder} selectable={mergeMode && eligible.some((item) => item.orderId === order.orderId)} checked={orderIds.includes(order.orderId)} onToggle={() => setOrderIds((current) => current.includes(order.orderId) ? current.filter((id) => id !== order.orderId) : [...current, order.orderId])} />
                  ))}
                </div>
              )}
            </DashboardScrollArea>
          </>
        )}
      </CardBlock>
      <ReversePaymentDialog
        bill={reversePaymentTarget}
        busy={mergedBillBusy}
        error={mergedBillError}
        onCancel={() => { if (!mergedBillBusy) setReversePaymentTarget(null); }}
        onConfirm={confirmReversePayment}
      />
    </>
  );
}
