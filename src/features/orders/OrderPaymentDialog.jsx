import { useEffect, useRef, useState } from "react";
import { Banknote, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getOrderPaymentSummary, makeOrderPaymentRequestId } from "@/features/payments/orderPayments";

function paymentErrorMessage(error) {
  const messages = {
    PAYMENT_VERSION_REQUIRED: "ข้อมูลบิลไม่ครบ กรุณาโหลดใหม่แล้วลองอีกครั้ง",
    ORDER_CONFLICT: "บิลถูกแก้ไขจากอุปกรณ์อื่น กรุณาโหลดข้อมูลล่าสุดแล้วลองอีกครั้ง",
    PAYMENT_REQUEST_CONFLICT: "รหัสการรับเงินนี้ถูกใช้กับข้อมูลอื่น กรุณาปิดหน้าต่างแล้วลองใหม่",
    PAYMENT_CONTROLLED_BY_MERGED_BILL: "บิลนี้อยู่ในบิลรวม ต้องรับชำระผ่านบิลรวม",
    SCHEMA_MIGRATION_REQUIRED: "ฐานข้อมูลยังไม่รองรับการรับชำระ กรุณาอัปเดต Apps Script และรัน migration ก่อน",
    UNKNOWN_ACTION: "Apps Script ที่เชื่อมต่อยังไม่รองรับการรับชำระ กรุณาตรวจ Web App URL และ deploy เวอร์ชันล่าสุด",
  };
  return messages[error?.code] || error?.message || "บันทึกรับชำระไม่สำเร็จ กรุณาลองใหม่";
}

export default function OrderPaymentDialog({ order, onClose, onSubmit }) {
  const [received, setReceived] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requestIdRef = useRef("");
  const summary = getOrderPaymentSummary(order);
  const amount = Number(received || 0);
  const applied = Math.min(amount, summary.outstandingAmount);
  const change = Math.max(amount - summary.outstandingAmount, 0);
  const remaining = Math.max(summary.outstandingAmount - amount, 0);

  useEffect(() => {
    if (order) requestIdRef.current = makeOrderPaymentRequestId();
  }, [order]);

  if (!order) return null;
  async function submit() {
    if (busy || !Number.isInteger(amount) || amount <= 0) {
      setError("กรุณากรอกจำนวนเงินเป็นบาทเต็มและมากกว่า 0");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSubmit(order, amount, requestIdRef.current);
      onClose();
    } catch (submitError) {
      setError(paymentErrorMessage(submitError));
    } finally {
      setBusy(false);
    }
  }

  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 px-4 py-6">
    <div role="dialog" aria-modal="true" aria-labelledby="order-payment-title" className="w-full max-w-md rounded-2xl border bg-white p-5 shadow-2xl lg:rounded-3xl lg:p-6">
      <div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]"><Banknote size={20} /></div><div><h3 id="order-payment-title" className="text-lg font-black lg:text-xl">รับชำระเพิ่ม</h3><p className="mt-0.5 text-xs text-[#777]">{order.orderId} · {order.customerName || "ลูกค้าทั่วไป"}</p></div></div><button type="button" onClick={onClose} disabled={busy} aria-label="ปิด" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777]"><X size={15} /></button></div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center"><div className="rounded-xl bg-[#F7F7F7] p-2"><p className="text-[10px] text-[#777]">ยอดบิล</p><b className="text-sm">฿{Number(order.total || 0).toLocaleString()}</b></div><div className="rounded-xl bg-[#F7F7F7] p-2"><p className="text-[10px] text-[#777]">รับแล้ว</p><b className="text-sm">฿{summary.cashReceived.toLocaleString()}</b></div><div className="rounded-xl bg-[#FFF3D8] p-2 text-[#A86500]"><p className="text-[10px]">ยอดค้าง</p><b className="text-sm">฿{summary.outstandingAmount.toLocaleString()}</b></div></div>
      <label className="mt-4 block text-xs font-black">รับเงินรอบนี้<input autoFocus value={received} onChange={(event) => { setReceived(event.target.value.replace(/\D/g, "")); setError(""); }} inputMode="numeric" pattern="[0-9]*" placeholder="0" className="mt-1.5 h-12 w-full rounded-xl border border-[#DDD] px-3 text-xl font-black outline-none focus:ring-2 focus:ring-[#96342F]" /></label>
      <Button type="button" variant="outline" onClick={() => setReceived(String(summary.outstandingAmount))} className="mt-2 h-9 w-full rounded-xl text-xs font-black">รับพอดี ฿{summary.outstandingAmount.toLocaleString()}</Button>
      <div aria-live="polite" className="mt-3 rounded-xl bg-[#F7F7F7] p-3 text-xs"><div className="flex justify-between"><span>ตัดยอดรอบนี้</span><b>฿{applied.toLocaleString()}</b></div><div className="mt-1 flex justify-between"><span>{change > 0 ? "เงินทอน" : "ยอดคงเหลือ"}</span><b className={change > 0 ? "text-[#15803D]" : "text-[#A86500]"}>฿{(change > 0 ? change : remaining).toLocaleString()}</b></div></div>
      {error && <p role="alert" className="mt-3 rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-xs font-bold text-[#B94A43]">{error}</p>}
      <div className="mt-5 grid grid-cols-2 gap-2"><Button type="button" onClick={onClose} disabled={busy} variant="outline" className="h-11 rounded-xl font-black">ยกเลิก</Button><Button type="button" onClick={submit} disabled={busy || amount <= 0} className="h-11 rounded-xl bg-[#96342F] font-black hover:bg-[#742622] disabled:opacity-60">{busy ? "กำลังบันทึก..." : "ยืนยันรับเงิน"}</Button></div>
    </div>
  </div>;
}
