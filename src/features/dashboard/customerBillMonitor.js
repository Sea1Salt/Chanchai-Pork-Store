import {
  getCustomerCategoryKey,
  getOrderDateKey,
  normalizeCustomerCategory,
  normalizeProfileName,
  sortCustomerCategories,
} from "../../domain/pos.js";
import {
  ORDER_CATEGORY_FILTER_GENERAL,
  ORDER_CATEGORY_FILTER_UNASSIGNED,
  ORDER_CATEGORY_GENERAL_LABEL,
  ORDER_CATEGORY_UNASSIGNED_LABEL,
} from "../orders/orderCategory.js";
import { activeMergedSourceOrderIds, normalizeMergedBills } from "../merged-bills/mergedBills.js";

function getOrderTimestamp(order) {
  const value = order?.createdAt || order?.updatedAt;
  const timestamp = value ? new Date(value).getTime() : Number.NaN;
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export function sortOrdersNewestFirst(orders = []) {
  return [...orders].sort((left, right) => {
    const timestampDifference = getOrderTimestamp(right) - getOrderTimestamp(left);
    if (timestampDifference) return timestampDifference;

    const dateDifference = getOrderDateKey(right).localeCompare(getOrderDateKey(left));
    if (dateDifference) return dateDifference;
    return String(right?.orderId || "").localeCompare(String(left?.orderId || ""), "th-TH", {
      numeric: true,
      sensitivity: "base",
    });
  });
}

function currentCustomerProfile(customer) {
  const category = normalizeCustomerCategory(customer?.category);
  const categoryKey = getCustomerCategoryKey(category);
  return {
    key: `customer:${String(customer.id)}`,
    id: String(customer.id),
    name: String(customer.name || "-").trim() || "-",
    categoryKey: categoryKey ? `category:${categoryKey}` : ORDER_CATEGORY_FILTER_UNASSIGNED,
    categoryLabel: category || ORDER_CATEGORY_UNASSIGNED_LABEL,
    synthetic: false,
    systemProfile: false,
    orders: [],
    mergedBills: [],
  };
}

function syntheticCustomerProfile(key, order) {
  const historicalName = String(order?.customerName || "").trim();
  const historicalId = String(order?.customerId || "").trim();
  return {
    key,
    id: historicalId,
    name: historicalName || (historicalId ? `ลูกค้าที่ถูกลบ (${historicalId})` : "ไม่ทราบชื่อลูกค้า"),
    categoryKey: ORDER_CATEGORY_FILTER_UNASSIGNED,
    categoryLabel: ORDER_CATEGORY_UNASSIGNED_LABEL,
    synthetic: true,
    systemProfile: false,
    orders: [],
    mergedBills: [],
  };
}

export function buildCustomerBillMonitor(
  customers = [],
  orders = [],
  generalCustomerId = "GENERAL_CUSTOMER",
  mergedBills = []
) {
  const profilesByKey = new Map();
  const profilesById = new Map();
  const profilesByName = new Map();

  const generalProfile = {
    key: `customer:${generalCustomerId}`,
    id: generalCustomerId,
    name: ORDER_CATEGORY_GENERAL_LABEL,
    categoryKey: ORDER_CATEGORY_FILTER_GENERAL,
    categoryLabel: ORDER_CATEGORY_GENERAL_LABEL,
    synthetic: false,
    systemProfile: true,
    orders: [],
    mergedBills: [],
  };
  profilesByKey.set(generalProfile.key, generalProfile);

  customers.forEach((customer) => {
    const id = String(customer?.id || "").trim();
    if (!id || id === generalCustomerId) return;
    const profile = currentCustomerProfile(customer);
    profilesByKey.set(profile.key, profile);
    profilesById.set(id, profile);
    const nameKey = normalizeProfileName(profile.name);
    if (nameKey && !profilesByName.has(nameKey)) profilesByName.set(nameKey, profile);
  });

  function findProfileForBill(bill) {
    const customerId = String(bill?.customerId || "").trim();
    const customerNameKey = normalizeProfileName(bill?.customerName);
    if (customerId === generalCustomerId) return generalProfile;
    if (customerId) {
      const current = profilesById.get(customerId);
      if (current) return current;
      const key = `synthetic:id:${customerId}`;
      const synthetic = profilesByKey.get(key) || syntheticCustomerProfile(key, bill);
      profilesByKey.set(key, synthetic);
      return synthetic;
    }
    if (customerNameKey === normalizeProfileName(ORDER_CATEGORY_GENERAL_LABEL)) return generalProfile;
    const current = customerNameKey ? profilesByName.get(customerNameKey) : null;
    if (current) return current;
    const key = `synthetic:name:${customerNameKey || "unknown"}`;
    const synthetic = profilesByKey.get(key) || syntheticCustomerProfile(key, bill);
    profilesByKey.set(key, synthetic);
    return synthetic;
  }

  const lockedSourceOrderIds = activeMergedSourceOrderIds(mergedBills);
  orders.forEach((order) => {
    if (lockedSourceOrderIds.has(String(order?.orderId || ""))) return;
    const profile = findProfileForBill(order);
    profile.orders.push(order);
  });

  normalizeMergedBills(mergedBills)
    .filter((bill) => bill.status === "active")
    .forEach((bill) => {
      const profile = findProfileForBill(bill);
      profile.mergedBills.push(bill);
    });

  const categoryLabelsByKey = new Map();
  const categoriesByKey = new Map();
  profilesByKey.forEach((profile) => {
    if (profile.categoryKey.startsWith("category:") && !categoryLabelsByKey.has(profile.categoryKey)) {
      categoryLabelsByKey.set(profile.categoryKey, profile.categoryLabel);
    }
    const category = categoriesByKey.get(profile.categoryKey) || {
      key: profile.categoryKey,
      label: profile.categoryLabel,
      type: profile.categoryKey === ORDER_CATEGORY_FILTER_GENERAL
        ? "general"
        : profile.categoryKey === ORDER_CATEGORY_FILTER_UNASSIGNED
          ? "unassigned"
          : "category",
      customers: [],
      customerCount: 0,
      billCount: 0,
    };
    category.customers.push({
      ...profile,
      orders: sortOrdersNewestFirst(profile.orders),
      mergedBills: sortOrdersNewestFirst(profile.mergedBills),
      billCount: profile.orders.length + profile.mergedBills.length,
    });
    category.customerCount += 1;
    category.billCount += profile.orders.length + profile.mergedBills.length;
    categoriesByKey.set(profile.categoryKey, category);
  });

  categoriesByKey.forEach((category) => {
    category.customers.sort((left, right) =>
      left.name.localeCompare(right.name, "th-TH", { numeric: true, sensitivity: "base" })
    );
  });

  const normalCategoryLabels = sortCustomerCategories(Array.from(categoryLabelsByKey.values()));
  const categories = [categoriesByKey.get(ORDER_CATEGORY_FILTER_GENERAL)].filter(Boolean);
  normalCategoryLabels.forEach((label) => {
    const category = categoriesByKey.get(`category:${getCustomerCategoryKey(label)}`);
    if (category) categories.push(category);
  });
  const unassigned = categoriesByKey.get(ORDER_CATEGORY_FILTER_UNASSIGNED);
  if (unassigned) categories.push(unassigned);

  return {
    categories,
    categoryByKey: new Map(categories.map((category) => [category.key, category])),
  };
}
