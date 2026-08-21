import {
  getCustomerCategoryKey,
  normalizeCustomerCategory,
  normalizeProfileName,
  sortCustomerCategories,
} from "../../domain/pos.js";

export const ORDER_CATEGORY_FILTER_ALL = "all";
export const ORDER_CATEGORY_FILTER_GENERAL = "general";
export const ORDER_CATEGORY_FILTER_UNASSIGNED = "unassigned";
export const ORDER_CATEGORY_GENERAL_LABEL = "ลูกค้าทั่วไป";
export const ORDER_CATEGORY_UNASSIGNED_LABEL = "ยังไม่จัดหมวดหมู่";

function buildCustomerLookup(customers = []) {
  const byId = new Map();
  const byName = new Map();

  customers.forEach((customer) => {
    const id = String(customer?.id || "").trim();
    const nameKey = normalizeProfileName(customer?.name);
    if (id) byId.set(id, customer);
    if (nameKey && !byName.has(nameKey)) byName.set(nameKey, customer);
  });

  return { byId, byName };
}

function categoryFromCustomer(customer) {
  const label = normalizeCustomerCategory(customer?.category);
  const key = getCustomerCategoryKey(label);
  return key
    ? { value: `category:${key}`, key, label, type: "category" }
    : {
        value: ORDER_CATEGORY_FILTER_UNASSIGNED,
        key: ORDER_CATEGORY_FILTER_UNASSIGNED,
        label: ORDER_CATEGORY_UNASSIGNED_LABEL,
        type: "unassigned",
      };
}

function resolveOrderCategoryWithLookup(order, lookup, generalCustomerId) {
  const customerId = String(order?.customerId || "").trim();

  if (customerId === generalCustomerId) {
    return {
      value: ORDER_CATEGORY_FILTER_GENERAL,
      key: ORDER_CATEGORY_FILTER_GENERAL,
      label: ORDER_CATEGORY_GENERAL_LABEL,
      type: "general",
    };
  }

  if (customerId) {
    const customer = lookup.byId.get(customerId);
    return customer ? categoryFromCustomer(customer) : categoryFromCustomer(null);
  }

  const customerNameKey = normalizeProfileName(order?.customerName);
  if (customerNameKey === normalizeProfileName(ORDER_CATEGORY_GENERAL_LABEL)) {
    return {
      value: ORDER_CATEGORY_FILTER_GENERAL,
      key: ORDER_CATEGORY_FILTER_GENERAL,
      label: ORDER_CATEGORY_GENERAL_LABEL,
      type: "general",
    };
  }

  const legacyCustomer = customerNameKey ? lookup.byName.get(customerNameKey) : null;
  return categoryFromCustomer(legacyCustomer);
}

export function resolveOrderCategory(order, customers = [], generalCustomerId = "GENERAL_CUSTOMER") {
  return resolveOrderCategoryWithLookup(order, buildCustomerLookup(customers), generalCustomerId);
}

export function buildOrderCategorySummary(
  orders = [],
  customers = [],
  generalCustomerId = "GENERAL_CUSTOMER"
) {
  const lookup = buildCustomerLookup(customers);
  const countsByKey = new Map();
  let generalCount = 0;
  let unassignedCount = 0;

  orders.forEach((order) => {
    const resolved = resolveOrderCategoryWithLookup(order, lookup, generalCustomerId);
    if (resolved.type === "general") {
      generalCount += 1;
      return;
    }
    if (resolved.type === "unassigned") {
      unassignedCount += 1;
      return;
    }

    const current = countsByKey.get(resolved.key);
    countsByKey.set(resolved.key, {
      key: resolved.key,
      value: resolved.value,
      label: current?.label || resolved.label,
      count: Number(current?.count || 0) + 1,
    });
  });

  const categories = sortCustomerCategories(
    Array.from(countsByKey.values()).map((category) => category.label)
  ).map((label) => countsByKey.get(getCustomerCategoryKey(label)));

  return {
    totalCount: orders.length,
    categories,
    generalCount,
    unassignedCount,
  };
}

export function orderMatchesCategoryFilter(
  order,
  filterValue,
  customers = [],
  generalCustomerId = "GENERAL_CUSTOMER"
) {
  if (!filterValue || filterValue === ORDER_CATEGORY_FILTER_ALL) return true;
  return resolveOrderCategory(order, customers, generalCustomerId).value === filterValue;
}

export function orderCategoryFilterIsAvailable(filterValue, summary) {
  if (!filterValue || filterValue === ORDER_CATEGORY_FILTER_ALL) return true;
  if (filterValue === ORDER_CATEGORY_FILTER_GENERAL) return summary.generalCount > 0;
  if (filterValue === ORDER_CATEGORY_FILTER_UNASSIGNED) return summary.unassignedCount > 0;
  return summary.categories.some((category) => category.value === filterValue);
}

function orderMatchesStatusFilter(order, statusFilter) {
  if (!statusFilter || statusFilter === "all") return true;
  if (statusFilter === "needs_action") return order.orderStatus === "active";
  if (statusFilter === "completed") return order.orderStatus === "completed";
  if (statusFilter === "unpaid") return order.paymentStatus === "unpaid";
  if (statusFilter === "pending") return order.deliveryStatus === "pending";
  if (statusFilter === "pickup") return order.deliveryStatus === "pickup";
  if (statusFilter === "delivered") return order.deliveryStatus === "delivered";
  if (statusFilter === "cancelled") return order.orderStatus === "cancelled";
  return true;
}

export function filterOrdersForList({
  orders = [],
  search = "",
  statusFilter = "all",
  categoryFilter = ORDER_CATEGORY_FILTER_ALL,
  customers = [],
  generalCustomerId = "GENERAL_CUSTOMER",
} = {}) {
  const query = String(search || "").trim().toLocaleLowerCase("th-TH");
  const lookup = buildCustomerLookup(customers);
  return orders.filter((order) => {
    const matchesSearch = !query || [order.orderId, order.customerName, order.seller]
      .some((value) => String(value || "").toLocaleLowerCase("th-TH").includes(query));
    return (
      matchesSearch &&
      orderMatchesStatusFilter(order, statusFilter) &&
      (
        !categoryFilter ||
        categoryFilter === ORDER_CATEGORY_FILTER_ALL ||
        resolveOrderCategoryWithLookup(order, lookup, generalCustomerId).value === categoryFilter
      )
    );
  });
}
