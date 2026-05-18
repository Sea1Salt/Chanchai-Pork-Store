const SCRIPT_URL = import.meta.env.VITE_GOOGLE_SCRIPT_URL || "";
const APP_TOKEN = import.meta.env.VITE_GOOGLE_SCRIPT_TOKEN || "";

export function isGoogleSheetsConfigured() {
  return Boolean(SCRIPT_URL);
}

export async function getInitialData() {
  return request("getInitialData");
}

export async function createOrder(order) {
  return request("createOrder", { order });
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
  if (!SCRIPT_URL) {
    throw new Error("Missing VITE_GOOGLE_SCRIPT_URL");
  }

  const response = await fetch(SCRIPT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      action,
      token: APP_TOKEN,
      ...payload,
    }),
  });

  const data = await response.json();
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || `Google Sheets request failed: ${action}`);
  }

  return data;
}
