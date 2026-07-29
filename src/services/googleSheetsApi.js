const POS_API_URL = "/api/pos";
const AUTH_API_URL = "/api/auth";

export function isGoogleSheetsConfigured() {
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

export async function upsertCustomer(customer) {
  return request("upsertCustomer", { customer });
}

export async function upsertSeller(seller) {
  return request("upsertSeller", { seller });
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
