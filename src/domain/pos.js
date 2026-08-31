import { parseNumericExpression } from "./numericExpression.js";

export function buildDraftPrices(productRows = []) {
  return productRows.reduce((draft, product) => {
    draft[product.id] = String(product.price || 0);
    return draft;
  }, {});
}

export function buildDefaultCustomPrices(productRows = []) {
  return productRows.reduce((prices, product) => {
    prices[product.id] = Number(product.price || 0);
    return prices;
  }, {});
}

export function safeJsonParse(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function pickFirstValue(row = {}, keys = []) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== "") {
      return row[key];
    }
  }
  return "";
}

export function parseCustomPrices(value) {
  if (!value) return {};
  const rawPrices = typeof value === "string" ? safeJsonParse(value, {}) : value;
  if (!rawPrices || typeof rawPrices !== "object" || Array.isArray(rawPrices)) return {};

  return Object.keys(rawPrices).reduce((prices, productId) => {
    const price = Number(rawPrices[productId] || 0);
    if (Number.isFinite(price) && price > 0) prices[productId] = price;
    return prices;
  }, {});
}

export function serializeProfileCustomPrices(prices, productIds) {
  return JSON.stringify({ ...(prices || {}), __savedProducts: productIds || [] });
}

export function parseSavedProductIds(value) {
  const parsed = Array.isArray(value) ? value : safeJsonParse(value, []);
  if (!Array.isArray(parsed)) return [];
  return [...new Set(parsed.map((id) => String(id || "").trim()).filter(Boolean))];
}

export function serializeSavedProductIds(productIds) {
  return JSON.stringify(productIds || []);
}

export function parseSavedCustomProducts(value) {
  const parsed = Array.isArray(value) ? value : safeJsonParse(value, []);
  if (!Array.isArray(parsed)) return [];

  const seen = new Set();
  return parsed.reduce((items, item) => {
    if (items.length >= 50) return items;
    if (!item || typeof item !== "object") return items;

    const id = String(item.id || "").trim();
    const name = String(item.name || "").trim().replace(/\s+/g, " ");
    if (
      !/^CUSTOM_[A-Za-z0-9_-]+$/.test(id) ||
      id.length > 80 ||
      !name ||
      name.length > 160 ||
      seen.has(id)
    ) {
      return items;
    }

    seen.add(id);
    items.push({
      id,
      name,
      price: 0,
      basePrice: 0,
      category: "other",
      imageKey: "processed",
      imageUrl: "",
      isCustomItem: true,
    });
    return items;
  }, []);
}

export function serializeSavedCustomProducts(products) {
  const savedProducts = parseSavedCustomProducts(products).map(({ id, name }) => ({ id, name }));
  return JSON.stringify(savedProducts);
}

export function normalizeProfileName(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("th-TH");
}

export const CUSTOMER_CATEGORY_MAX_LENGTH = 80;
export const CUSTOMER_CATEGORY_ALL = "all";
export const CUSTOMER_CATEGORY_UNASSIGNED = "unassigned";
export const CUSTOMER_CATEGORY_UNASSIGNED_LABEL = "ยังไม่จัดหมวดหมู่";

export function normalizeCustomerCategory(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

export function getCustomerCategoryKey(value) {
  return normalizeCustomerCategory(value).toLocaleLowerCase("th-TH");
}

export function getCustomerCategoryFilterValue(value) {
  const key = getCustomerCategoryKey(value);
  return key ? `category:${key}` : CUSTOMER_CATEGORY_UNASSIGNED;
}

export function getCustomerCategoryValidationError(value) {
  const category = normalizeCustomerCategory(value);
  return category.length > CUSTOMER_CATEGORY_MAX_LENGTH
    ? `หมวดหมู่ต้องไม่เกิน ${CUSTOMER_CATEGORY_MAX_LENGTH} ตัวอักษร`
    : "";
}

export function dedupeCustomerCategories(values = []) {
  const categoriesByKey = new Map();
  values.forEach((value) => {
    const category = normalizeCustomerCategory(value);
    const key = getCustomerCategoryKey(category);
    if (key && !categoriesByKey.has(key)) categoriesByKey.set(key, category);
  });
  return Array.from(categoriesByKey.values());
}

export function sortCustomerCategories(values = []) {
  return [...values].sort((left, right) =>
    String(left).localeCompare(String(right), "th-TH", { sensitivity: "base", numeric: true })
  );
}

export function countCustomerCategories(customers = []) {
  const countsByKey = new Map();
  let unassignedCount = 0;

  customers.forEach((customer) => {
    if (!customer || customer.systemProfile) return;
    const category = normalizeCustomerCategory(customer.category);
    const key = getCustomerCategoryKey(category);
    if (!key) {
      unassignedCount += 1;
      return;
    }

    const current = countsByKey.get(key);
    countsByKey.set(key, {
      key,
      label: current?.label || category,
      count: Number(current?.count || 0) + 1,
    });
  });

  const categories = sortCustomerCategories(
    Array.from(countsByKey.values()).map((item) => item.label)
  ).map((label) => countsByKey.get(getCustomerCategoryKey(label)));

  return { categories, unassignedCount };
}

export function customerMatchesCategoryFilter(customer, filterValue = CUSTOMER_CATEGORY_ALL) {
  if (customer?.systemProfile) return true;
  if (filterValue === CUSTOMER_CATEGORY_ALL) return true;
  if (filterValue === CUSTOMER_CATEGORY_UNASSIGNED) {
    return !getCustomerCategoryKey(customer?.category);
  }
  return filterValue === getCustomerCategoryFilterValue(customer?.category);
}

export function readSavedProductIds(customer = {}) {
  const savedProducts = parseSavedProductIds(customer.savedProducts || customer.savedProductIds);
  if (savedProducts.length > 0) return savedProducts;
  const rawCustomPrices = typeof customer.customPrices === "string"
    ? safeJsonParse(customer.customPrices, {})
    : customer.customPrices || {};
  return parseSavedProductIds(rawCustomPrices.__savedProducts);
}

function parsePositiveExpression(value) {
  return parseNumericExpression(value);
}

export function parseAmountExpression(value) {
  return parsePositiveExpression(value);
}

export function parseWeightExpression(value) {
  return parsePositiveExpression(value);
}

export function parsePositiveNumber(value) {
  const number = Number(String(value ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(number) && number > 0 ? number : 0;
}

export function formatInputNumber(value, maximumFractionDigits = 2) {
  return Number(value || 0).toLocaleString(undefined, { maximumFractionDigits });
}

export function getOrderLineDrivers(line = {}) {
  if (Array.isArray(line.drivers)) return line.drivers;
  return parseNumericExpression(line.price) > 0 ? ["price"] : [];
}

export function roundOrderLineAmount(value) {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(amount)) * 8;
  return Math.floor(amount + 0.5 + tolerance);
}

export function calculateOrderLine(line = {}, { roundAmount = false } = {}) {
  const drivers = getOrderLineDrivers(line);
  let amount = parseNumericExpression(line.amount);
  let weight = parseNumericExpression(line.weight);
  let price = parseNumericExpression(line.price);
  let mode = "manual";

  if (roundAmount) amount = roundOrderLineAmount(amount);

  if (drivers.includes("amount") && drivers.includes("price")) {
    mode = "amount-price";
    weight = amount > 0 && price > 0 ? amount / price : 0;
  } else if (drivers.includes("weight") && drivers.includes("price")) {
    mode = "weight-price";
    amount = weight > 0 && price > 0 ? weight * price : 0;
  } else if (drivers.includes("amount") && drivers.includes("weight")) {
    mode = "amount-weight";
    price = amount > 0 && weight > 0 ? amount / weight : 0;
  }

  if (roundAmount) amount = roundOrderLineAmount(amount);
  weight = Math.round((weight + Number.EPSILON) * 1_000) / 1_000;
  return { amount, weight, price, mode, drivers };
}

export function calculateSalesOrderLine(line = {}) {
  return calculateOrderLine(line, { roundAmount: true });
}

export {
  commitNumericExpression,
  evaluateNumericExpression,
  hasArithmeticOperator,
  limitExpressionFractionDigits,
  parseNumericExpression,
} from "./numericExpression.js";

export function uniqueById(rows = []) {
  const byId = new Map();
  rows.forEach((row) => {
    if (!row?.id) return;
    byId.set(String(row.id), row);
  });
  return Array.from(byId.values());
}

export function getNextEntityId(rows, prefix) {
  const maxNumber = rows.reduce((max, row) => {
    const id = String(row?.id || "");
    if (!id.startsWith(prefix)) return max;

    const numericPart = Number(id.slice(prefix.length));
    return Number.isFinite(numericPart) ? Math.max(max, numericPart) : max;
  }, 0);

  return `${prefix}${String(maxNumber + 1).padStart(3, "0")}`;
}

export function normalizeSellers(rows = []) {
  return uniqueById(rows).map((seller) => ({
    ...seller,
    id: String(seller.id || ""),
    name: String(seller.name || ""),
    role: String(seller.role || "Seller"),
    todayOrders: Number(seller.todayOrders || 0),
  }));
}

export function normalizeCustomers(rows = []) {
  return uniqueById(rows).map((customer) => ({
    ...customer,
    id: String(customer.id || ""),
    name: String(customer.name || ""),
    address: String(customer.address || ""),
    note: String(customer.note || ""),
    category: normalizeCustomerCategory(customer.category),
    customPrices: parseCustomPrices(customer.customPrices),
    savedProductIds: readSavedProductIds(customer),
    savedCustomProducts: parseSavedCustomProducts(customer.savedCustomProducts),
  }));
}

export function normalizeOrders(rows = []) {
  return rows.map((order) => ({
    ...order,
    orderId: String(pickFirstValue(order, ["orderId", "orderID", "order_id", "Order ID", "OrderID", "เลขที่บิล", "id"])),
    time: String(order.time || ""),
    seller: String(order.seller || ""),
    customerName: String(order.customerName || ""),
    paymentStatus: String(order.paymentStatus || ""),
    deliveryStatus: String(order.deliveryStatus || ""),
    orderStatus: String(order.orderStatus || ""),
    deliveryAddress: String(order.deliveryAddress || ""),
    note: String(order.note || ""),
    total: Number(order.total || 0),
    ...(Object.prototype.hasOwnProperty.call(order, "cashReceived") && order.cashReceived !== "" && order.cashReceived != null
      ? { cashReceived: Number(order.cashReceived || 0) }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(order, "changeAmount") && order.changeAmount !== "" && order.changeAmount != null
      ? { changeAmount: Number(order.changeAmount || 0) }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(order, "outstandingAmount") && order.outstandingAmount !== "" && order.outstandingAmount != null
      ? { outstandingAmount: Number(order.outstandingAmount || 0) }
      : {}),
    items: (order.items || []).map((item) => ({
      ...item,
      productId: String(item.productId || ""),
      name: String(item.name || ""),
      amount: Number(item.amount || 0),
      weight: Number(item.weight || 0),
      price: Number(item.price || 0),
    })),
  }));
}

export function formatDateKey(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return formatDateKey(new Date());

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function makeDateWithCurrentTime(dateKey, now = new Date()) {
  const [year, month, day] = String(dateKey || "").split("-").map(Number);
  if (!year || !month || !day) return now;

  return new Date(
    year,
    month - 1,
    day,
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds()
  );
}

export function getOrderDateKey(order) {
  const dateSource = order.createdAt || order.updatedAt;
  if (dateSource) {
    const date = new Date(dateSource);
    if (!Number.isNaN(date.getTime())) return formatDateKey(date);
  }

  const idDate = String(order.orderId || "").match(/(\d{4})(\d{2})(\d{2})/);
  if (idDate) return `${idDate[1]}-${idDate[2]}-${idDate[3]}`;
  return formatDateKey(new Date());
}

export function getOrderTimeLabel(order) {
  const time = String(order?.time || "").trim();
  return time === "ตอนนี้" ? "" : time;
}

export function formatOrderDatePart(dateInput = new Date()) {
  return formatDateKey(dateInput).replace(/-/g, "");
}

export function getNextOrderId(orders, dateInput = new Date()) {
  const orderDateKey = formatDateKey(dateInput);
  const orderDatePart = formatOrderDatePart(dateInput);
  const orderPrefix = `ORD-${orderDatePart}-`;
  const todayOrders = orders.filter((order) => getOrderDateKey(order) === orderDateKey);
  const maxRunningNumber = orders.reduce((max, order) => {
    const orderId = String(order.orderId || "");
    if (!orderId.startsWith(orderPrefix)) return max;
    const runningNumber = Number(orderId.slice(orderPrefix.length));
    return Number.isFinite(runningNumber) ? Math.max(max, runningNumber) : max;
  }, 0);

  const nextRunningNumber = Math.max(maxRunningNumber, todayOrders.length) + 1;
  return `${orderPrefix}${String(nextRunningNumber).padStart(3, "0")}`;
}

export function formatThaiDate(dateKey) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return dateKey;
  return date.toLocaleDateString("th-TH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatThaiMonth(dateKey) {
  const [year, month] = String(dateKey).split("-").map(Number);
  const date = new Date(year, month - 1, 1);
  if (Number.isNaN(date.getTime())) return dateKey;
  return date.toLocaleDateString("th-TH", { month: "long", year: "numeric" });
}

export function shiftMonth(dateKey, delta) {
  const [year, month] = String(dateKey).split("-").map(Number);
  return formatDateKey(new Date(year, month - 1 + delta, 1));
}

export function buildCalendarDays(dateKey, summary, today = new Date()) {
  const [year, month] = String(dateKey).split("-").map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: startOffset }, () => null);

  for (let day = 1; day <= daysInMonth; day += 1) {
    const currentKey = formatDateKey(new Date(year, month - 1, day));
    days.push({
      key: currentKey,
      day,
      isToday: currentKey === formatDateKey(today),
      summary: summary[currentKey] || null,
    });
  }
  return days;
}

export function getOrdersKg(orderRows) {
  return orderRows
    .flatMap((order) => order.items || [])
    .reduce((sum, item) => sum + Number(item.weight || 0), 0);
}

export function buildDashboardTrendData(range, orderRows, now = new Date()) {
  if (range === "monthly") {
    return Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now);
      date.setMonth(date.getMonth() - (11 - index), 1);
      const matchingOrders = orderRows.filter((order) => {
        const orderDate = new Date(getOrderDateKey(order));
        return orderDate.getFullYear() === date.getFullYear() && orderDate.getMonth() === date.getMonth();
      });
      return {
        label: date.toLocaleDateString("th-TH", { month: "short" }),
        value: matchingOrders.reduce((sum, order) => sum + Number(order.total || 0), 0),
        count: matchingOrders.length,
        kg: getOrdersKg(matchingOrders),
      };
    });
  }

  if (range === "yearly") {
    return Array.from({ length: 5 }, (_, index) => {
      const year = now.getFullYear() - (4 - index);
      const matchingOrders = orderRows.filter(
        (order) => new Date(getOrderDateKey(order)).getFullYear() === year
      );
      return {
        label: String(year + 543),
        value: matchingOrders.reduce((sum, order) => sum + Number(order.total || 0), 0),
        count: matchingOrders.length,
        kg: getOrdersKg(matchingOrders),
      };
    });
  }

  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date(now);
    date.setDate(date.getDate() - (13 - index));
    const key = formatDateKey(date);
    const matchingOrders = orderRows.filter((order) => getOrderDateKey(order) === key);
    return {
      label: date.toLocaleDateString("th-TH", { day: "numeric", month: "short" }),
      value: matchingOrders.reduce((sum, order) => sum + Number(order.total || 0), 0),
      count: matchingOrders.length,
      kg: getOrdersKg(matchingOrders),
    };
  });
}

export function formatReceiptDate(value) {
  const date = value ? new Date(value) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  return safeDate.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
}

function getCurrencyTolerance(value) {
  return Number.EPSILON * Math.max(1, Math.abs(Number(value) || 0)) * 8;
}

function normalizeSignedZero(value) {
  return Object.is(value, -0) ? 0 : value;
}

export function getBillRounding(subtotalValue, totalValue) {
  const subtotal = Number(subtotalValue || 0);
  const total = Number(totalValue || 0);
  const difference = total - subtotal;
  const tolerance = getCurrencyTolerance(Math.max(Math.abs(subtotal), Math.abs(total)));
  if (!Number.isFinite(difference) || Math.abs(difference) <= tolerance) {
    return { roundingAmount: 0, roundingDirection: "none" };
  }
  return {
    roundingAmount: Math.round(Math.abs(difference) * 1_000_000) / 1_000_000,
    roundingDirection: difference > 0 ? "up" : "down",
  };
}

export function getBillTotals(subtotalValue, savedTotal) {
  const parsedSubtotal = Number(subtotalValue || 0);
  const subtotal = normalizeSignedZero(Number.isFinite(parsedSubtotal) ? parsedSubtotal : 0);
  const hasSavedTotal = savedTotal !== undefined && savedTotal !== null && savedTotal !== "";
  const parsedSavedTotal = Number(savedTotal || 0);
  const nearestWhole = Math.round(subtotal);
  const defaultTotal = Math.abs(subtotal - nearestWhole) <= getCurrencyTolerance(subtotal)
    ? nearestWhole
    : subtotal;
  const total = normalizeSignedZero(hasSavedTotal && Number.isFinite(parsedSavedTotal)
    ? parsedSavedTotal
    : defaultTotal);
  return { subtotal, total, ...getBillRounding(subtotal, total) };
}

export function getReceiptTotals(items, savedTotal) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totals = getBillTotals(subtotal, savedTotal);
  return {
    subtotal: totals.subtotal,
    total: totals.total,
    roundingAmount: totals.roundingAmount,
    roundingDirection: totals.roundingDirection,
  };
}
