export const AUTH_DATA_ACTIONS = Object.freeze([
  "getLoginSellers",
  "loginSeller",
  "getInitialData",
]);

export const POS_ACTION_ROLES = Object.freeze({
  getInitialData: ["Seller", "Manager", "Admin"],
  getSellers: ["Admin"],
  createOrder: ["Seller", "Manager", "Admin"],
  updateOrder: ["Seller", "Manager", "Admin"],
  updateOrderStatus: ["Seller", "Manager", "Admin"],
  recordOrderPayment: ["Seller", "Manager", "Admin"],
  deleteOrder: ["Seller", "Manager", "Admin"],
  hardDeleteOrder: ["Admin"],
  mergeCustomerBills: ["Manager", "Admin"],
  updateMergedBillStatus: ["Manager", "Admin"],
  cancelMergedBill: ["Manager", "Admin"],
  getPorkReceipts: ["Manager", "Admin"],
  getPorkReceivingDashboard: ["Manager", "Admin"],
  getPorkReceivingWeightBreakdown: ["Manager", "Admin"],
  createPorkReceipt: ["Manager", "Admin"],
  updatePorkReceipt: ["Manager", "Admin"],
  deletePorkReceipt: ["Manager", "Admin"],
  upsertCustomer: ["Seller", "Manager", "Admin"],
  deleteCustomer: ["Manager", "Admin"],
  createSeller: ["Admin"],
  updateSeller: ["Admin"],
  setSellerActive: ["Admin"],
  deleteSeller: ["Admin"],
  getProducts: ["Manager", "Admin"],
  createProduct: ["Manager", "Admin"],
  deleteProduct: ["Manager", "Admin"],
  updateProductPrice: ["Manager", "Admin"],
  updateProductPrices: ["Manager", "Admin"],
});

const DATA_ACTIONS = new Set([
  ...AUTH_DATA_ACTIONS,
  ...Object.keys(POS_ACTION_ROLES),
]);

export function assertDataAction(action) {
  const normalizedAction = String(action || "").trim();
  if (DATA_ACTIONS.has(normalizedAction)) return normalizedAction;

  const error = new Error("Unknown action.");
  error.code = "UNKNOWN_ACTION";
  error.statusCode = 400;
  throw error;
}

export function isReadDataAction(action) {
  return [
    "getLoginSellers",
    "getInitialData",
    "getSellers",
    "getPorkReceipts",
    "getPorkReceivingDashboard",
    "getPorkReceivingWeightBreakdown",
    "getProducts",
  ].includes(action);
}
