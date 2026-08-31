import { forwardRef } from "react";
import { buildReceivingReceiptDocument } from "@/features/receiving/receivingReceipt";

export function PrintableReceivingReceipt({ receipt }) {
  if (!receipt) return null;
  const document = buildReceivingReceiptDocument(receipt);
  return <div className="receipt-paper receiving-receipt-paper">
    <div className="receipt-titlebar">ใบรับหมู</div>
    <div className="receipt-info-grid">
      <div>
        <h2>ข้อมูลรับเข้า</h2>
        <div className="receipt-field-grid">
          <span>แหล่งที่มา</span><b>{document.sourceName}</b>
          <span>ผู้รับ</span><b>{document.receiverName}</b>
          <span>หมายเหตุ</span><b>{document.note}</b>
        </div>
      </div>
      <div className="receipt-document-info">
        <div><span>เลขที่ใบรับหมู</span><b>{document.receiptId}</b></div>
        <div><span>วันที่รับ</span><b>{document.dateLabel}</b></div>
        <div><span>จำนวนรายการ</span><b>{document.itemCount} รายการ</b></div>
      </div>
    </div>
    <table className="receipt-table receiving-receipt-table">
      <thead><tr><th>ลำดับ</th><th>รายการสินค้า</th><th>น้ำหนัก (กก.)</th></tr></thead>
      <tbody>{document.items.map((item, index) => <tr key={item.key}><td>{index + 1}</td><td>{item.name}</td><td>{item.weight.toFixed(3)}</td></tr>)}</tbody>
    </table>
    <div className="receiving-receipt-total">
      <span>น้ำหนักรวม</span>
      <b>{document.totalWeightLabel} กก.</b>
    </div>
  </div>;
}

const ReceivingReceiptSurface = forwardRef(function ReceivingReceiptSurface({ receipt }, ref) {
  if (!receipt) return null;
  return <div ref={ref} className="receipt-print-surface" data-receipt-pdf-root="true" aria-hidden="true"><PrintableReceivingReceipt receipt={receipt} /></div>;
});

export default ReceivingReceiptSurface;
