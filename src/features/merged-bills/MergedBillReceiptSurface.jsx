import { forwardRef } from "react";
import { buildMergedBillReceipt } from "@/features/merged-bills/mergedBills";

const STATUS_LABELS = { paid: "จ่ายแล้ว", unpaid: "ยังไม่จ่าย", active: "ใช้งานอยู่", cancelled: "ยกเลิก" };

export const PrintableMergedBill = ({ mergedBill }) => {
  if (!mergedBill) return null;
  const receipt = buildMergedBillReceipt(mergedBill);
  return (
    <div className="receipt-paper">
      <div className="receipt-titlebar">ใบสรุปรวมบิล</div>
      <div className="receipt-info-grid">
        <div>
          <h2>ข้อมูลลูกค้า</h2>
          <div className="receipt-field-grid"><span>ชื่อลูกค้า</span><b>{receipt.customerName}</b><span>จำนวนบิล</span><b>{receipt.lines.length} บิล</b></div>
        </div>
        <div className="receipt-document-info">
          <div><span>เลขที่บิลรวม</span><b>{receipt.mergedBillId}</b></div>
          <div><span>วันที่สร้าง</span><b>{receipt.dateLabel}</b></div>
          <div><span>ผู้สร้าง</span><b>{receipt.createdBy || "-"}</b></div>
          <div><span>สถานะชำระเงิน</span><b>{STATUS_LABELS[receipt.paymentStatus] || receipt.paymentStatus}</b></div>
        </div>
      </div>
      <table className="receipt-table">
        <thead><tr><th>วันที่</th><th>เลขที่บิลต้นทาง</th><th>ยอดค้างที่นำมารวม</th></tr></thead>
        <tbody>{receipt.dailyGroups.flatMap((group) => group.lines.map((line, index) => (
          <tr key={line.sourceOrderId}>
            <td>{index === 0 ? group.label : ""}</td>
            <td>{line.sourceOrderId}</td>
            <td>{Number(line.sourceOutstanding ?? line.sourceTotal ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          </tr>
        )))}</tbody>
      </table>
      <div className="receipt-summary-panel">
        {receipt.dailyGroups.map((group) => <div className="receipt-summary-row" key={group.dateKey}><span>รวมวันที่ {group.label}</span><b>{group.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></div>)}
      </div>
      <div className="receipt-grand-total"><span>ยอดรวมบิล</span><b>{Number(receipt.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></div>
    </div>
  );
};

const MergedBillReceiptSurface = forwardRef(function MergedBillReceiptSurface({ mergedBill }, ref) {
  if (!mergedBill) return null;
  return <div ref={ref} className="receipt-print-surface" data-receipt-pdf-root="true" aria-hidden="true"><PrintableMergedBill mergedBill={mergedBill} /></div>;
});

export default MergedBillReceiptSurface;
