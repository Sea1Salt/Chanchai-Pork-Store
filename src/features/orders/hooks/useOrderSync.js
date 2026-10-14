import { createOrder } from "@/services/posApi";

function sameOrderSyncTarget(order, target) {
  return (
    Boolean(target.syncClientId && order.syncClientId === target.syncClientId) ||
    String(order.orderId) === String(target.orderId)
  );
}

function buildOrderPayload(order, { sellerId, generalCustomerId }) {
  return {
    orderId: order.orderId,
    clientRequestId: order.clientRequestId || order.syncClientId || "",
    time: order.time,
    sellerId: order.sellerId || sellerId,
    seller: order.seller,
    customerId: order.customerId || generalCustomerId,
    customerName: order.customerName,
    phone: order.phone,
    total: order.total,
    cashReceived: order.cashReceived,
    paymentStatus: order.paymentStatus,
    deliveryStatus: order.deliveryStatus,
    orderStatus: order.orderStatus,
    deliveryAddress: order.deliveryAddress,
    note: order.note,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: (order.items || []).map((item) => ({
      productId: item.productId,
      name: item.name,
      amount: item.amount,
      weight: item.weight,
      price: item.price,
    })),
  };
}

export default function useOrderSync({
  orders,
  backendEnabled,
  sellerId,
  generalCustomerId,
  setOrders,
  setSelectedViewOrderId,
  setSyncStatus,
  onSynced,
  onError,
  persistCustomerProfile,
}) {
  async function syncOrder(orderSnapshot, { syncProfileLinesSnapshot = null } = {}) {
    setSyncStatus((current) => ({ ...current, loading: backendEnabled, error: "" }));
    setOrders((current) =>
      current.map((order) =>
        sameOrderSyncTarget(order, orderSnapshot)
          ? { ...order, sheetSyncStatus: "pending", sheetSyncError: "" }
          : order
      )
    );

    try {
      let persistedOrder = {
        ...orderSnapshot,
        sheetSyncStatus: backendEnabled ? "pending" : "synced",
        sheetSyncError: "",
      };

      if (backendEnabled) {
        const result = await createOrder(
          buildOrderPayload(orderSnapshot, { sellerId, generalCustomerId })
        );
        persistedOrder = {
          ...orderSnapshot,
          ...(result.order || {}),
          orderId: result.order?.orderId || result.orderId || orderSnapshot.orderId,
          updatedAt: result.order?.updatedAt || result.updatedAt || orderSnapshot.updatedAt,
          sheetSyncStatus: "synced",
          sheetSyncError: "",
        };
        onSynced?.();
      }

      setOrders((current) =>
        current.map((order) =>
          sameOrderSyncTarget(order, orderSnapshot) ? persistedOrder : order
        )
      );
      setSelectedViewOrderId((current) =>
        current === orderSnapshot.orderId ? persistedOrder.orderId : current
      );

      if (syncProfileLinesSnapshot) {
        persistCustomerProfile?.(syncProfileLinesSnapshot, {
          force: true,
          reportGlobalError: false,
        });
      }
      return persistedOrder;
    } catch (error) {
      const syncError = error?.code === "PRODUCT_NOT_FOUND"
        ? "สินค้าบางรายการไม่มีในฐานข้อมูลหรือถูกปิดใช้งาน กรุณาตรวจรายการสินค้าแล้วเปิดบิลใหม่"
        : error?.message || "บันทึกข้อมูลไม่สำเร็จ";
      setOrders((current) =>
        current.map((order) =>
          sameOrderSyncTarget(order, orderSnapshot)
            ? {
                ...order,
                sheetSyncStatus: "failed",
                sheetSyncError: syncError,
              }
            : order
        )
      );
      onError?.(error);
      return null;
    }
  }

  function retryOrderSync(orderId) {
    const order = orders.find((item) => String(item.orderId) === String(orderId));
    if (!order) return;
    syncOrder({ ...order, sheetSyncStatus: "pending", sheetSyncError: "" });
  }

  return { syncOrder, retryOrderSync };
}
