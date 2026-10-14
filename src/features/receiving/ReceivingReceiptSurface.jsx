import { forwardRef } from "react";
import { buildReceivingReceiptDocument } from "@/features/receiving/receivingReceipt";

export function PrintableReceivingReceipt({ receipt }) {
  if (!receipt) return null;
  const document = buildReceivingReceiptDocument(receipt);
  return <article className="receipt-roll-paper" aria-label="ใบรับหมูแสดงน้ำหนัก">
    <header className="receipt-roll-header">
      <h1>ร้านหมูชาญชัย</h1><p>PORKKY STORE POS</p><h2>ใบรับหมู</h2>
    </header>
    <section className="receipt-roll-meta">
      <div><span>เลขที่ใบรับหมู</span><b>{document.receiptId}</b></div>
      <div><span>วันที่รับ</span><b>{document.dateLabel}</b></div>
      <div><span>แหล่งที่มา</span><b>{document.sourceName}</b></div>
      <div><span>ผู้รับ</span><b>{document.receiverName}</b></div>
    </section>
    <section className="receipt-roll-items" aria-label="น้ำหนักรับเข้าแยกตามสินค้า">
      <div className="receipt-roll-section-title"><span>รายการ</span><span>น้ำหนัก (กก.)</span></div>
      {document.items.map((item, index) => <div className="receipt-roll-item" key={item.key}>
        <div className="receipt-roll-item-heading"><span>{index + 1}. {item.name}</span><b>{item.weight.toFixed(3)}</b></div>
      </div>)}
    </section>
    <section className="receipt-roll-summary">
      <div><span>จำนวนรายการ</span><b>{document.itemCount} รายการ</b></div>
      <div className="receipt-roll-grand-total"><span>น้ำหนักรวม</span><b>{document.totalWeightLabel} กก.</b></div>
    </section>
    <footer className="receipt-roll-footer"><p>หมายเหตุ: {document.note}</p></footer>
  </article>;
}

const ReceivingReceiptSurface = forwardRef(function ReceivingReceiptSurface({ receipt }, ref) {
  if (!receipt) return null;
  return <div ref={ref} className="receipt-print-surface roll-receipt-print-surface" data-receipt-pdf-root="true" aria-hidden="true"><PrintableReceivingReceipt receipt={receipt} /></div>;
});

export default ReceivingReceiptSurface;
