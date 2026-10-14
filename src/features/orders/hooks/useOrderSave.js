import { useRef, useState } from "react";
import { getNextOrderId, getOrderDateKey, makeDateWithCurrentTime } from "@/domain/pos";

function getOrderStatus(payment, delivery) {
  if (payment === "paid" && (delivery === "pickup" || delivery === "delivered")) {
    return "completed";
  }
  return "active";
}

export default function useOrderSave({
  orders,
  checkoutDate,
  seller,
  sellerId,
  customer,
  products,
  netTotal,
  paymentStatus,
  paymentSummary,
  deliveryStatus,
  backendEnabled,
  orderLineItems,
  shouldSyncCustomerProfile,
  getCheckoutMemo,
  clearCustomerProfileTimer,
  syncOrder,
  setOrders,
  setSyncStatus,
  setSelectedOrderDate,
  onNavigateToOrders,
}) {
  const busyRef = useRef(false);
  const [saving, setSaving] = useState(false);

  async function saveOrder() {
    if (busyRef.current) return;
    busyRef.current = true;
    setSaving(true);

    const { deliveryAddress, note } = getCheckoutMemo();
    const selectedOrderDate = makeDateWithCurrentTime(checkoutDate);
    const now = selectedOrderDate.toISOString();
    const nextOrderId = getNextOrderId(orders, selectedOrderDate);
    const syncClientId = `LOCAL-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const newOrder = {
      orderId: nextOrderId,
      syncClientId,
      clientRequestId: syncClientId,
      sheetSyncStatus: backendEnabled ? "pending" : "synced",
      sheetSyncError: "",
      time: "",
      sellerId,
      seller: seller.name,
      customerId: customer.id,
      customerName: customer.name,
      phone: "",
      total: netTotal,
      paymentStatus,
      cashReceived: paymentSummary.cashReceived,
      changeAmount: paymentSummary.changeAmount,
      outstandingAmount: paymentSummary.outstandingAmount,
      deliveryStatus,
      orderStatus: getOrderStatus(paymentStatus, deliveryStatus),
      deliveryAddress,
      note,
      createdAt: now,
      updatedAt: now,
      items: products.map((product) => ({
        productId: product.id,
        name: product.name,
        amount: product.amount,
        weight: product.weight,
        price: product.price,
      })),
    };

    setSyncStatus((current) => ({ ...current, loading: backendEnabled, error: "" }));
    const profileLinesSnapshot = shouldSyncCustomerProfile ? orderLineItems : null;
    if (shouldSyncCustomerProfile) clearCustomerProfileTimer();

    setOrders((current) => [newOrder, ...current]);
    setSelectedOrderDate(getOrderDateKey(newOrder));
    onNavigateToOrders();
    busyRef.current = false;
    setSaving(false);
    syncOrder(newOrder, { syncProfileLinesSnapshot: profileLinesSnapshot });
  }

  return { saveOrder, saving };
}
