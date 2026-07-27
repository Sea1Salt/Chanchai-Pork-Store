const SPREADSHEET_ID = "1kfGZhaoCX6SjoILRo9EQwxuJXv8lCNohQ9FmWDitJrk";
const APP_TOKEN_PROPERTY = "PORK_POS_APP_TOKEN";
const LOCK_TIMEOUT_MS = 30000;
const MAX_TEXT_LENGTH = 500;

const SHEETS = {
  Sellers: ["id", "name", "role", "todayOrders", "pin", "active"],
  Customers: ["id", "name", "address", "note", "active", "customPrices", "savedProducts"],
  Products: ["id", "name", "price", "imageKey", "active"],
  Orders: [
    "orderId",
    "time",
    "seller",
    "customerName",
    "phone",
    "total",
    "paymentStatus",
    "deliveryStatus",
    "orderStatus",
    "deliveryAddress",
    "note",
    "createdAt",
    "updatedAt",
  ],
  OrderItems: ["orderId", "productId", "name", "amount", "weight", "price"],
  AuditLog: ["timestamp", "action", "ok", "entityType", "entityId", "code"],
};

const PRODUCT_CATALOG = [
  ["P007", "อะไหล่", 0, "bone", true],
  ["P008", "เล้ง", 0, "bone", true],
  ["P004", "ซี่โครง", 140, "ribs", true],
  ["P009", "ซี่โครงอ่อน", 0, "ribs", true],
  ["P005", "สันนอก", 155, "loin", true],
  ["P010", "สันใน", 0, "tenderloin", true],
  ["P002", "สันคอ", 165, "neck", true],
  ["P001", "สามชั้น", 180, "belly", true],
  ["P006", "สะโพกชายสัน", 145, "leg", true],
  ["P011", "คอหมู", 0, "neck", true],
  ["P012", "กระดูกอ่อน/แก้ว", 0, "bone", true],
  ["P013", "มัน", 0, "fat", true],
  ["P014", "ขาเลาะ", 0, "leg", true],
  ["P015", "ขาหน้า", 0, "leg", true],
  ["P016", "ขาหลัง", 0, "leg", true],
  ["P017", "คากิ", 0, "leg", true],
  ["P018", "คาจัก", 0, "leg", true],
  ["P019", "หนังสด", 0, "skin", true],
  ["P020", "หนังเผา", 0, "skin", true],
  ["P021", "น้ำมันแห", 0, "fat", true],
  ["P003", "บดหยาบ", 150, "minced", true],
  ["P022", "บดละเอียด", 0, "minced", true],
  ["P023", "หั่นหน้า", 0, "cuts", true],
  ["P024", "หั่นสะโพก", 0, "cuts", true],
  ["P025", "บะแซะ", 0, "cuts", true],
  ["P026", "ลูกๆสามชั้น", 0, "belly", true],
  ["P027", "ลูกๆเนื้อขา", 0, "leg", true],
  ["P028", "ลูกสันใน", 0, "tenderloin", true],
  ["P029", "ไส้อ่อน", 0, "intestine", true],
  ["P030", "ตับ", 0, "liver", true],
  ["P031", "แก้ม", 0, "offal", true],
  ["P032", "ลิ้น", 0, "offal", true],
  ["P033", "หัวใจ", 0, "offal", true],
  ["P034", "กะเพาะสด", 0, "stomach", true],
  ["P035", "กะเพาะลวก", 0, "stomach", true],
  ["P036", "เซี่ยงจี๊", 0, "liver", true],
  ["P037", "หัวไส้", 0, "intestine", true],
  ["P038", "หมูหมัก", 0, "marinated", true],
  ["P039", "หมูเด้ง", 0, "processed", true],
  ["P040", "ลูกชิ้น", 0, "meatball", true],
  ["P041", "กุนเชียง", 0, "sausage", true],
  ["P042", "สันคอชาบูถาดใหญ่", 0, "shabu", true],
  ["P043", "สามชั้นชาบูถาดใหญ่", 0, "shabu", true],
  ["P044", "สันนอกชาบูถาดใหญ่", 0, "shabu", true],
  ["P045", "สามชั้นปิ้งย่าง", 0, "grill", true],
  ["P046", "สันคอปิ้งย่าง", 0, "grill", true],
  ["P047", "สันคอชาบูถาดเล็ก", 0, "shabu", true],
  ["P048", "สามชั้นชาบูถาดเล็ก", 0, "shabu", true],
  ["P049", "นารูโตะ", 0, "naruto", true],
  ["P050", "เบค่อน", 0, "bacon", true],
  ["P051", "เต้าหู้ชีส", 0, "tofu", true],
];

const STARTER_ROWS = {
  Sellers: [
    ["S001", "พี่ A", "Seller", 18, "1234", true],
    ["S002", "พี่ B", "Seller", 12, "5678", true],
    ["S003", "Admin", "Admin", 31, "0000", true],
  ],
  Customers: [
    ["C001", "คุณแดง", "ตลาดเช้า ซอย 4", "ส่งช่วงเย็น", true, "{}"],
    ["C002", "ร้านป้าอร", "ร้านอาหารปากซอย", "รับทุกวันจันทร์", true, "{}"],
    ["C003", "คุณบอย", "หมู่บ้านสวนดี", "ชอบหมูบด", true, "{}"],
  ],
  Products: PRODUCT_CATALOG,
};

function setupDatabase() {
  const spreadsheet = getSpreadsheet_();

  Object.keys(SHEETS).forEach((sheetName) => {
    const sheet = spreadsheet.getSheetByName(sheetName) || spreadsheet.insertSheet(sheetName);
    const headers = SHEETS[sheetName];

    sheet.clear();
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#FEE2E2");
    sheet.autoResizeColumns(1, headers.length);

    if (STARTER_ROWS[sheetName]) {
      const starterRows = STARTER_ROWS[sheetName].map((row) =>
        headers.map((header, index) => {
          if (row[index] !== undefined) return row[index];
          if (header === "customPrices") return "{}";
          if (header === "savedProducts") return "[]";
          return "";
        })
      );
      sheet.getRange(2, 1, starterRows.length, headers.length).setValues(starterRows);
    }
  });

  removeObsoleteSheets_(spreadsheet);

  return { ok: true, message: "Pork POS database sheets are ready." };
}

function backupDatabase() {
  const spreadsheet = getSpreadsheet_();
  const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  const backup = DriveApp.getFileById(spreadsheet.getId()).makeCopy(`${spreadsheet.getName()}-backup-${timestamp}`);
  return { ok: true, backupId: backup.getId(), backupName: backup.getName() };
}

function cleanupTestData() {
  const removed = withScriptLock_(() => {
    const removed = {
      customers: deleteRowsByPrefix_("Customers", "id", "TST-"),
      sellers: deleteRowsByPrefix_("Sellers", "id", "TST-"),
      orders: deleteOrdersByPrefix_("TST-"),
    };
    return removed;
  });
  audit_("cleanupTestData", true, "maintenance", "TST-", "OK");
  return { ok: true, removed };
}

function migrateDatabase() {
  const spreadsheet = getSpreadsheet_();
  const result = {};

  Object.keys(SHEETS).forEach((sheetName) => {
    const sheet = spreadsheet.getSheetByName(sheetName) || spreadsheet.insertSheet(sheetName);
    result[sheetName] = alignSheetSchema_(sheetName, sheet);
  });

  result.removed = removeObsoleteSheets_(spreadsheet);

  return { ok: true, message: "Pork POS database schema is aligned.", sheets: result };
}

function repairProductCatalog() {
  const result = withScriptLock_(() => {
    const sheet = getSheet_("Products");
    ensureSheetHeaders_("Products", sheet);

    const headers = SHEETS.Products;
    const idIndex = headers.indexOf("id");
    const priceIndex = headers.indexOf("price");
    const activeIndex = headers.indexOf("active");
    const values = sheet.getDataRange().getValues();
    const existingById = {};
    const duplicateIds = [];
    const extraRows = [];
    const catalogIds = PRODUCT_CATALOG.reduce((ids, row) => {
      ids[String(row[idIndex])] = true;
      return ids;
    }, {});

    values.slice(1).forEach((row) => {
      if (!row.some((cell) => cell !== "")) return;

      const record = headers.reduce((data, header, index) => {
        data[header] = row[index];
        return data;
      }, {});
      const id = String(record.id || "").trim();

      if (!id) {
        extraRows.push(headers.map((header, index) => row[index] ?? getDefaultCellValue_("Products", header)));
        return;
      }

      if (existingById[id]) {
        duplicateIds.push(id);
        return;
      }

      existingById[id] = record;
    });

    const repairedCatalogRows = PRODUCT_CATALOG.map((catalogRow) => {
      const id = String(catalogRow[idIndex]);
      const current = existingById[id] || {};
      const currentPrice = Number(current.price);
      const price = Number.isFinite(currentPrice) && currentPrice >= 0
        ? currentPrice
        : catalogRow[priceIndex];
      const active = current.active === "" || current.active === undefined || current.active === null
        ? catalogRow[activeIndex]
        : current.active;

      return [
        id,
        catalogRow[headers.indexOf("name")],
        price,
        catalogRow[headers.indexOf("imageKey")],
        active,
      ];
    });

    Object.keys(existingById).forEach((id) => {
      if (catalogIds[id]) return;
      const current = existingById[id];
      extraRows.push(headers.map((header) =>
        current[header] === "" || current[header] === undefined || current[header] === null
          ? getDefaultCellValue_("Products", header)
          : current[header]
      ));
    });

    writeSheetData_(sheet, headers, repairedCatalogRows.concat(extraRows));

    return {
      ok: true,
      entityType: "maintenance",
      id: "Products",
      catalogRows: repairedCatalogRows.length,
      extraRows: extraRows.length,
      duplicatesRemoved: duplicateIds.length,
      duplicateIds,
    };
  });

  audit_("repairProductCatalog", true, "maintenance", "Products", "OK");
  return result;
}

function setAppToken() {
  const token = Utilities.getUuid().replace(/-/g, "");
  PropertiesService.getScriptProperties().setProperty(APP_TOKEN_PROPERTY, token);
  Logger.log("Use this token in VITE_GOOGLE_SCRIPT_TOKEN:");
  Logger.log(token);
  return token;
}

function doGet(event) {
  return handleRequest_(event);
}

function doPost(event) {
  return handleRequest_(event);
}

function handleRequest_(event) {
  let action = "";
  const startedAt = Date.now();
  try {
    const payload = parsePayload_(event);
    action = payload.action || (event.parameter && event.parameter.action);
    assertAuthorized_(payload, event);
    const result = dispatchAction_(action, payload);
    if (action !== "getInitialData") {
      audit_(action, result.ok !== false, result.entityType || "", result.id || result.orderId || "", result.code || "OK");
    }
    return json_({ ...result, durationMs: Date.now() - startedAt });
  } catch (error) {
    if (action) audit_(action, false, "", "", error.code || "ERROR");
    return json_({ ok: false, code: error.code || "ERROR", error: error.message, durationMs: Date.now() - startedAt });
  }
}

function dispatchAction_(action, payload) {
  if (action === "getInitialData") return getInitialData_();
  if (action === "createOrder") return createOrder_(payload.order);
  if (action === "updateOrder") return updateOrder_(payload.order);
  if (action === "updateOrderStatus") return updateOrderStatus_(payload);
  if (action === "deleteOrder") return deleteOrder_(payload.orderId);
  if (action === "upsertCustomer") return mutateRow_("Customers", "id", validateCustomer_(payload.customer));
  if (action === "upsertSeller") return mutateRow_("Sellers", "id", validateSeller_(payload.seller));
  if (action === "deleteCustomer") return mutateDelete_("Customers", "id", payload.id);
  if (action === "deleteSeller") return mutateDelete_("Sellers", "id", payload.id);
  if (action === "updateProductPrice") return updateProductPrice_(payload);
  throw apiError_("UNKNOWN_ACTION", `Unknown action: ${action || "-"}`);
}

function getInitialData_() {
  const sellers = readObjects_("Sellers").filter((row) => isActive_(row));
  const customers = readObjects_("Customers").filter((row) => isActive_(row));
  const products = readObjects_("Products").filter((row) => isActive_(row));
  const orderItems = readObjects_("OrderItems");

  const orders = readObjects_("Orders")
    .map((order) => ({
      ...order,
      items: orderItems.filter((item) => item.orderId === order.orderId),
    }))
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

  return { ok: true, sellers, customers, products, orders };
}

function createOrder_(order) {
  return withScriptLock_(() => {
    const spreadsheet = getSpreadsheet_();
    const ordersSheet = getSheetFromSpreadsheet_(spreadsheet, "Orders");
    const orderItemsSheet = getSheetFromSpreadsheet_(spreadsheet, "OrderItems");
    const validated = validateOrder_(order, false);
    ensureSheetHeaders_("Orders", ordersSheet);
    ensureSheetHeaders_("OrderItems", orderItemsSheet);
    const orderId = generateOrderIdFromSheet_(validated.createdAt || new Date().toISOString(), ordersSheet);
    return appendNewOrderLocked_({ ...validated, orderId }, ordersSheet, orderItemsSheet);
  });
}

function updateOrder_(order) {
  return withScriptLock_(() => {
    const validated = validateOrder_(order, true);
    return saveOrderWithItemsLocked_(validated, validated.expectedUpdatedAt);
  });
}

function saveOrderWithItemsLocked_(order, expectedUpdatedAt) {
  const normalizedItems = order.items;
  const calculatedTotal = Math.floor(
    normalizedItems.reduce((sum, item) => sum + item.amount, 0)
  );
  const existingOrder = readObjects_("Orders").find((row) => String(row.orderId) === String(order.orderId)) || {};
  if (expectedUpdatedAt && existingOrder.updatedAt && String(existingOrder.updatedAt) !== String(expectedUpdatedAt)) {
    throw apiError_("ORDER_CONFLICT", "Order was updated by another device. Reload before saving.");
  }
  const now = new Date().toISOString();
  const orderRow = {
    orderId: order.orderId,
    time: order.time ?? existingOrder.time ?? "",
    seller: order.seller ?? existingOrder.seller ?? "",
    customerName: order.customerName ?? existingOrder.customerName ?? "",
    phone: order.phone ?? existingOrder.phone ?? "",
    total: calculatedTotal,
    paymentStatus: order.paymentStatus ?? existingOrder.paymentStatus ?? "",
    deliveryStatus: order.deliveryStatus ?? existingOrder.deliveryStatus ?? "",
    orderStatus: order.orderStatus ?? existingOrder.orderStatus ?? "",
    deliveryAddress: order.deliveryAddress ?? existingOrder.deliveryAddress ?? "",
    note: order.note ?? existingOrder.note ?? "",
    createdAt: existingOrder.createdAt || order.createdAt || now,
    updatedAt: now,
  };
  upsertRow_("Orders", "orderId", orderRow);
  replaceOrderItems_(order.orderId, normalizedItems);
  return { ok: true, entityType: "order", orderId: order.orderId, updatedAt: now };
}

function appendNewOrderLocked_(order, ordersSheet, orderItemsSheet) {
  const normalizedItems = order.items;
  const calculatedTotal = Math.floor(
    normalizedItems.reduce((sum, item) => sum + item.amount, 0)
  );
  const now = new Date().toISOString();
  const orderRow = {
    orderId: order.orderId,
    time: order.time ?? "",
    seller: order.seller ?? "",
    customerName: order.customerName ?? "",
    phone: order.phone ?? "",
    total: calculatedTotal,
    paymentStatus: order.paymentStatus ?? "",
    deliveryStatus: order.deliveryStatus ?? "",
    orderStatus: order.orderStatus ?? "",
    deliveryAddress: order.deliveryAddress ?? "",
    note: order.note ?? "",
    createdAt: order.createdAt || now,
    updatedAt: now,
  };

  const targetOrdersSheet = ordersSheet || getSheet_("Orders");
  appendObject_(targetOrdersSheet, SHEETS.Orders, orderRow);
  appendOrderItems_(order.orderId, normalizedItems, orderItemsSheet);
  return { ok: true, entityType: "order", orderId: order.orderId, updatedAt: now };
}

function replaceOrderItems_(orderId, items) {
  const sheet = getSheet_("OrderItems");
  ensureSheetHeaders_("OrderItems", sheet);
  const headers = SHEETS.OrderItems;
  const values = sheet.getDataRange().getValues();
  const orderIdIndex = headers.indexOf("orderId");

  for (let rowIndex = values.length - 1; rowIndex >= 1; rowIndex -= 1) {
    if (String(values[rowIndex][orderIdIndex]) === String(orderId)) {
      sheet.deleteRow(rowIndex + 1);
    }
  }

  const rows = items.map((item) => headers.map((header) => {
    if (header === "orderId") return orderId;
    return item[header] ?? "";
  }));

  if (rows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
  }
}

function appendOrderItems_(orderId, items, orderItemsSheet) {
  const sheet = orderItemsSheet || getSheet_("OrderItems");
  if (!orderItemsSheet) ensureSheetHeaders_("OrderItems", sheet);
  const headers = SHEETS.OrderItems;
  const rows = items.map((item) => headers.map((header) => {
    if (header === "orderId") return orderId;
    return item[header] ?? "";
  }));

  if (rows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
  }
}

function updateOrderStatus_(payload) {
  return withScriptLock_(() => {
    const orderId = validateId_(payload.orderId, "orderId");
    const existing = readObjects_("Orders").find((row) => String(row.orderId) === orderId);
    if (!existing) throw apiError_("ORDER_NOT_FOUND", "Order not found.");
    assertVersion_(existing, payload.expectedUpdatedAt);
    const updates = {
      paymentStatus: validateEnum_(payload.paymentStatus, ["paid", "unpaid"], "paymentStatus"),
      deliveryStatus: validateEnum_(payload.deliveryStatus, ["pickup", "pending", "delivered"], "deliveryStatus"),
      orderStatus: validateEnum_(payload.orderStatus, ["active", "completed", "cancelled"], "orderStatus"),
      updatedAt: new Date().toISOString(),
    };
    upsertRow_("Orders", "orderId", { orderId, ...updates });
    return { ok: true, entityType: "order", orderId, updatedAt: updates.updatedAt };
  });
}

function deleteOrder_(orderId) {
  return withScriptLock_(() => {
    const id = validateId_(orderId, "orderId");
    const itemsDeleted = deleteRows_("OrderItems", "orderId", id);
    const result = deleteRow_("Orders", "orderId", id);
    return { ...result, entityType: "order", orderId: id, itemsDeleted };
  });
}

function updateProductPrice_(payload) {
  return withScriptLock_(() => {
    const productId = validateId_(payload.productId, "productId");
    const products = readObjects_("Products");
    const currentProduct = products.find((product) => String(product.id) === productId);
    if (!currentProduct) throw apiError_("PRODUCT_NOT_FOUND", "Product not found.");
    const oldPrice = validatePositiveNumber_(currentProduct.price, "oldPrice", true);
    const newPrice = validatePositiveNumber_(payload.newPrice, "newPrice", true);
    upsertRow_("Products", "id", {
      id: productId,
      name: sanitizeText_(payload.name || currentProduct.name, 120),
      price: newPrice,
      imageKey: sanitizeText_(payload.imageKey || currentProduct.imageKey, 80),
      active: true,
    });
    return { ok: true, entityType: "product", id: productId, productId, oldPrice, newPrice };
  });
}

function removeObsoleteSheets_(spreadsheet) {
  const removed = [];
  ["PriceHistory"].forEach((sheetName) => {
    const sheet = spreadsheet.getSheetByName(sheetName);
    if (!sheet) return;
    spreadsheet.deleteSheet(sheet);
    removed.push(sheetName);
  });
  return removed;
}

function upsertRow_(sheetName, keyName, data) {
  if (!data || !data[keyName]) throw new Error(`Missing ${sheetName}.${keyName}`);

  const sheet = getSheet_(sheetName);
  ensureSheetHeaders_(sheetName, sheet);
  const headers = SHEETS[sheetName];
  const rows = sheet.getDataRange().getValues();
  const keyIndex = headers.indexOf(keyName);
  const rowIndex = rows.findIndex((row, index) => index > 0 && String(row[keyIndex]) === String(data[keyName]));

  if (rowIndex === -1) {
    appendObject_(sheet, headers, data);
  } else {
    const currentValues = rows[rowIndex];
    const nextValues = headers.map((header, index) =>
      Object.prototype.hasOwnProperty.call(data, header) ? data[header] : currentValues[index]
    );
    sheet.getRange(rowIndex + 1, 1, 1, headers.length).setValues([nextValues]);
  }

  return { ok: true, id: data[keyName] };
}

function deleteRow_(sheetName, keyName, keyValue) {
  if (!keyValue) throw new Error(`Missing ${sheetName}.${keyName}`);

  const sheet = getSheet_(sheetName);
  ensureSheetHeaders_(sheetName, sheet);
  const headers = SHEETS[sheetName];
  const rows = sheet.getDataRange().getValues();
  const keyIndex = headers.indexOf(keyName);
  const rowIndex = rows.findIndex((row, index) => index > 0 && String(row[keyIndex]) === String(keyValue));

  if (rowIndex === -1) {
    return { ok: true, id: keyValue, deleted: false };
  }

  sheet.deleteRow(rowIndex + 1);
  return { ok: true, id: keyValue, deleted: true };
}

function deleteRows_(sheetName, keyName, keyValue) {
  const sheet = getSheet_(sheetName);
  ensureSheetHeaders_(sheetName, sheet);
  const headers = SHEETS[sheetName];
  const keyIndex = headers.indexOf(keyName);
  const values = sheet.getDataRange().getValues();
  let deleted = 0;
  for (let index = values.length - 1; index >= 1; index -= 1) {
    if (String(values[index][keyIndex]) === String(keyValue)) {
      sheet.deleteRow(index + 1);
      deleted += 1;
    }
  }
  return deleted;
}

function deleteRowsByPrefix_(sheetName, keyName, prefix) {
  const sheet = getSheet_(sheetName);
  ensureSheetHeaders_(sheetName, sheet);
  const headers = SHEETS[sheetName];
  const keyIndex = headers.indexOf(keyName);
  const values = sheet.getDataRange().getValues();
  let deleted = 0;
  for (let index = values.length - 1; index >= 1; index -= 1) {
    if (String(values[index][keyIndex]).startsWith(prefix)) {
      sheet.deleteRow(index + 1);
      deleted += 1;
    }
  }
  return deleted;
}

function deleteOrdersByPrefix_(prefix) {
  const orders = readObjects_("Orders").filter((order) => String(order.orderId).startsWith(prefix));
  orders.forEach((order) => {
    deleteRows_("OrderItems", "orderId", order.orderId);
    deleteRow_("Orders", "orderId", order.orderId);
  });
  return orders.length;
}

function appendObject_(sheet, headers, data) {
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, headers.length).setValues([
    headers.map((header) => data[header] ?? ""),
  ]);
}

function readObjects_(sheetName) {
  const sheet = getSheet_(sheetName);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  const headers = values[0];
  return values.slice(1).filter((row) => row.some((cell) => cell !== "")).map((row) => {
    return headers.reduce((record, header, index) => {
      record[header] = row[index];
      return record;
    }, {});
  });
}

function parsePayload_(event) {
  const fromQuery = event.parameter || {};
  const bodyText = event.postData && event.postData.contents;
  if (!bodyText) return { ...fromQuery };

  try {
    return { ...fromQuery, ...JSON.parse(bodyText) };
  } catch (error) {
    throw new Error("Request body must be JSON text.");
  }
}

function assertAuthorized_(payload, event) {
  const configuredToken = PropertiesService.getScriptProperties().getProperty(APP_TOKEN_PROPERTY);
  if (!configuredToken) throw apiError_("SERVER_NOT_CONFIGURED", "App token is not configured.");

  const token = payload.token || (event.parameter && event.parameter.token);
  if (token !== configuredToken) throw apiError_("UNAUTHORIZED", "Unauthorized request.");
}

function withScriptLock_(callback) {
  const lock = LockService.getScriptLock();
  lock.waitLock(LOCK_TIMEOUT_MS);
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function mutateRow_(sheetName, keyName, data) {
  return withScriptLock_(() => ({ ...upsertRow_(sheetName, keyName, data), entityType: sheetName }));
}

function mutateDelete_(sheetName, keyName, id) {
  return withScriptLock_(() => ({ ...deleteRow_(sheetName, keyName, validateId_(id, keyName)), entityType: sheetName }));
}

function generateOrderId_(dateValue) {
  const sheet = getSheet_("Orders");
  ensureSheetHeaders_("Orders", sheet);
  return generateOrderIdFromSheet_(dateValue, sheet);
}

function generateOrderIdFromSheet_(dateValue, sheet) {
  const date = new Date(dateValue);
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const datePart = Utilities.formatDate(safeDate, Session.getScriptTimeZone(), "yyyyMMdd");
  const prefix = `ORD-${datePart}-`;

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return `${prefix}001`;

  const orderIdColumn = SHEETS.Orders.indexOf("orderId") + 1;
  const orderIds = sheet.getRange(2, orderIdColumn, lastRow - 1, 1).getValues();
  const max = orderIds.reduce((current, row) => {
    const id = String(row[0] || "");
    if (!id.startsWith(prefix)) return current;
    const value = Number(id.slice(prefix.length));
    return Number.isFinite(value) ? Math.max(current, value) : current;
  }, 0);
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

function validateOrder_(order, requireId) {
  if (!order || typeof order !== "object") throw apiError_("INVALID_ORDER", "Order is required.");
  if (!Array.isArray(order.items) || order.items.length === 0 || order.items.length > 100) {
    throw apiError_("INVALID_ITEMS", "Order must contain 1-100 items.");
  }
  const result = {
    orderId: requireId ? validateId_(order.orderId, "orderId") : "",
    expectedUpdatedAt: order.expectedUpdatedAt || order.updatedAt || "",
    time: sanitizeText_(order.time, 80),
    seller: sanitizeText_(order.seller, 120),
    customerName: sanitizeText_(order.customerName, 160),
    phone: sanitizeText_(order.phone, 40),
    paymentStatus: validateEnum_(order.paymentStatus, ["paid", "unpaid"], "paymentStatus"),
    deliveryStatus: validateEnum_(order.deliveryStatus, ["pickup", "pending", "delivered"], "deliveryStatus"),
    orderStatus: validateEnum_(order.orderStatus, ["active", "completed", "cancelled"], "orderStatus"),
    deliveryAddress: sanitizeText_(order.deliveryAddress, MAX_TEXT_LENGTH),
    note: sanitizeText_(order.note, MAX_TEXT_LENGTH),
    createdAt: sanitizeText_(order.createdAt, 50),
    items: order.items.map((item) => ({
      productId: validateId_(item.productId, "productId"),
      name: sanitizeText_(item.name, 160),
      amount: validatePositiveNumber_(item.amount, "amount"),
      weight: validatePositiveNumber_(item.weight, "weight"),
      price: validatePositiveNumber_(item.price, "price"),
    })),
  };
  return result;
}

function validateCustomer_(customer) {
  if (!customer) throw apiError_("INVALID_CUSTOMER", "Customer is required.");
  return {
    ...customer,
    id: validateId_(customer.id, "customer.id"),
    name: sanitizeRequiredText_(customer.name, "customer.name", 160),
    address: sanitizeText_(customer.address, MAX_TEXT_LENGTH),
    note: sanitizeText_(customer.note, MAX_TEXT_LENGTH),
    customPrices: sanitizeText_(customer.customPrices || "{}", 5000),
    savedProducts: sanitizeText_(customer.savedProducts || "[]", 5000),
    active: customer.active !== false,
  };
}

function validateSeller_(seller) {
  if (!seller) throw apiError_("INVALID_SELLER", "Seller is required.");
  return {
    ...seller,
    id: validateId_(seller.id, "seller.id"),
    name: sanitizeRequiredText_(seller.name, "seller.name", 120),
    role: sanitizeText_(seller.role || "Seller", 40),
    pin: sanitizeText_(seller.pin, 20),
    todayOrders: Math.max(0, Number(seller.todayOrders || 0)),
    active: seller.active !== false,
  };
}

function validateId_(value, field) {
  const id = String(value || "").trim();
  if (!id || id.length > 80 || !/^[A-Za-z0-9_-]+$/.test(id)) {
    throw apiError_("INVALID_ID", `Invalid ${field}.`);
  }
  return id;
}

function validateEnum_(value, allowed, field) {
  const normalized = String(value || "");
  if (!allowed.includes(normalized)) throw apiError_("INVALID_ENUM", `Invalid ${field}.`);
  return normalized;
}

function validatePositiveNumber_(value, field, allowZero) {
  const number = Number(value);
  if (!Number.isFinite(number) || (allowZero ? number < 0 : number <= 0)) {
    throw apiError_("INVALID_NUMBER", `Invalid ${field}.`);
  }
  return number;
}

function sanitizeRequiredText_(value, field, maxLength) {
  const text = sanitizeText_(value, maxLength);
  if (!text) throw apiError_("REQUIRED_FIELD", `Missing ${field}.`);
  return text;
}

function sanitizeText_(value, maxLength) {
  let text = String(value ?? "").trim();
  if (text.length > maxLength) throw apiError_("TEXT_TOO_LONG", `Text exceeds ${maxLength} characters.`);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return text;
}

function assertVersion_(current, expectedUpdatedAt) {
  if (expectedUpdatedAt && current.updatedAt && String(current.updatedAt) !== String(expectedUpdatedAt)) {
    throw apiError_("ORDER_CONFLICT", "Order was updated by another device. Reload before saving.");
  }
}

function apiError_(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function audit_(action, ok, entityType, entityId, code) {
  try {
    withScriptLock_(() => {
      const spreadsheet = getSpreadsheet_();
      const sheet = spreadsheet.getSheetByName("AuditLog") || spreadsheet.insertSheet("AuditLog");
      ensureSheetHeaders_("AuditLog", sheet);
      sheet.appendRow([new Date().toISOString(), action, Boolean(ok), entityType || "", entityId || "", code || ""]);
    });
  } catch (ignored) {
    // Audit failures must never break the requested mutation.
  }
}

function isActive_(row) {
  return row.active === true || String(row.active).toLowerCase() === "true" || row.active === "";
}

function compact_(data) {
  return Object.keys(data).reduce((record, key) => {
    if (data[key] !== undefined) record[key] = data[key];
    return record;
  }, {});
}

function getSpreadsheet_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getSheet_(sheetName) {
  return getSheetFromSpreadsheet_(getSpreadsheet_(), sheetName);
}

function getSheetFromSpreadsheet_(spreadsheet, sheetName) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) throw new Error(`Missing sheet: ${sheetName}. Run setupDatabase first.`);
  return sheet;
}

function ensureSheetHeaders_(sheetName, sheet) {
  const expectedHeaders = SHEETS[sheetName];
  if (!expectedHeaders) throw new Error(`Unknown sheet: ${sheetName}`);

  if (sheet.getLastRow() === 0) {
    writeSheetData_(sheet, expectedHeaders, []);
    return;
  }

  const headerWidth = Math.max(sheet.getLastColumn(), expectedHeaders.length);
  const currentHeaders = sheet.getRange(1, 1, 1, headerWidth).getValues()[0]
    .map((header) => String(header || "").trim());
  const alreadyAligned =
    currentHeaders.length >= expectedHeaders.length &&
    expectedHeaders.every((header, index) => currentHeaders[index] === header);

  if (alreadyAligned) return;

  alignSheetSchema_(sheetName, sheet);
}

function alignSheetSchema_(sheetName, sheet) {
  const expectedHeaders = SHEETS[sheetName];
  if (!expectedHeaders) return { ok: false, reason: "Unknown sheet" };

  const lastRow = sheet.getLastRow();
  const lastColumn = Math.max(sheet.getLastColumn(), expectedHeaders.length);

  if (lastRow === 0) {
    writeSheetData_(sheet, expectedHeaders, []);
    return { ok: true, rows: 0, changed: true };
  }

  const values = sheet.getRange(1, 1, lastRow, lastColumn).getValues();
  const currentHeaders = values[0].map((header) => String(header || "").trim());
  const hasAnyHeader = currentHeaders.some((header) => header);

  if (!hasAnyHeader) {
    writeSheetData_(sheet, expectedHeaders, []);
    return { ok: true, rows: 0, changed: true };
  }

  const alreadyAligned =
    currentHeaders.length >= expectedHeaders.length &&
    expectedHeaders.every((header, index) => currentHeaders[index] === header);

  if (alreadyAligned) {
    return { ok: true, rows: Math.max(lastRow - 1, 0), changed: false };
  }

  const rows = values.slice(1).filter((row) => row.some((cell) => cell !== "")).map((row) => {
    const record = {};
    currentHeaders.forEach((header, index) => {
      if (!header) return;
      record[header] = row[index];
    });

    return expectedHeaders.map((header) =>
      Object.prototype.hasOwnProperty.call(record, header)
        ? record[header]
        : getDefaultCellValue_(sheetName, header)
    );
  });

  writeSheetData_(sheet, expectedHeaders, rows);
  return { ok: true, rows: rows.length, changed: true };
}

function writeSheetData_(sheet, headers, rows) {
  sheet.clear();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#FEE2E2");

  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }

  sheet.autoResizeColumns(1, headers.length);
}

function getDefaultCellValue_(sheetName, header) {
  if (header === "active") return true;
  if (header === "customPrices") return "{}";
  if (header === "savedProducts") return "[]";
  if (header === "createdAt" || header === "updatedAt") return "";
  if (header === "todayOrders") return 0;
  if (header === "phone") return "-";
  return "";
}

function json_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
