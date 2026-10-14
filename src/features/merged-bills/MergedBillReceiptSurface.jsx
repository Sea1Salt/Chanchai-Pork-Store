import { forwardRef } from "react";
import { buildMergedBillReceipt } from "@/features/merged-bills/mergedBills";

const STATUS_LABELS = { paid: "จ่ายแล้ว", unpaid: "ยังไม่จ่าย", active: "ใช้งานอยู่", cancelled: "ยกเลิก" };

function formatMoney(value) {
  return Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const PrintableMergedBill = ({ mergedBill }) => {
  if (!mergedBill) return null;
  const receipt = buildMergedBillReceipt(mergedBill);
  return <article className="receipt-roll-paper" aria-label="ใบสรุปรวมบิล">
    <header className="receipt-roll-header">
      <h1>ร้านหมูชาญชัย</h1>
      <p>PORKKY STORE POS</p>
      <h2>ใบสรุปรวมบิล</h2>
    </header>

    <section className="receipt-roll-meta">
      <div><span>เลขที่บิลรวม</span><b>{receipt.mergedBillId}</b></div>
      <div><span>วันที่สร้าง</span><b>{receipt.dateLabel}</b></div>
      <div><span>ผู้สร้าง</span><b>{receipt.createdBy || "-"}</b></div>
      <div><span>ลูกค้า</span><b>{receipt.customerName}</b></div>
      <div><span>จำนวนบิล</span><b>{receipt.lines.length} บิล</b></div>
    </section>

    <section className="receipt-roll-items" aria-label="บิลต้นทาง">
      {receipt.dailyGroups.map((group) => <div key={group.dateKey}>
        <div className="receipt-roll-section-title"><span>{group.label}</span><span>ยอดค้าง (บาท)</span></div>
        {group.lines.map((line) => <div className="receipt-roll-item" key={line.sourceOrderId}>
          <div className="receipt-roll-item-heading">
            <span>{line.sourceOrderId}</span>
            <b>{formatMoney(line.sourceOutstanding ?? line.sourceTotal)}</b>
          </div>
        </div>)}
      </div>)}
    </section>

    <section className="receipt-roll-summary">
      {receipt.dailyGroups.map((group) => <div key={group.dateKey}><span>รวม {group.label}</span><b>{formatMoney(group.total)}</b></div>)}
      <div className="receipt-roll-grand-total"><span>ยอดรวมบิล</span><b>{formatMoney(receipt.total)}</b></div>
    </section>

    <footer className="receipt-roll-footer">
      <p>สถานะชำระเงิน: <b>{STATUS_LABELS[receipt.paymentStatus] || receipt.paymentStatus}</b></p>
    </footer>
  </article>;
};

const MergedBillReceiptSurface = forwardRef(function MergedBillReceiptSurface({ mergedBill }, ref) {
  if (!mergedBill) return null;
  return <div ref={ref} className="receipt-print-surface roll-receipt-print-surface" data-receipt-pdf-root="true" aria-hidden="true"><PrintableMergedBill mergedBill={mergedBill} /></div>;
});

export default MergedBillReceiptSurface;
