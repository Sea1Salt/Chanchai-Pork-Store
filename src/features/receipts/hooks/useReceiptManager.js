import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { formatReceiptDate, getReceiptTotals, makeDateWithCurrentTime } from "@/domain/pos";
import { exportReceiptElementPdf } from "@/features/receipts/receiptPdf";
import { getOrderPaymentSummary } from "@/features/payments/orderPayments";

export default function useReceiptManager({ selectedProducts, netTotal, customer, seller, checkoutDate, paymentStatus, paymentSummary, deliveryStatus, orderNote, deliveryAddress, syncCheckoutMemo }) {
  const rootRef = useRef(null);
  const busyRef = useRef(false);
  const [snapshot, setSnapshot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!error) return undefined;
    const timeoutId = window.setTimeout(() => setError(""), 4500);
    return () => window.clearTimeout(timeoutId);
  }, [error]);

  function buildCheckoutReceipt(orderId, memo = { deliveryAddress, note: orderNote }) {
    const items = selectedProducts.map((product) => ({ productId: product.id, name: product.name, amount: product.amount, weight: product.weight, price: product.price }));
    return { orderId, customerName: customer.name, deliveryAddress: customer.address || memo.deliveryAddress || "-", seller: seller.name, date: formatReceiptDate(makeDateWithCurrentTime(checkoutDate)), paymentStatus, paymentAware: true, ...paymentSummary, deliveryStatus, note: memo.note, items, ...getReceiptTotals(items, netTotal) };
  }

  function buildSavedOrderReceipt(order) {
    const items = (order.items || []).map((item) => ({ productId: item.productId, name: item.name, amount: Number(item.amount || 0), weight: Number(item.weight || 0), price: Number(item.price || 0) }));
    return { orderId: order.orderId, customerName: order.customerName || "-", deliveryAddress: order.deliveryAddress || "-", seller: order.seller || "-", date: formatReceiptDate(order.createdAt || order.updatedAt), paymentStatus: order.paymentStatus, ...getOrderPaymentSummary(order), deliveryStatus: order.deliveryStatus, note: order.note || "", items, ...getReceiptTotals(items, order.total) };
  }

  function show(receipt) { flushSync(() => setSnapshot(receipt)); }
  function printCheckout(orderId) { const memo = syncCheckoutMemo(); setError(""); show(buildCheckoutReceipt(orderId, memo)); window.setTimeout(() => window.print(), 0); }
  function printSaved(order) { setError(""); show(buildSavedOrderReceipt(order)); window.setTimeout(() => window.print(), 0); }
  async function exportSnapshot(receipt) {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError(""); show(receipt);
    try { await exportReceiptElementPdf({ receipt, rootElement: rootRef.current }); }
    catch (exportError) { setError(exportError?.message || "สร้าง PDF ไม่สำเร็จ"); }
    finally { busyRef.current = false; setBusy(false); }
  }
  async function exportCheckout(orderId) { const memo = syncCheckoutMemo(); await exportSnapshot(buildCheckoutReceipt(orderId, memo)); }
  async function exportSaved(order) { await exportSnapshot(buildSavedOrderReceipt(order)); }

  return { rootRef, snapshot, busy, error, buildCheckoutReceipt, printCheckout, printSaved, exportCheckout, exportSaved };
}
