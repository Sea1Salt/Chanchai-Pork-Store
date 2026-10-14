import { forwardRef } from "react";
import { getBillRounding } from "@/domain/pos";

const STATUS_LABELS = {
  paid: "จ่ายแล้ว", unpaid: "ยังไม่จ่าย", pickup: "รับเอง",
  pending: "รอจัดส่ง", delivered: "ส่งแล้ว", completed: "สำเร็จแล้ว",
  active: "ต้องดำเนินการ", cancelled: "ยกเลิก",
};

function formatMoney(value) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getReceiptRounding(receipt) {
  const derived = getBillRounding(receipt.subtotal, receipt.total);
  const roundingAmount = Number(receipt.roundingAmount ?? derived.roundingAmount);
  const roundingDirection = receipt.roundingDirection || derived.roundingDirection;
  return {
    roundingAmount,
    roundingDirection,
    roundingLabel: roundingDirection === "up" ? "ปัดเศษขึ้น" : "ปัดเศษลง",
    roundingSign: roundingDirection === "up" ? "+" : "-",
  };
}

export function PrintableEpsonReceipt({ receipt }) {
  if (!receipt) return null;
  const { roundingAmount, roundingDirection, roundingLabel, roundingSign } = getReceiptRounding(receipt);

  return <article className="receipt-roll-paper" aria-label="ใบเสร็จรับเงินสำหรับเครื่องพิมพ์ Epson">
    <header className="receipt-roll-header">
      <h1>ร้านหมูชาญชัย</h1>
      <p>PORKKY STORE POS</p>
      <h2>ใบเสร็จรับเงิน</h2>
    </header>

    <section className="receipt-roll-meta">
      <div><span>เลขที่บิล</span><b>{receipt.orderId}</b></div>
      <div><span>วันที่</span><b>{receipt.date}</b></div>
      <div><span>ผู้ขาย</span><b>{receipt.seller}</b></div>
      <div><span>ลูกค้า</span><b>{receipt.customerName}</b></div>
      <div><span>ที่อยู่</span><b>{receipt.deliveryAddress || "-"}</b></div>
    </section>

    <section className="receipt-roll-items" aria-label="รายการสินค้า">
      <div className="receipt-roll-section-title"><span>รายการ</span><span>จำนวนเงิน</span></div>
      {receipt.items.map((product, index) => <div className="receipt-roll-item" key={`${product.productId || product.name}-${index}`}>
        <div className="receipt-roll-item-heading"><span>{index + 1}. {product.name}</span><b>{formatMoney(product.amount)}</b></div>
        <div className="receipt-roll-item-detail">{Number(product.weight || 0).toFixed(3)} กก. × {formatMoney(product.price)} บาท/กก.</div>
      </div>)}
    </section>

    <section className="receipt-roll-summary">
      <div><span>รวมเป็นเงิน</span><b>{formatMoney(receipt.subtotal)}</b></div>
      {roundingDirection !== "none" && <div><span>{roundingLabel}</span><b>{roundingSign}{formatMoney(roundingAmount)}</b></div>}
      <div className="receipt-roll-grand-total"><span>ยอดสุทธิ</span><b>{formatMoney(receipt.total)}</b></div>
    </section>

    {receipt.paymentAware && <section className="receipt-roll-payment" aria-label="สรุปการชำระเงิน">
      <div><span>รับเงิน</span><b>{formatMoney(receipt.cashReceived)}</b></div>
      <div><span>ทอนเงิน</span><b>{formatMoney(receipt.changeAmount)}</b></div>
      <div className={Number(receipt.outstandingAmount || 0) > 0 ? "receipt-roll-outstanding" : ""}><span>ค้างจ่าย</span><b>{formatMoney(receipt.outstandingAmount)}</b></div>
    </section>}

    <footer className="receipt-roll-footer">
      <p>สถานะชำระเงิน: <b>{STATUS_LABELS[receipt.paymentStatus] || receipt.paymentStatus}</b></p>
      <p>สถานะจัดส่ง: <b>{STATUS_LABELS[receipt.deliveryStatus] || receipt.deliveryStatus}</b></p>
      {receipt.note && <p className="receipt-roll-note">หมายเหตุ: {receipt.note}</p>}
      <p className="receipt-roll-thanks">ขอบคุณที่ใช้บริการ</p>
    </footer>
  </article>;
}

const ReceiptSurface = forwardRef(function ReceiptSurface({ receipt }, ref) {
  if (!receipt) return null;
  return <div ref={ref} className="receipt-print-surface roll-receipt-print-surface" data-receipt-pdf-root="true" aria-hidden="true">
    <PrintableEpsonReceipt receipt={receipt} />
  </div>;
});

export default ReceiptSurface;
