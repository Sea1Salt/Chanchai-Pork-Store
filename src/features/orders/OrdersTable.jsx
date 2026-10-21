import { useLayoutEffect, useRef } from "react";
import { Banknote, FileDown, FileText, Link2, Printer, Trash2, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getOrderPaymentSummary } from "@/features/payments/orderPayments";
import { buildHardDeleteImpact } from "@/features/orders/hardDeleteOrder";

function DocumentButton({ label, orderId, icon: Icon, ...props }) {
  return <Button variant="outline" className="orders-table__icon-button" title={label} aria-label={`${label} ${orderId}`} {...props}>
    <Icon size={15} aria-hidden="true" />
  </Button>;
}

export default function OrdersTable({ orders, activeMergedBillsByOrderId, mergedBills, canManageMergedBills, canHardDeleteOrders, isOrderSynced, renderStatusBadge, renderSyncBadge, onRetry, onRequestPayment, onDelivered, onOpen, onPrint, onExport, onRequestDelete, receiptBusy }) {
  const scrollRef = useRef(null);

  useLayoutEffect(() => {
    const mobile = window.matchMedia("(max-width: 767px)");
    const alignInitialColumn = () => {
      const scroll = scrollRef.current;
      if (!scroll) return;
      const headers = scroll.querySelectorAll("thead th");
      const target = mobile.matches && headers.length >= 3
        ? scroll.scrollLeft + headers[2].getBoundingClientRect().left - headers[0].getBoundingClientRect().right
        : 0;
      scroll.scrollTo({ left: Math.max(0, target), behavior: "instant" });
    };

    alignInitialColumn();
    mobile.addEventListener("change", alignInitialColumn);
    return () => mobile.removeEventListener("change", alignInitialColumn);
  }, []);

  return <div className="orders-table-shell">
    <div ref={scrollRef} className="orders-table-scroll" role="region" aria-label="รายการบิลแบบตาราง เลื่อนเพื่อดูข้อมูลเพิ่มเติม" tabIndex={0}>
      <table className="orders-table">
        <caption className="sr-only">บิลที่ตรงกับวันที่และตัวกรองที่เลือก {orders.length} รายการ</caption>
        <colgroup>
          <col style={{ width: "18%" }} /><col style={{ width: "16%" }} /><col style={{ width: "12%" }} />
          <col style={{ width: "16%" }} /><col style={{ width: "12%" }} /><col style={{ width: "11%" }} /><col style={{ width: "15%" }} />
        </colgroup>
        <thead><tr>
          <th scope="col">เลขบิล</th><th scope="col">ลูกค้า / ผู้ขาย</th><th scope="col" className="orders-table__money">ยอดบิล</th>
          <th scope="col">การชำระเงิน</th><th scope="col">การจัดส่ง</th><th scope="col">สถานะบิล</th><th scope="col">จัดการบิล</th>
        </tr></thead>
        <tbody>{orders.map((order) => {
          const mergedBill = activeMergedBillsByOrderId.get(String(order.orderId));
          const synced = isOrderSynced(order);
          const payment = getOrderPaymentSummary(order);
          const editLocked = Boolean(mergedBill) && (mergedBill.paymentStatus === "paid" || !canManageMergedBills);
          const syncPending = order.sheetSyncStatus === "pending";
          const syncFailed = order.sheetSyncStatus === "failed";
          const linkedMergedBills = buildHardDeleteImpact(order.orderId, mergedBills).expectedMergedBills;
          const deleteLocked = syncPending || (linkedMergedBills.length > 0 && !canHardDeleteOrders);
          const canShowActions = !syncPending && !syncFailed;
          const syncError = order.sheetSyncError || "บันทึกบิลไม่สำเร็จ";
          return <tr key={order.syncClientId || order.orderId} className={mergedBill ? "orders-table__row--merged" : undefined}>
            <th scope="row"><div className="orders-table__cell-content">
              <button type="button" onClick={() => onOpen(order.orderId)} className="orders-table__bill-link" title={order.orderId} aria-label={`ดูบิล ${order.orderId}`}>{order.orderId}</button>
              {mergedBill && <span className="orders-table__merged-label" title={`อยู่ในบิลรวม ${mergedBill.mergedBillId}`}><Link2 size={12} aria-hidden="true" /><span className="truncate">{mergedBill.mergedBillId}</span></span>}
              {!synced && <div className="mt-1">{renderSyncBadge(order)}</div>}
              {syncFailed && <div className="orders-table__sync-error">
                <p role="alert" className="truncate" title={syncError}>{syncError}</p>
                <button type="button" onClick={() => onRetry(order.orderId)} aria-label={`ลองบันทึกบิล ${order.orderId} อีกครั้ง`}>ลองใหม่</button>
              </div>}
            </div></th>
            <td><div className="orders-table__cell-content"><p className="truncate font-bold" title={order.customerName || "ลูกค้าทั่วไป"}>{order.customerName || "ลูกค้าทั่วไป"}</p><p className="orders-table__muted truncate" title={order.seller || "-"}>ผู้ขาย {order.seller || "-"}</p></div></td>
            <td className="orders-table__money"><div className="orders-table__cell-content"><strong>฿{Number(order.total || 0).toLocaleString()}</strong></div></td>
            <td><div className="orders-table__cell-content">
              {renderStatusBadge(order.paymentStatus, true)}
              {order.paymentStatus === "unpaid" && (canShowActions
                ? <Button className="orders-table__action orders-table__payment" onClick={() => onRequestPayment(order)} disabled={!synced || Boolean(mergedBill) || payment.outstandingAmount <= 0} title={mergedBill ? "รับชำระผ่านบิลรวม" : `รับชำระ ฿${payment.outstandingAmount.toLocaleString()}`} aria-label={`รับชำระ ฿${payment.outstandingAmount.toLocaleString()} บิล ${order.orderId}`}><Banknote size={13} aria-hidden="true" /><span>รับชำระ ฿{payment.outstandingAmount.toLocaleString()}</span></Button>
                : <p className="orders-table__muted">ค้าง ฿{payment.outstandingAmount.toLocaleString()}</p>)}
            </div></td>
            <td><div className="orders-table__cell-content">
              {renderStatusBadge(order.deliveryStatus, true)}
              {order.deliveryStatus === "pending" && canShowActions && <Button variant="outline" className="orders-table__action orders-table__delivery" onClick={() => onDelivered(order.orderId)} disabled={!synced || editLocked} title={editLocked ? "บิลนี้ยังไม่อนุญาตให้แก้ไข" : "เปลี่ยนสถานะเป็นส่งแล้ว"} aria-label={`ยืนยันส่งแล้ว ${order.orderId}`}><Truck size={13} aria-hidden="true" />ส่งแล้ว</Button>}
            </div></td>
            <td><div className="orders-table__cell-content">{renderStatusBadge(order.orderStatus, true)}</div></td>
            <td><div className="orders-table__cell-content"><div className="orders-table__documents">
              <DocumentButton label="เปิดรายละเอียด" orderId={order.orderId} icon={FileText} onClick={() => onOpen(order.orderId)} />
              <DocumentButton label="พิมพ์" orderId={order.orderId} icon={Printer} onClick={() => onPrint(order)} />
              <DocumentButton label="ดาวน์โหลด PDF" orderId={order.orderId} icon={FileDown} onClick={() => onExport(order)} disabled={receiptBusy} />
              <DocumentButton label="ลบบิล" orderId={order.orderId} icon={Trash2} onClick={() => onRequestDelete(order)} disabled={deleteLocked} title={syncPending ? "รอให้บิลบันทึกเสร็จก่อนลบ" : linkedMergedBills.length > 0 && !canHardDeleteOrders ? "บิลนี้มีประวัติบิลรวม ต้องใช้สิทธิ์ Admin เพื่อลบถาวร" : "ลบบิล"} />
            </div></div></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  </div>;
}
