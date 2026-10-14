const POS_API_URL = "/api/pos";
const AUTH_API_URL = "/api/auth";

export function isBackendConfigured() {
  return true;
}

export async function getAuthState() {
  return apiFetch(AUTH_API_URL, { method: "GET" });
}

export async function loginSeller(sellerId, pin) {
  return apiFetch(AUTH_API_URL, {
    method: "POST",
    body: JSON.stringify({ sellerId, pin }),
  });
}

export async function logoutSeller() {
  return apiFetch(AUTH_API_URL, { method: "DELETE" });
}

export async function getInitialData() {
  return request("getInitialData");
}

export async function getSellers() {
  return request("getSellers");
}

export async function createOrder(order) {
  return request("createOrder", { order });
}

export async function updateOrder(order) {
  return request("updateOrder", {
    order: {
      ...order,
      expectedUpdatedAt: order.expectedUpdatedAt || order.updatedAt || "",
    },
  });
}

export async function updateOrderStatus(payload) {
  return request("updateOrderStatus", payload);
}

export async function recordOrderPayment({ orderId, receivedAmount, clientRequestId, expectedUpdatedAt }) {
  return request("recordOrderPayment", { orderId, receivedAmount, clientRequestId, expectedUpdatedAt });
}

export async function deleteOrder({ orderId, expectedUpdatedAt }) {
  return request("deleteOrder", { orderId, expectedUpdatedAt });
}

export async function hardDeleteOrder({ orderId, expectedUpdatedAt, expectedMergedBills, expectedAffectedOrderIds }) {
  return request("hardDeleteOrder", {
    orderId,
    expectedUpdatedAt,
    expectedMergedBills,
    expectedAffectedOrderIds,
    confirmPermanentDelete: true,
  });
}

export async function mergeCustomerBills({ customerId, sourceOrders, clientRequestId }) {
  return request("mergeCustomerBills", { customerId, sourceOrders, clientRequestId });
}

export async function updateMergedBillStatus({ mergedBillId, paymentStatus, expectedUpdatedAt }) {
  return request("updateMergedBillStatus", { mergedBillId, paymentStatus, expectedUpdatedAt });
}

export async function cancelMergedBill({ mergedBillId, expectedUpdatedAt }) {
  return request("cancelMergedBill", { mergedBillId, expectedUpdatedAt });
}

export async function getPorkReceipts(month) {
  return request("getPorkReceipts", { month });
}

export async function getPorkReceivingDashboard(range) {
  return request("getPorkReceivingDashboard", { range });
}

export async function getPorkReceivingWeightBreakdown(range, periodKey = "") {
  return request("getPorkReceivingWeightBreakdown", {
    range,
    ...(range === "monthly" && periodKey ? { periodKey } : {}),
  });
}

export async function createPorkReceipt(receipt) {
  return request("createPorkReceipt", { receipt });
}

export async function updatePorkReceipt(receipt) {
  return request("updatePorkReceipt", {
    receipt: {
      ...receipt,
      expectedUpdatedAt: receipt.expectedUpdatedAt || receipt.updatedAt || "",
    },
  });
}

export async function deletePorkReceipt({ receiptId, expectedUpdatedAt }) {
  return request("deletePorkReceipt", { receiptId, expectedUpdatedAt });
}

export async function upsertCustomer(customer) {
  return request("upsertCustomer", { customer });
}

export async function createSeller(seller) {
  return request("createSeller", { seller });
}

export async function updateSeller(seller) {
  return request("updateSeller", { seller });
}

export async function setSellerActive(id, active) {
  return request("setSellerActive", { id, active });
}

export async function deleteCustomer(id) {
  return request("deleteCustomer", { id });
}

export async function deleteSeller(id) {
  return request("deleteSeller", { id });
}

export async function updateProductPrice(payload) {
  return request("updateProductPrice", payload);
}

export async function updateProductPrices(products) {
  return request("updateProductPrices", { products });
}

export async function getProducts(includeInactive = false) {
  return request("getProducts", { includeInactive });
}

export async function createProduct({ name, price, category = "other" }) {
  return request("createProduct", { name, price, category });
}

export async function deleteProduct(productId) {
  return request("deleteProduct", { productId });
}

async function request(action, payload = {}) {
  const startedAt = Date.now();
  const data = await apiFetch(POS_API_URL, {
    method: "POST",
    body: JSON.stringify({ action, ...payload }),
  });
  const durationMs = Date.now() - startedAt;

  if (import.meta.env.DEV) {
    const serverDuration = Number.isFinite(Number(data.durationMs)) ? ` · server ${data.durationMs}ms` : "";
    console.debug(`[POS API] ${action} completed in ${durationMs}ms${serverDuration}`);
  }

  return data;
}

async function apiFetch(url, options) {
  const response = await fetch(url, {
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    const error = new Error("Backend returned an invalid response.");
    error.code = "INVALID_RESPONSE";
    throw error;
  }

  if (!response.ok || data.ok === false) {
    const error = new Error(data.error || "Backend request failed.");
    error.code = data.code || "REQUEST_FAILED";
    error.status = response.status;
    throw error;
  }

  return data;
}
