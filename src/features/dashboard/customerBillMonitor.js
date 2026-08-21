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
  };
}

export function buildCustomerBillMonitor(
  customers = [],
  orders = [],
  generalCustomerId = "GENERAL_CUSTOMER"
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

  orders.forEach((order) => {
    const customerId = String(order?.customerId || "").trim();
    const customerNameKey = normalizeProfileName(order?.customerName);
    let profile;

    if (customerId === generalCustomerId) {
      profile = generalProfile;
    } else if (customerId) {
      profile = profilesById.get(customerId);
      if (!profile) {
        const key = `synthetic:id:${customerId}`;
        profile = profilesByKey.get(key) || syntheticCustomerProfile(key, order);
        profilesByKey.set(key, profile);
      }
    } else if (customerNameKey === normalizeProfileName(ORDER_CATEGORY_GENERAL_LABEL)) {
      profile = generalProfile;
    } else {
      profile = customerNameKey ? profilesByName.get(customerNameKey) : null;
      if (!profile) {
        const key = `synthetic:name:${customerNameKey || "unknown"}`;
        profile = profilesByKey.get(key) || syntheticCustomerProfile(key, order);
        profilesByKey.set(key, profile);
      }
    }

    profile.orders.push(order);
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
      billCount: profile.orders.length,
    });
    category.customerCount += 1;
    category.billCount += profile.orders.length;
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
