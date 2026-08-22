import { forwardRef } from "react";
import { getBillRounding } from "@/domain/pos";

const STATUS_LABELS = {
  paid: "จ่ายแล้ว", unpaid: "ยังไม่จ่าย", pickup: "รับเอง",
  pending: "รอจัดส่ง", delivered: "ส่งแล้ว", completed: "สำเร็จแล้ว",
  active: "ต้องดำเนินการ", cancelled: "ยกเลิก",
};

export function PrintableReceipt({ receipt }) {
  if (!receipt) return null;
  const derivedRounding = getBillRounding(receipt.subtotal, receipt.total);
  const roundingAmount = Number(receipt.roundingAmount ?? derivedRounding.roundingAmount);
  const roundingDirection = receipt.roundingDirection || derivedRounding.roundingDirection;
  const roundingLabel = roundingDirection === "up" ? "ปัดเศษขึ้น" : "ปัดเศษลง";
  const roundingSign = roundingDirection === "up" ? "+" : "-";
  const totalLabel = roundingDirection === "up"
    ? "รวมเป็นเงินทั้งสิ้น (ปัดเศษขึ้นแล้ว)"
    : roundingDirection === "down"
      ? "รวมเป็นเงินทั้งสิ้น (ปัดเศษลงแล้ว)"
      : "รวมเป็นเงินทั้งสิ้น";
  return <div className="receipt-paper">
    <div className="receipt-titlebar">ใบเสร็จรับเงิน</div>
    <div className="receipt-info-grid"><div><h2>ข้อมูลลูกค้า</h2><div className="receipt-field-grid"><span>ชื่อลูกค้า</span><b>{receipt.customerName}</b><span>ที่อยู่</span><b>{receipt.deliveryAddress || "-"}</b></div></div><div className="receipt-document-info"><div><span>เลขที่ใบเสร็จรับเงิน</span><b>{receipt.orderId}</b></div><div><span>เลขที่อ้างอิง</span><b>-</b></div><div><span>วันที่ชำระเงิน</span><b>{receipt.date}</b></div><div><span>ผู้ขาย</span><b>{receipt.seller}</b></div></div></div>
    <table className="receipt-table"><thead><tr><th>ลำดับ</th><th>รายการสินค้า</th><th>จำนวน</th><th>ราคา/หน่วย</th><th>ราคารวม</th></tr></thead><tbody>{receipt.items.map((product, index) => <tr key={`${product.productId || product.name}-${index}`}><td>{index + 1}</td><td>{product.name}</td><td>{Number(product.weight || 0).toFixed(3)} กก.</td><td>{Number(product.price || 0).toLocaleString()} บาท/กก.</td><td>{Number(product.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>)}</tbody></table>
    <div className="receipt-summary-panel"><div className="receipt-summary-row"><span>รวมเป็นเงิน</span><b>{receipt.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></div>{roundingDirection !== "none" && <div className="receipt-summary-row"><span>{roundingLabel}</span><b>{roundingSign}{roundingAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></div>}</div>
    <div className="receipt-grand-total"><span>{totalLabel}</span><b>{receipt.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></div>
    <div className="receipt-status-note"><span>สถานะชำระเงิน: {STATUS_LABELS[receipt.paymentStatus] || receipt.paymentStatus}</span><span>สถานะจัดส่ง: {STATUS_LABELS[receipt.deliveryStatus] || receipt.deliveryStatus}</span></div>
    {receipt.note && <p className="receipt-bottom-note">หมายเหตุ: {receipt.note}</p>}
  </div>;
}

const ReceiptSurface = forwardRef(function ReceiptSurface({ receipt }, ref) {
  if (!receipt) return null;
  return <div ref={ref} className="receipt-print-surface" data-receipt-pdf-root="true" aria-hidden="true"><PrintableReceipt receipt={receipt} /></div>;
});

export default ReceiptSurface;
