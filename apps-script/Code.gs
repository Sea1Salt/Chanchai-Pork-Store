const SPREADSHEET_ID = "1kfGZhaoCX6SjoILRo9EQwxuJXv8lCNohQ9FmWDitJrk";
const APP_TOKEN_PROPERTY = "PORK_POS_APP_TOKEN";

const SHEETS = {
  Sellers: ["id", "name", "role", "todayOrders", "pin", "active"],
  Customers: ["id", "name", "address", "note", "active", "customPrices"],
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
  PriceHistory: ["id", "productId", "oldPrice", "newPrice", "changedBy", "changedAt"],
};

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
  Products: [
    ["P001", "หมูสามชั้น", 180, "belly", true],
    ["P002", "สันคอ", 165, "neck", true],
    ["P003", "หมูบด", 150, "minced", true],
    ["P004", "ซี่โครง", 140, "ribs", true],
    ["P005", "สันนอก", 155, "loin", true],
    ["P006", "สะโพก", 145, "leg", true],
  ],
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
          return "";
        })
      );
      sheet.getRange(2, 1, starterRows.length, headers.length).setValues(starterRows);
    }
  });

  return { ok: true, message: "Pork POS database sheets are ready." };
}

function migrateDatabase() {
  const spreadsheet = getSpreadsheet_();
  const result = {};

  Object.keys(SHEETS).forEach((sheetName) => {
    const sheet = spreadsheet.getSheetByName(sheetName) || spreadsheet.insertSheet(sheetName);
    result[sheetName] = alignSheetSchema_(sheetName, sheet);
  });

  return { ok: true, message: "Pork POS database schema is aligned.", sheets: result };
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
  try {
    const payload = parsePayload_(event);
    const action = payload.action || (event.parameter && event.parameter.action);
    assertAuthorized_(payload, event);

    if (action === "getInitialData") return json_(getInitialData_());
    if (action === "createOrder") return json_(createOrder_(payload.order));
    if (action === "updateOrderStatus") return json_(updateOrderStatus_(payload));
    if (action === "upsertCustomer") return json_(upsertRow_("Customers", "id", payload.customer));
    if (action === "upsertSeller") return json_(upsertRow_("Sellers", "id", payload.seller));
    if (action === "deleteCustomer") return json_(deleteRow_("Customers", "id", payload.id));
    if (action === "deleteSeller") return json_(deleteRow_("Sellers", "id", payload.id));
    if (action === "updateProductPrice") return json_(updateProductPrice_(payload));
    if (action === "migrateDatabase") return json_(migrateDatabase());
    if (action === "setupDatabase") return json_(setupDatabase());

    return json_({ ok: false, error: `Unknown action: ${action || "-"}` }, 400);
  } catch (error) {
    return json_({ ok: false, error: error.message }, 500);
  }
}

function getInitialData_() {
  migrateDatabase();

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
  if (!order || !order.orderId) throw new Error("Missing order.orderId");

  const now = new Date().toISOString();
  const orderRow = {
    orderId: order.orderId,
    time: order.time,
    seller: order.seller,
    customerName: order.customerName,
    phone: order.phone,
    total: order.total,
    paymentStatus: order.paymentStatus,
    deliveryStatus: order.deliveryStatus,
    orderStatus: order.orderStatus,
    deliveryAddress: order.deliveryAddress || "",
    note: order.note || "",
    createdAt: order.createdAt || now,
    updatedAt: now,
  };

  upsertRow_("Orders", "orderId", orderRow);

  const itemSheet = getSheet_("OrderItems");
  const itemHeaders = SHEETS.OrderItems;
  (order.items || []).forEach((item) => {
    appendObject_(itemSheet, itemHeaders, {
      orderId: order.orderId,
      productId: item.productId,
      name: item.name,
      amount: item.amount,
      weight: item.weight,
      price: item.price,
    });
  });

  return { ok: true, orderId: order.orderId };
}

function updateOrderStatus_(payload) {
  if (!payload.orderId) throw new Error("Missing orderId");

  const updates = {
    paymentStatus: payload.paymentStatus,
    deliveryStatus: payload.deliveryStatus,
    orderStatus: payload.orderStatus,
    updatedAt: new Date().toISOString(),
  };

  return upsertRow_("Orders", "orderId", { orderId: payload.orderId, ...compact_(updates) });
}

function updateProductPrice_(payload) {
  if (!payload.productId) throw new Error("Missing productId");

  const products = readObjects_("Products");
  const currentProduct = products.find((product) => product.id === payload.productId);
  const oldPrice = currentProduct ? Number(currentProduct.price || 0) : "";
  const newPrice = Number(payload.newPrice || 0);

  upsertRow_("Products", "id", compact_({
    id: payload.productId,
    name: payload.name,
    price: newPrice,
    imageKey: payload.imageKey,
    active: true,
  }));
  appendObject_(getSheet_("PriceHistory"), SHEETS.PriceHistory, {
    id: Utilities.getUuid(),
    productId: payload.productId,
    oldPrice,
    newPrice,
    changedBy: payload.changedBy || "",
    changedAt: new Date().toISOString(),
  });

  return { ok: true, productId: payload.productId, oldPrice, newPrice };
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

function appendObject_(sheet, headers, data) {
  sheet.appendRow(headers.map((header) => data[header] ?? ""));
}

function readObjects_(sheetName) {
  const sheet = getSheet_(sheetName);
  ensureSheetHeaders_(sheetName, sheet);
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
  if (!configuredToken) return;

  const token = payload.token || (event.parameter && event.parameter.token);
  if (token !== configuredToken) throw new Error("Unauthorized request.");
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
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet) throw new Error(`Missing sheet: ${sheetName}. Run setupDatabase first.`);
  return sheet;
}

function ensureSheetHeaders_(sheetName, sheet) {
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
