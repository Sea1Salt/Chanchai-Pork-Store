const SPREADSHEET_ID = "1kfGZhaoCX6SjoILRo9EQwxuJXv8lCNohQ9FmWDitJrk";
const SPREADSHEET_ID_PROPERTY = "PORK_POS_SPREADSHEET_ID";
const APP_TOKEN_PROPERTY = "PORK_POS_APP_TOKEN";
const PIN_PEPPER_PROPERTY = "PORK_POS_PIN_PEPPER";
const LOCK_TIMEOUT_MS = 30000;
const MAX_TEXT_LENGTH = 500;
const MAX_ACTION_LENGTH = 64;
const LOGIN_SELLERS_CACHE_KEY = "login-sellers-v1";
const LOGIN_SELLERS_CACHE_SECONDS = 300;
const RETIRED_PRODUCT_IDS = ["P007"];
const PRODUCT_SEQUENCE_PROPERTY = "PORK_POS_PRODUCT_SEQUENCE";
const ORDER_LOAD_TEST_PREFIX = "TST-QA-PERF-";
const ORDER_LOAD_TEST_CUSTOMER_COUNT = 50;
const ORDER_LOAD_TEST_ORDER_COUNT = 500;
const ORDER_LOAD_TEST_ITEM_COUNT = 2000;
const RECEIVING_LOAD_TEST_RECEIPT_COUNT = 100;
const RECEIVING_LOAD_TEST_ITEM_COUNT = 1000;
const ORDER_LOAD_TEST_CATEGORIES = ["ร้านกะเพรา", "ร้านหมูกระทะ", "ร้านข้าวแกง", "ร้านอาหารตามสั่ง", "ร้านชาบู"];
const ORDER_LOAD_TEST_CATALOG = [
  { id: "P001", name: "สามชั้น", price: 180 },
  { id: "P002", name: "สันคอ", price: 165 },
  { id: "P003", name: "บดหยาบ", price: 150 },
  { id: "P004", name: "ซี่โครง", price: 140 },
  { id: "P005", name: "สันนอก", price: 155 },
  { id: "P006", name: "สะโพกชายสัน", price: 145 },
  { id: "P008", name: "เล้ง", price: 120 },
  { id: "P009", name: "ซี่โครงอ่อน", price: 160 },
];
const RECEIVING_LOAD_TEST_CATALOG = [
  { id: "P001", name: "สามชั้น", unitCost: 118 },
  { id: "P002", name: "สันคอ", unitCost: 112 },
  { id: "P003", name: "บดหยาบ", unitCost: 98 },
  { id: "P004", name: "ซี่โครง", unitCost: 91 },
  { id: "P005", name: "สันนอก", unitCost: 106 },
  { id: "P006", name: "สะโพกชายสัน", unitCost: 93 },
  { id: "P008", name: "เล้ง", unitCost: 75 },
  { id: "P009", name: "ซี่โครงอ่อน", unitCost: 104 },
  { id: "P010", name: "สันใน", unitCost: 126 },
  { id: "P013", name: "มัน", unitCost: 62 },
];
let REQUEST_CONTEXT = null;

const API_ACTIONS = {
  getLoginSellers: true,
  loginSeller: true,
  getInitialData: true,
  getSellers: true,
  createOrder: true,
  updateOrder: true,
  updateOrderStatus: true,
  recordOrderPayment: true,
  deleteOrder: true,
  mergeCustomerBills: true,
  updateMergedBillStatus: true,
  cancelMergedBill: true,
  getPorkReceipts: true,
  getPorkReceivingDashboard: true,
  getPorkReceivingWeightBreakdown: true,
  createPorkReceipt: true,
  updatePorkReceipt: true,
  deletePorkReceipt: true,
  upsertCustomer: true,
  createSeller: true,
  updateSeller: true,
  setSellerActive: true,
  deleteCustomer: true,
  deleteSeller: true,
  getProducts: true,
  createProduct: true,
  deleteProduct: true,
  updateProductPrice: true,
  updateProductPrices: true,
};

const READ_ONLY_ACTIONS = {
  getLoginSellers: true,
  getInitialData: true,
  getSellers: true,
  getPorkReceipts: true,
  getPorkReceivingDashboard: true,
  getPorkReceivingWeightBreakdown: true,
  getProducts: true,
};

const SHEETS = {
  Sellers: ["id", "name", "role", "todayOrders", "pin", "pinHash", "pinSalt", "active"],
  Customers: ["id", "name", "address", "note", "active", "customPrices", "savedProducts", "savedCustomProducts", "category"],
  Products: ["id", "name", "price", "imageKey", "category", "active"],
  Orders: [
    "orderId",
    "clientRequestId",
    "time",
    "sellerId",
    "seller",
    "customerId",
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
    "cashReceived",
    "changeAmount",
    "outstandingAmount",
  ],
  OrderItems: ["orderId", "productId", "name", "amount", "weight", "price"],
  OrderPayments: [
    "paymentId",
    "clientRequestId",
    "orderId",
    "receivedAmount",
    "appliedAmount",
    "changeAmount",
    "actorId",
    "actorName",
    "sourceType",
    "sourceId",
    "status",
    "createdAt",
    "voidedAt",
  ],
  MergedBills: [
    "mergedBillId",
    "clientRequestId",
    "customerId",
    "customerName",
    "total",
    "paymentStatus",
    "status",
    "createdById",
    "createdBy",
    "createdAt",
    "updatedAt",
  ],
  MergedBillLines: [
    "mergedBillId",
    "sourceOrderId",
    "sourceOrderDate",
    "sourceTotal",
    "sourceUpdatedAt",
    "sortOrder",
    "sourceOutstanding",
  ],
  PorkReceipts: [
    "receiptId",
    "clientRequestId",
    "receivedAt",
    "sourceName",
    "receiverId",
    "receiverName",
    "totalCost",
    "totalWeight",
    "note",
    "createdAt",
    "updatedAt",
  ],
  PorkReceiptItems: ["receiptId", "productId", "name", "amount", "weight", "unitCost", "customItem"],
  AuditLog: ["timestamp", "action", "ok", "entityType", "entityId", "code", "actorId"],
};

const PRODUCT_CATALOG = [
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
].map((row) => [row[0], row[1], row[2], row[3], inferProductCategory_(row[0]), row[4]]);

const STARTER_ROWS = {
  Sellers: [
    ["S001", "พี่ A", "Seller", 18, "1234", "", "", true],
    ["S002", "พี่ B", "Seller", 12, "5678", "", "", true],
    ["S003", "Admin", "Admin", 31, "0000", "", "", true],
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
          if (header === "savedCustomProducts") return "[]";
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

function migrateCustomerCustomProductsSchema() {
  let backup = null;

  try {
    const result = withScriptLock_(() => {
      backup = backupDatabase();
      const sheet = getSheet_("Customers");
      return {
        backup,
        migration: alignSheetSchema_("Customers", sheet),
      };
    });
    audit_("migrateCustomerCustomProductsSchema", true, "Customers", result.backup.backupId, "SCHEMA_MIGRATED");
    return { ok: true, ...result };
  } catch (error) {
    audit_(
      "migrateCustomerCustomProductsSchema",
      false,
      "Customers",
      (backup && backup.backupId) || "",
      error.code || "MIGRATION_FAILED"
    );
    throw error;
  }
}

function migrateCustomerCategorySchema() {
  try {
    const result = withScriptLock_(() => {
      const sheet = getSheet_("Customers");
      return migrateCustomerCategorySchemaOnSheet_(sheet);
    });
    console.log(JSON.stringify({ action: "migrateCustomerCategorySchema", ...result }));
    audit_("migrateCustomerCategorySchema", true, "Customers", "", result.changed ? "SCHEMA_MIGRATED" : "OK");
    return { ok: true, migration: result };
  } catch (error) {
    audit_("migrateCustomerCategorySchema", false, "Customers", "", error.code || "MIGRATION_FAILED");
    throw error;
  }
}

function verifyCustomerCategorySchema() {
  const verification = withScriptLock_(() => {
    const sheet = getSheet_("Customers");
    return verifyCustomerCategorySchemaOnSheet_(sheet);
  });
  console.log(JSON.stringify({ action: "verifyCustomerCategorySchema", ...verification }));
  return { ok: true, verification };
}

// Editor-only. Run only after a confirmed Drive backup; Web App requests never create these sheets.
function migrateMergedBillsSchema() {
  try {
    const result = withScriptLock_(() => {
      const spreadsheet = getSpreadsheet_();
      const changed = [];
      ["MergedBills", "MergedBillLines"].forEach((sheetName) => {
        let sheet = spreadsheet.getSheetByName(sheetName);
        if (!sheet) {
          sheet = spreadsheet.insertSheet(sheetName);
          sheet.getRange(1, 1, 1, SHEETS[sheetName].length).setValues([SHEETS[sheetName]]);
          sheet.setFrozenRows(1);
          sheet.getRange(1, 1, 1, SHEETS[sheetName].length).setFontWeight("bold").setBackground("#FEE2E2");
          changed.push(sheetName);
          return;
        }
        const supportsPaymentMigration = sheetName === "MergedBillLines" &&
          sheetHasExpectedHeaders_(sheet, SHEETS.MergedBillLines.slice(0, -1));
        if (!sheetHasExpectedHeaders_(sheet, SHEETS[sheetName]) && !supportsPaymentMigration) {
          throw apiError_("SCHEMA_MISMATCH", `${sheetName} headers do not match the expected schema.`);
        }
      });
      return { sheets: ["MergedBills", "MergedBillLines"], changed, created: changed.length > 0 };
    });
    audit_("migrateMergedBillsSchema", true, "maintenance", "MergedBills", result.created ? "SCHEMA_MIGRATED" : "OK");
    return { ok: true, migration: result };
  } catch (error) {
    audit_("migrateMergedBillsSchema", false, "maintenance", "MergedBills", error.code || "MIGRATION_FAILED");
    throw error;
  }
}

// Editor-only. Run only after a confirmed Drive backup. This migration is additive and idempotent.
function migrateOrderPaymentsSchema() {
  try {
    const result = withScriptLock_(() => {
      const spreadsheet = getSpreadsheet_();
      const ordersSheet = spreadsheet.getSheetByName("Orders");
      const mergedLineSheet = spreadsheet.getSheetByName("MergedBillLines");
      if (!ordersSheet || !mergedLineSheet) {
        throw apiError_(
          "SCHEMA_MIGRATION_REQUIRED",
          "Orders and merged bill schemas must exist before migrating order payments."
        );
      }

      const changed = [];
      const ordersLegacyHeaders = SHEETS.Orders.slice(0, -3);
      const orderHeaders = readNormalizedHeaders_(
        ordersSheet,
        Math.max(ordersSheet.getLastColumn(), SHEETS.Orders.length)
      );
      const ordersNeedMigration = headersExactlyMatch_(orderHeaders, ordersLegacyHeaders);
      if (!ordersNeedMigration && !headersExactlyMatch_(orderHeaders, SHEETS.Orders)) {
        throw apiError_("SCHEMA_MISMATCH", "Orders headers do not match a supported payment schema.");
      }

      const mergedLineLegacyHeaders = SHEETS.MergedBillLines.slice(0, -1);
      const mergedLineHeaders = readNormalizedHeaders_(
        mergedLineSheet,
        Math.max(mergedLineSheet.getLastColumn(), SHEETS.MergedBillLines.length)
      );
      const mergedLinesNeedMigration = headersExactlyMatch_(mergedLineHeaders, mergedLineLegacyHeaders);
      if (!mergedLinesNeedMigration && !headersExactlyMatch_(mergedLineHeaders, SHEETS.MergedBillLines)) {
        throw apiError_("SCHEMA_MISMATCH", "MergedBillLines headers do not match a supported payment schema.");
      }

      let paymentSheet = spreadsheet.getSheetByName("OrderPayments");
      if (paymentSheet && !sheetHasExpectedHeaders_(paymentSheet, SHEETS.OrderPayments)) {
        throw apiError_("SCHEMA_MISMATCH", "OrderPayments headers do not match the expected schema.");
      }

      if (ordersNeedMigration) {
        appendSheetHeaders_(ordersSheet, ordersLegacyHeaders.length, SHEETS.Orders.slice(-3));
        changed.push("Orders");
      }

      if (mergedLinesNeedMigration) {
        appendSheetHeaders_(mergedLineSheet, mergedLineLegacyHeaders.length, ["sourceOutstanding"]);
        const dataRowCount = Math.max(0, mergedLineSheet.getLastRow() - 1);
        if (dataRowCount > 0) {
          const sourceTotalColumn = mergedLineLegacyHeaders.indexOf("sourceTotal") + 1;
          const values = mergedLineSheet.getRange(2, sourceTotalColumn, dataRowCount, 1).getValues();
          mergedLineSheet.getRange(2, SHEETS.MergedBillLines.length, dataRowCount, 1).setValues(values);
        }
        changed.push("MergedBillLines");
      }

      if (!paymentSheet) {
        paymentSheet = spreadsheet.insertSheet("OrderPayments");
        paymentSheet.getRange(1, 1, 1, SHEETS.OrderPayments.length).setValues([SHEETS.OrderPayments]);
        paymentSheet.setFrozenRows(1);
        paymentSheet.getRange(1, 1, 1, SHEETS.OrderPayments.length).setFontWeight("bold").setBackground("#FEE2E2");
        changed.push("OrderPayments");
      }

      resetRequestContext_();
      return {
        sheets: ["Orders", "OrderPayments", "MergedBillLines"],
        changed,
        migrated: changed.length > 0,
        orderRows: Math.max(0, ordersSheet.getLastRow() - 1),
        mergedLineRows: Math.max(0, mergedLineSheet.getLastRow() - 1),
      };
    });
    audit_("migrateOrderPaymentsSchema", true, "maintenance", "OrderPayments", result.migrated ? "SCHEMA_MIGRATED" : "OK");
    return { ok: true, migration: result };
  } catch (error) {
    audit_("migrateOrderPaymentsSchema", false, "maintenance", "OrderPayments", error.code || "MIGRATION_FAILED");
    throw error;
  }
}

function appendSheetHeaders_(sheet, currentHeaderCount, headersToAppend) {
  if (!headersToAppend || headersToAppend.length === 0) return;
  const firstColumn = Number(currentHeaderCount || 0) + 1;
  sheet.getRange(1, firstColumn, 1, headersToAppend.length).setValues([headersToAppend]);
  sheet.getRange(1, firstColumn, 1, headersToAppend.length).setFontWeight("bold").setBackground("#FEE2E2");
}

function migrateCustomerCategorySchemaOnSheet_(sheet) {
  const expectedHeaders = SHEETS.Customers;
  const before = verifyCustomerCategorySchemaOnSheet_(sheet);
  if (before.schema === "migrated") {
    return {
      sheet: "Customers",
      rows: before.rows,
      rowsBefore: before.rows,
      rowsAfter: before.rows,
      changed: false,
      schemaBefore: before.schema,
      schemaAfter: before.schema,
      fingerprintBefore: before.fingerprint,
      fingerprintAfter: before.fingerprint,
      dataUnchanged: true,
    };
  }

  sheet.getRange(1, expectedHeaders.length).setValue("category");
  invalidateSheetCache_("Customers");
  const after = verifyCustomerCategorySchemaOnSheet_(sheet);
  const dataUnchanged = before.rows === after.rows && before.fingerprint === after.fingerprint;
  if (!dataUnchanged) {
    throw apiError_("MIGRATION_DATA_CHANGED", "Customers data changed while adding the category schema.");
  }

  return {
    sheet: "Customers",
    rows: after.rows,
    rowsBefore: before.rows,
    rowsAfter: after.rows,
    changed: true,
    schemaBefore: before.schema,
    schemaAfter: after.schema,
    fingerprintBefore: before.fingerprint,
    fingerprintAfter: after.fingerprint,
    dataUnchanged,
  };
}

function verifyCustomerCategorySchemaOnSheet_(sheet) {
  const expectedHeaders = SHEETS.Customers;
  const legacyHeaders = expectedHeaders.slice(0, -1);
  const lastRow = sheet.getLastRow();
  if (lastRow === 0) {
    throw apiError_("SCHEMA_MISMATCH", "Customers sheet must contain the supported legacy header row.");
  }

  const currentHeaders = readNormalizedHeaders_(sheet, Math.max(sheet.getLastColumn(), expectedHeaders.length));
  const schema = headersExactlyMatch_(currentHeaders, expectedHeaders)
    ? "migrated"
    : (headersExactlyMatch_(currentHeaders, legacyHeaders) ? "legacy" : "");
  if (!schema) {
    throw apiError_("SCHEMA_MISMATCH", "Customers headers do not match a supported schema.");
  }

  const rows = Math.max(lastRow - 1, 0);
  return {
    sheet: "Customers",
    schema,
    rows,
    fingerprintAlgorithm: "SHA-256",
    fingerprint: fingerprintCustomerLegacyData_(sheet, rows, legacyHeaders.length),
  };
}

function fingerprintCustomerLegacyData_(sheet, rowCount, columnCount) {
  const values = rowCount > 0
    ? sheet.getRange(2, 1, rowCount, columnCount).getValues()
    : [];
  const canonicalValues = values.map((row) => row.map((value) => {
    if (value instanceof Date) return { type: "date", value: value.toISOString() };
    if (typeof value === "number") return { type: "number", value: String(value) };
    if (typeof value === "boolean") return { type: "boolean", value: value ? "true" : "false" };
    return { type: "string", value: String(value ?? "") };
  }));
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify(canonicalValues),
    Utilities.Charset.UTF_8
  );
  return digest.map((byte) => (byte < 0 ? byte + 256 : byte).toString(16).padStart(2, "0")).join("");
}

function migratePorkReceiptsSchema() {
  let backup = null;
  try {
    const result = withScriptLock_(() => {
      backup = backupDatabase();
      const spreadsheet = getSpreadsheet_();
      const receiptSheet = spreadsheet.getSheetByName("PorkReceipts") || spreadsheet.insertSheet("PorkReceipts");
      const itemSheet = spreadsheet.getSheetByName("PorkReceiptItems") || spreadsheet.insertSheet("PorkReceiptItems");
      return {
        backup,
        sheets: {
          PorkReceipts: alignSheetSchema_("PorkReceipts", receiptSheet),
          PorkReceiptItems: alignSheetSchema_("PorkReceiptItems", itemSheet),
        },
      };
    });
    audit_("migratePorkReceiptsSchema", true, "maintenance", result.backup.backupId, "SCHEMA_MIGRATED");
    return { ok: true, ...result };
  } catch (error) {
    audit_("migratePorkReceiptsSchema", false, "maintenance", (backup && backup.backupId) || "", error.code || "MIGRATION_FAILED");
    throw error;
  }
}

function migrateProductCategorySchema() {
  let backup = null;
  try {
    const result = withScriptLock_(() => {
      backup = backupDatabase();
      const sheet = getSheet_("Products");
      const migration = alignSheetSchema_("Products", sheet);
      const products = readObjects_("Products");
      let backfilled = 0;

      products.forEach((product) => {
        const category = String(product.category || "").trim();
        if (category) return;
        upsertRow_("Products", "id", {
          id: product.id,
          category: inferProductCategory_(product.id),
        });
        backfilled += 1;
      });

      return { backup, migration, backfilled };
    });
    audit_("migrateProductCategorySchema", true, "Products", result.backup.backupId, "SCHEMA_MIGRATED");
    return { ok: true, ...result };
  } catch (error) {
    audit_("migrateProductCategorySchema", false, "Products", (backup && backup.backupId) || "", error.code || "MIGRATION_FAILED");
    throw error;
  }
}

function cleanupTestData() {
  const removed = withScriptLock_(() => {
    const removed = {
      customers: deleteRowsByPrefix_("Customers", "id", "TST-"),
      sellers: deleteRowsByPrefix_("Sellers", "id", "TST-"),
      orders: deleteOrdersByPrefix_("TST-"),
      products: deleteRowsByPrefix_("Products", "name", "TST-"),
    };
    return removed;
  });
  audit_("cleanupTestData", true, "maintenance", "TST-", "OK");
  return { ok: true, removed };
}

function seedOrderLoadTestData() {
  const result = withScriptLock_(() => {
    assertOrderLoadTestTarget_();
    const sheets = getOrderLoadTestSheets_();
    assertOrderLoadTestSchemas_(sheets);
    const existing = readOrderLoadTestFixture_(sheets);
    const existingCount = existing.customers.length + existing.orders.length + existing.orderItems.length;

    if (existingCount > 0) {
      return {
        ...verifyOrderLoadTestDataOnSheets_(sheets),
        changed: false,
        inserted: { customers: 0, orders: 0, orderItems: 0 },
      };
    }

    const fixture = buildOrderLoadTestFixture_(getOrderLoadTestDateKeys_(new Date()));
    appendOrderLoadTestRows_("Customers", sheets.Customers, fixture.customers);
    appendOrderLoadTestRows_("Orders", sheets.Orders, fixture.orders);
    appendOrderLoadTestRows_("OrderItems", sheets.OrderItems, fixture.orderItems);

    return {
      ...verifyOrderLoadTestDataOnSheets_(sheets),
      changed: true,
      inserted: {
        customers: fixture.customers.length,
        orders: fixture.orders.length,
        orderItems: fixture.orderItems.length,
      },
    };
  });
  console.log(JSON.stringify({ action: "seedOrderLoadTestData", ...result }));
  return { ok: true, ...result };
}

function verifyOrderLoadTestData() {
  const verification = withScriptLock_(() => {
    assertOrderLoadTestTarget_();
    const sheets = getOrderLoadTestSheets_();
    assertOrderLoadTestSchemas_(sheets);
    return verifyOrderLoadTestDataOnSheets_(sheets);
  });
  console.log(JSON.stringify({ action: "verifyOrderLoadTestData", ...verification }));
  return { ok: true, ...verification };
}

function cleanupOrderLoadTestData() {
  const result = withScriptLock_(() => {
    assertOrderLoadTestTarget_();
    const sheets = getOrderLoadTestSheets_();
    assertOrderLoadTestSchemas_(sheets);
    const removed = {
      orderItems: deleteOrderLoadTestRows_("OrderItems", sheets.OrderItems, "orderId"),
      orders: deleteOrderLoadTestRows_("Orders", sheets.Orders, "orderId"),
      customers: deleteOrderLoadTestRows_("Customers", sheets.Customers, "id"),
    };
    const remainingFixture = readOrderLoadTestFixture_(sheets);
    const remaining = {
      customers: remainingFixture.customers.length,
      orders: remainingFixture.orders.length,
      orderItems: remainingFixture.orderItems.length,
    };
    if (remaining.customers || remaining.orders || remaining.orderItems) {
      throw apiError_("PERF_FIXTURE_CLEANUP_INCOMPLETE", "Order load-test cleanup did not remove every fixture row.");
    }
    return { fixturePrefix: ORDER_LOAD_TEST_PREFIX, removed, remaining };
  });
  console.log(JSON.stringify({ action: "cleanupOrderLoadTestData", ...result }));
  return { ok: true, ...result };
}

function seedReceivingLoadTestData() {
  const result = withScriptLock_(() => {
    assertOrderLoadTestTarget_();
    const sheets = getReceivingLoadTestSheets_();
    assertReceivingLoadTestSchemas_(sheets);
    const existing = readReceivingLoadTestFixture_(sheets);
    const existingCount = existing.receipts.length + existing.receiptItems.length;

    if (existingCount > 0) {
      return {
        ...verifyReceivingLoadTestDataOnSheets_(sheets),
        changed: false,
        inserted: { receipts: 0, receiptItems: 0 },
      };
    }

    const fixture = buildReceivingLoadTestFixture_(getOrderLoadTestDateKeys_(new Date()));
    appendOrderLoadTestRows_("PorkReceipts", sheets.PorkReceipts, fixture.receipts);
    appendOrderLoadTestRows_("PorkReceiptItems", sheets.PorkReceiptItems, fixture.receiptItems);

    return {
      ...verifyReceivingLoadTestDataOnSheets_(sheets),
      changed: true,
      inserted: {
        receipts: fixture.receipts.length,
        receiptItems: fixture.receiptItems.length,
      },
    };
  });
  console.log(JSON.stringify({ action: "seedReceivingLoadTestData", ...result }));
  return { ok: true, ...result };
}

function verifyReceivingLoadTestData() {
  const verification = withScriptLock_(() => {
    assertOrderLoadTestTarget_();
    const sheets = getReceivingLoadTestSheets_();
    assertReceivingLoadTestSchemas_(sheets);
    return verifyReceivingLoadTestDataOnSheets_(sheets);
  });
  console.log(JSON.stringify({ action: "verifyReceivingLoadTestData", ...verification }));
  return { ok: true, ...verification };
}

function cleanupReceivingLoadTestData() {
  const result = withScriptLock_(() => {
    assertOrderLoadTestTarget_();
    const sheets = getReceivingLoadTestSheets_();
    assertReceivingLoadTestSchemas_(sheets);
    const removed = {
      receiptItems: deleteOrderLoadTestRows_("PorkReceiptItems", sheets.PorkReceiptItems, "receiptId"),
      receipts: deleteOrderLoadTestRows_("PorkReceipts", sheets.PorkReceipts, "receiptId"),
    };
    const remainingFixture = readReceivingLoadTestFixture_(sheets);
    const remaining = {
      receipts: remainingFixture.receipts.length,
      receiptItems: remainingFixture.receiptItems.length,
    };
    if (remaining.receipts || remaining.receiptItems) {
      throw apiError_("PERF_FIXTURE_CLEANUP_INCOMPLETE", "Receiving load-test cleanup did not remove every fixture row.");
    }
    return { fixturePrefix: ORDER_LOAD_TEST_PREFIX, removed, remaining };
  });
  console.log(JSON.stringify({ action: "cleanupReceivingLoadTestData", ...result }));
  return { ok: true, ...result };
}

function assertOrderLoadTestTarget_() {
  const configuredId = String(
    PropertiesService.getScriptProperties().getProperty(SPREADSHEET_ID_PROPERTY) || ""
  ).trim();
  if (!configuredId) {
    throw apiError_("PERF_FIXTURE_TARGET_REQUIRED", `${SPREADSHEET_ID_PROPERTY} must point to an isolated test spreadsheet.`);
  }
  if (configuredId === SPREADSHEET_ID) {
    throw apiError_("PERF_FIXTURE_PRODUCTION_TARGET", "Order load-test data cannot target the fallback spreadsheet.");
  }
}

function getOrderLoadTestSheets_() {
  return {
    Customers: getSheet_("Customers"),
    Orders: getSheet_("Orders"),
    OrderItems: getSheet_("OrderItems"),
  };
}

function getReceivingLoadTestSheets_() {
  return {
    PorkReceipts: getSheet_("PorkReceipts"),
    PorkReceiptItems: getSheet_("PorkReceiptItems"),
  };
}

function assertOrderLoadTestSchemas_(sheets) {
  ["Customers", "Orders", "OrderItems"].forEach((sheetName) => {
    const sheet = sheets[sheetName];
    const expectedHeaders = SHEETS[sheetName];
    if (!sheet || sheet.getLastRow() === 0) {
      throw apiError_("PERF_FIXTURE_SCHEMA_MISMATCH", `Missing ${sheetName} schema in the load-test spreadsheet.`);
    }
    const currentHeaders = readNormalizedHeaders_(sheet, Math.max(sheet.getLastColumn(), expectedHeaders.length));
    if (!headersExactlyMatch_(currentHeaders, expectedHeaders)) {
      throw apiError_("PERF_FIXTURE_SCHEMA_MISMATCH", `${sheetName} headers do not match the expected schema.`);
    }
  });
}

function assertReceivingLoadTestSchemas_(sheets) {
  ["PorkReceipts", "PorkReceiptItems"].forEach((sheetName) => {
    const sheet = sheets[sheetName];
    const expectedHeaders = SHEETS[sheetName];
    if (!sheet || sheet.getLastRow() === 0) {
      throw apiError_("PERF_FIXTURE_SCHEMA_MISMATCH", `Missing ${sheetName} schema in the load-test spreadsheet.`);
    }
    const currentHeaders = readNormalizedHeaders_(sheet, Math.max(sheet.getLastColumn(), expectedHeaders.length));
    if (!headersExactlyMatch_(currentHeaders, expectedHeaders)) {
      throw apiError_("PERF_FIXTURE_SCHEMA_MISMATCH", `${sheetName} headers do not match the expected schema.`);
    }
  });
}

function getOrderLoadTestDateKeys_(now) {
  const reference = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const timezone = Session.getScriptTimeZone();
  return Array.from({ length: 15 }, (_, index) => {
    const offsetDays = 14 - index;
    const date = new Date(reference.getTime() - offsetDays * 24 * 60 * 60 * 1000);
    return Utilities.formatDate(date, timezone, "yyyy-MM-dd");
  });
}

function buildOrderLoadTestFixture_(dateKeys) {
  if (!Array.isArray(dateKeys) || dateKeys.length !== 15 || !dateKeys.every((key) => /^\d{4}-\d{2}-\d{2}$/.test(key))) {
    throw apiError_("PERF_FIXTURE_DATE_KEYS_INVALID", "Order load-test fixture requires 15 date keys.");
  }

  const customers = Array.from({ length: ORDER_LOAD_TEST_CUSTOMER_COUNT }, (_, index) => {
    const customerNumber = index + 1;
    return objectToSheetRow_("Customers", {
      id: `${ORDER_LOAD_TEST_PREFIX}C${String(customerNumber).padStart(3, "0")}`,
      name: `ลูกค้าทดสอบประสิทธิภาพ ${String(customerNumber).padStart(2, "0")}`,
      address: "ที่อยู่สำหรับทดสอบเท่านั้น",
      note: ORDER_LOAD_TEST_PREFIX,
      active: true,
      customPrices: "{}",
      savedProducts: "[]",
      savedCustomProducts: "[]",
      category: ORDER_LOAD_TEST_CATEGORIES[index % ORDER_LOAD_TEST_CATEGORIES.length],
    });
  });

  const orders = [];
  const orderItems = [];
  let orderIndex = 0;
  dateKeys.forEach((dateKey, dateIndex) => {
    const ordersForDate = dateIndex < 5 ? 34 : 33;
    for (let dateOrderIndex = 0; dateOrderIndex < ordersForDate; dateOrderIndex += 1) {
      const orderNumber = orderIndex + 1;
      const orderId = `${ORDER_LOAD_TEST_PREFIX}ORD-${String(orderNumber).padStart(3, "0")}`;
      const customerNumber = (orderIndex % ORDER_LOAD_TEST_CUSTOMER_COUNT) + 1;
      const customerId = `${ORDER_LOAD_TEST_PREFIX}C${String(customerNumber).padStart(3, "0")}`;
      const customerName = `ลูกค้าทดสอบประสิทธิภาพ ${String(customerNumber).padStart(2, "0")}`;
      const itemCount = getOrderLoadTestItemCount_(orderIndex);
      let orderTotal = 0;

      for (let itemIndex = 0; itemIndex < itemCount; itemIndex += 1) {
        const product = ORDER_LOAD_TEST_CATALOG[(orderIndex + itemIndex) % ORDER_LOAD_TEST_CATALOG.length];
        const weight = Number((0.5 + ((orderIndex + itemIndex) % 12) * 0.125).toFixed(3));
        const amount = Number((weight * product.price + ((orderIndex + itemIndex) % 4) * 0.25).toFixed(2));
        orderTotal += amount;
        orderItems.push(objectToSheetRow_("OrderItems", {
          orderId,
          productId: product.id,
          name: product.name,
          amount,
          weight,
          price: product.price,
        }));
      }

      const minute = String(dateOrderIndex).padStart(2, "0");
      const timestamp = `${dateKey}T03:${minute}:00.000Z`;
      const deliveryStatus = ["pickup", "pending", "delivered"][orderIndex % 3];
      const orderStatus = orderIndex % 11 === 0
        ? "cancelled"
        : (deliveryStatus === "delivered" ? "completed" : "active");
      orders.push(objectToSheetRow_("Orders", {
        orderId,
        clientRequestId: `${ORDER_LOAD_TEST_PREFIX}REQ-${String(orderNumber).padStart(3, "0")}`,
        time: `10:${minute}`,
        sellerId: "S001",
        seller: "Admin",
        customerId,
        customerName,
        phone: "-",
        total: Math.floor(orderTotal),
        paymentStatus: orderIndex % 2 === 0 ? "paid" : "unpaid",
        deliveryStatus,
        orderStatus,
        deliveryAddress: "ที่อยู่สำหรับทดสอบเท่านั้น",
        note: ORDER_LOAD_TEST_PREFIX,
        createdAt: timestamp,
        updatedAt: timestamp,
      }));
      orderIndex += 1;
    }
  });

  if (orders.length !== ORDER_LOAD_TEST_ORDER_COUNT || orderItems.length !== ORDER_LOAD_TEST_ITEM_COUNT) {
    throw apiError_("PERF_FIXTURE_BUILD_FAILED", "Order load-test fixture counts are invalid.");
  }
  return { customers, orders, orderItems };
}

function getOrderLoadTestItemCount_(orderIndex) {
  const block = [1, 1, 2, 3, 4, 5, 7, 8, 1, 2, 3, 4, 5, 5, 6, 7];
  if (orderIndex < 496) return block[orderIndex % block.length];
  return [1, 3, 5, 7][orderIndex - 496];
}

function buildReceivingLoadTestFixture_(dateKeys) {
  if (!Array.isArray(dateKeys) || dateKeys.length !== 15 || !dateKeys.every((key) => /^\d{4}-\d{2}-\d{2}$/.test(key))) {
    throw apiError_("PERF_FIXTURE_DATE_KEYS_INVALID", "Receiving load-test fixture requires 15 date keys.");
  }

  const receipts = [];
  const receiptItems = [];
  let receiptIndex = 0;
  dateKeys.forEach((dateKey, dateIndex) => {
    const receiptsForDate = dateIndex < 10 ? 7 : 6;
    for (let dateReceiptIndex = 0; dateReceiptIndex < receiptsForDate; dateReceiptIndex += 1) {
      const receiptNumber = receiptIndex + 1;
      const receiptId = `${ORDER_LOAD_TEST_PREFIX}RCV-${String(receiptNumber).padStart(3, "0")}`;
      let totalCost = 0;
      let totalWeight = 0;

      RECEIVING_LOAD_TEST_CATALOG.forEach((product, itemIndex) => {
        const weight = Number((1 + ((receiptIndex * 3 + itemIndex * 5) % 16) * 0.125).toFixed(3));
        const rawAmount = Number((weight * product.unitCost + ((receiptIndex + itemIndex) % 4) * 0.25).toFixed(2));
        const amount = floorPorkReceiptLineAmount_(rawAmount);
        totalCost += amount;
        totalWeight += weight;
        receiptItems.push(objectToSheetRow_("PorkReceiptItems", {
          receiptId,
          productId: product.id,
          name: product.name,
          amount,
          weight,
          unitCost: product.unitCost,
          customItem: false,
        }));
      });

      const minute = String(dateReceiptIndex).padStart(2, "0");
      const receivedAt = `${dateKey}T01:${minute}:00.000Z`;
      receipts.push(objectToSheetRow_("PorkReceipts", {
        receiptId,
        clientRequestId: `${ORDER_LOAD_TEST_PREFIX}RCV-REQ-${String(receiptNumber).padStart(3, "0")}`,
        receivedAt,
        sourceName: `ฟาร์มทดสอบประสิทธิภาพ ${String((receiptIndex % 4) + 1).padStart(2, "0")}`,
        receiverId: "S001",
        receiverName: "Admin",
        totalCost,
        totalWeight: Number(totalWeight.toFixed(3)),
        note: ORDER_LOAD_TEST_PREFIX,
        createdAt: receivedAt,
        updatedAt: receivedAt,
      }));
      receiptIndex += 1;
    }
  });

  if (receipts.length !== RECEIVING_LOAD_TEST_RECEIPT_COUNT || receiptItems.length !== RECEIVING_LOAD_TEST_ITEM_COUNT) {
    throw apiError_("PERF_FIXTURE_BUILD_FAILED", "Receiving load-test fixture counts are invalid.");
  }
  return { receipts, receiptItems };
}

function objectToSheetRow_(sheetName, record) {
  return SHEETS[sheetName].map((header) => record[header] ?? "");
}

function appendOrderLoadTestRows_(sheetName, sheet, rows) {
  if (!rows.length) return;
  const headers = SHEETS[sheetName];
  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
  invalidateSheetCache_(sheetName);
}

function readOrderLoadTestFixture_(sheets) {
  return {
    customers: readOrderLoadTestRows_(sheets.Customers, "Customers", "id"),
    orders: readOrderLoadTestRows_(sheets.Orders, "Orders", "orderId"),
    orderItems: readOrderLoadTestRows_(sheets.OrderItems, "OrderItems", "orderId"),
  };
}

function readReceivingLoadTestFixture_(sheets) {
  return {
    receipts: readOrderLoadTestRows_(sheets.PorkReceipts, "PorkReceipts", "receiptId"),
    receiptItems: readOrderLoadTestRows_(sheets.PorkReceiptItems, "PorkReceiptItems", "receiptId"),
  };
}

function readOrderLoadTestRows_(sheet, sheetName, keyName) {
  const headers = SHEETS[sheetName];
  const keyIndex = headers.indexOf(keyName);
  const values = sheet.getDataRange().getValues();
  return values.slice(1)
    .filter((row) => String(row[keyIndex] || "").startsWith(ORDER_LOAD_TEST_PREFIX))
    .map((row) => row.slice(0, headers.length));
}

function verifyOrderLoadTestDataOnSheets_(sheets) {
  const fixture = readOrderLoadTestFixture_(sheets);
  if (
    fixture.customers.length !== ORDER_LOAD_TEST_CUSTOMER_COUNT ||
    fixture.orders.length !== ORDER_LOAD_TEST_ORDER_COUNT ||
    fixture.orderItems.length !== ORDER_LOAD_TEST_ITEM_COUNT
  ) {
    throw apiError_("PERF_FIXTURE_INCOMPLETE", "Order load-test fixture is missing or partial.");
  }

  const orderHeaders = SHEETS.Orders;
  const createdAtIndex = orderHeaders.indexOf("createdAt");
  const dateCounts = fixture.orders.reduce((counts, row) => {
    const dateKey = String(row[createdAtIndex] || "").slice(0, 10);
    counts[dateKey] = Number(counts[dateKey] || 0) + 1;
    return counts;
  }, {});
  const dateKeys = Object.keys(dateCounts).sort();
  const dateDistribution = dateKeys.map((dateKey) => ({ dateKey, count: dateCounts[dateKey] }));
  const distributionIsValid = dateKeys.length === 15 && dateDistribution.every((bucket, index) =>
    bucket.count === (index < 5 ? 34 : 33)
  );
  const datesAreConsecutive = dateKeys.every((dateKey, index) => {
    if (index === 0) return /^\d{4}-\d{2}-\d{2}$/.test(dateKey);
    return new Date(`${dateKey}T00:00:00.000Z`).getTime() -
      new Date(`${dateKeys[index - 1]}T00:00:00.000Z`).getTime() === 24 * 60 * 60 * 1000;
  });
  if (!distributionIsValid || !datesAreConsecutive) {
    throw apiError_("PERF_FIXTURE_DATE_DISTRIBUTION_INVALID", "Order load-test date distribution is invalid.");
  }

  const expectedFixture = buildOrderLoadTestFixture_(dateKeys);
  const fingerprint = fingerprintOrderLoadTestFixture_(fixture);
  const deterministicFingerprint = fingerprintOrderLoadTestFixture_(expectedFixture);
  if (fingerprint !== deterministicFingerprint) {
    throw apiError_("PERF_FIXTURE_INTEGRITY_MISMATCH", "Order load-test fixture differs from its deterministic definition.");
  }

  const orderIdIndex = SHEETS.OrderItems.indexOf("orderId");
  const itemCounts = fixture.orderItems.reduce((counts, row) => {
    const orderId = String(row[orderIdIndex] || "");
    counts[orderId] = Number(counts[orderId] || 0) + 1;
    return counts;
  }, {});
  const itemCountValues = Object.values(itemCounts);
  const countOrderValues = (header) => {
    const index = SHEETS.Orders.indexOf(header);
    return fixture.orders.reduce((counts, row) => {
      const value = String(row[index] || "");
      counts[value] = Number(counts[value] || 0) + 1;
      return counts;
    }, {});
  };
  return {
    fixturePrefix: ORDER_LOAD_TEST_PREFIX,
    changed: false,
    customers: fixture.customers.length,
    orders: fixture.orders.length,
    orderItems: fixture.orderItems.length,
    categories: ORDER_LOAD_TEST_CATEGORIES.length,
    dateBuckets: dateDistribution.length,
    dateDistribution,
    firstDateKey: dateKeys[0],
    lastDateKey: dateKeys[dateKeys.length - 1],
    fingerprintAlgorithm: "SHA-256",
    fingerprint,
    deterministicFingerprint,
    statusDistribution: {
      payment: countOrderValues("paymentStatus"),
      delivery: countOrderValues("deliveryStatus"),
      order: countOrderValues("orderStatus"),
    },
    integrity: {
      deterministic: true,
      minItemsPerOrder: Math.min(...itemCountValues),
      maxItemsPerOrder: Math.max(...itemCountValues),
      averageItemsPerOrder: fixture.orderItems.length / fixture.orders.length,
    },
  };
}

function verifyReceivingLoadTestDataOnSheets_(sheets) {
  const fixture = readReceivingLoadTestFixture_(sheets);
  if (
    fixture.receipts.length !== RECEIVING_LOAD_TEST_RECEIPT_COUNT ||
    fixture.receiptItems.length !== RECEIVING_LOAD_TEST_ITEM_COUNT
  ) {
    throw apiError_("PERF_FIXTURE_INCOMPLETE", "Receiving load-test fixture is missing or partial.");
  }

  const receiptHeaders = SHEETS.PorkReceipts;
  const receivedAtIndex = receiptHeaders.indexOf("receivedAt");
  const dateCounts = fixture.receipts.reduce((counts, row) => {
    const dateKey = String(row[receivedAtIndex] || "").slice(0, 10);
    counts[dateKey] = Number(counts[dateKey] || 0) + 1;
    return counts;
  }, {});
  const dateKeys = Object.keys(dateCounts).sort();
  const dateDistribution = dateKeys.map((dateKey) => ({ dateKey, count: dateCounts[dateKey] }));
  const distributionIsValid = dateKeys.length === 15 && dateDistribution.every((bucket, index) =>
    bucket.count === (index < 10 ? 7 : 6)
  );
  const datesAreConsecutive = dateKeys.every((dateKey, index) => {
    if (index === 0) return /^\d{4}-\d{2}-\d{2}$/.test(dateKey);
    return new Date(`${dateKey}T00:00:00.000Z`).getTime() -
      new Date(`${dateKeys[index - 1]}T00:00:00.000Z`).getTime() === 24 * 60 * 60 * 1000;
  });
  if (!distributionIsValid || !datesAreConsecutive) {
    throw apiError_("PERF_FIXTURE_DATE_DISTRIBUTION_INVALID", "Receiving load-test date distribution is invalid.");
  }

  const expectedFixture = buildReceivingLoadTestFixture_(dateKeys);
  const fingerprint = fingerprintReceivingLoadTestFixture_(fixture);
  const deterministicFingerprint = fingerprintReceivingLoadTestFixture_(expectedFixture);
  if (fingerprint !== deterministicFingerprint) {
    throw apiError_("PERF_FIXTURE_INTEGRITY_MISMATCH", "Receiving load-test fixture differs from its deterministic definition.");
  }

  const itemReceiptIdIndex = SHEETS.PorkReceiptItems.indexOf("receiptId");
  const itemCounts = fixture.receiptItems.reduce((counts, row) => {
    const receiptId = String(row[itemReceiptIdIndex] || "");
    counts[receiptId] = Number(counts[receiptId] || 0) + 1;
    return counts;
  }, {});
  const itemCountValues = Object.values(itemCounts);
  const receiptsById = fixture.receipts.reduce((record, row) => {
    record[String(row[0] || "")] = row;
    return record;
  }, {});
  const amountIndex = SHEETS.PorkReceiptItems.indexOf("amount");
  const weightIndex = SHEETS.PorkReceiptItems.indexOf("weight");
  const totalCostIndex = receiptHeaders.indexOf("totalCost");
  const totalWeightIndex = receiptHeaders.indexOf("totalWeight");
  const totalsAreValid = Object.keys(receiptsById).every((receiptId) => {
    const items = fixture.receiptItems.filter((row) => String(row[itemReceiptIdIndex] || "") === receiptId);
    const rawCost = items.reduce((total, row) => total + Number(row[amountIndex] || 0), 0);
    const rawWeight = items.reduce((total, row) => total + Number(row[weightIndex] || 0), 0);
    const receipt = receiptsById[receiptId];
    return Number(receipt[totalCostIndex]) === rawCost &&
      items.every((row) => Number.isInteger(Number(row[amountIndex]))) &&
      Number(receipt[totalWeightIndex]) === Number(rawWeight.toFixed(3));
  });
  if (!totalsAreValid || itemCountValues.length !== RECEIVING_LOAD_TEST_RECEIPT_COUNT || itemCountValues.some((count) => count !== 10)) {
    throw apiError_("PERF_FIXTURE_INTEGRITY_MISMATCH", "Receiving load-test receipt relationships are invalid.");
  }

  return {
    fixturePrefix: ORDER_LOAD_TEST_PREFIX,
    changed: false,
    receipts: fixture.receipts.length,
    receiptItems: fixture.receiptItems.length,
    dateBuckets: dateDistribution.length,
    dateDistribution,
    firstDateKey: dateKeys[0],
    lastDateKey: dateKeys[dateKeys.length - 1],
    fingerprintAlgorithm: "SHA-256",
    fingerprint,
    deterministicFingerprint,
    integrity: {
      deterministic: true,
      itemsPerReceipt: 10,
      lineAmountsRoundedDown: true,
    },
  };
}

function fingerprintOrderLoadTestFixture_(fixture) {
  const customers = fixture.customers.slice().sort((left, right) => String(left[0]).localeCompare(String(right[0])));
  const orders = fixture.orders.slice().sort((left, right) => String(left[0]).localeCompare(String(right[0])));
  const orderItems = fixture.orderItems.slice().sort((left, right) => {
    const byOrder = String(left[0]).localeCompare(String(right[0]));
    return byOrder || String(left[1]).localeCompare(String(right[1]));
  });
  return sha256OrderLoadTestValues_([
    ["Customers", ...customers],
    ["Orders", ...orders],
    ["OrderItems", ...orderItems],
  ]);
}

function fingerprintReceivingLoadTestFixture_(fixture) {
  const receipts = fixture.receipts.slice().sort((left, right) => String(left[0]).localeCompare(String(right[0])));
  const receiptItems = fixture.receiptItems.slice().sort((left, right) => {
    const byReceipt = String(left[0]).localeCompare(String(right[0]));
    return byReceipt || String(left[1]).localeCompare(String(right[1]));
  });
  return sha256OrderLoadTestValues_([
    ["PorkReceipts", ...receipts],
    ["PorkReceiptItems", ...receiptItems],
  ]);
}

function sha256OrderLoadTestValues_(values) {
  const canonical = values.map((group) => group.map((row) => {
    if (!Array.isArray(row)) return String(row);
    return row.map((value) => {
      if (value instanceof Date) return { type: "date", value: value.toISOString() };
      if (typeof value === "number") return { type: "number", value: String(value) };
      if (typeof value === "boolean") return { type: "boolean", value: value ? "true" : "false" };
      return { type: "string", value: String(value ?? "") };
    });
  }));
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify(canonical),
    Utilities.Charset.UTF_8
  );
  return digest.map((byte) => (byte < 0 ? byte + 256 : byte).toString(16).padStart(2, "0")).join("");
}

function deleteOrderLoadTestRows_(sheetName, sheet, keyName) {
  const headers = SHEETS[sheetName];
  const keyIndex = headers.indexOf(keyName);
  const values = sheet.getDataRange().getValues();
  const rowNumbers = values.reduce((matches, row, index) => {
    if (index > 0 && String(row[keyIndex] || "").startsWith(ORDER_LOAD_TEST_PREFIX)) matches.push(index + 1);
    return matches;
  }, []);
  deleteRowGroups_(sheet, rowNumbers);
  if (rowNumbers.length) invalidateSheetCache_(sheetName);
  return rowNumbers.length;
}

function deactivateRetiredProducts() {
  const result = withScriptLock_(() => {
    const sheet = getSheet_("Products");
    ensureSheetHeaders_("Products", sheet);
    const headers = SHEETS.Products;
    const idIndex = headers.indexOf("id");
    const activeIndex = headers.indexOf("active");
    const values = sheet.getDataRange().getValues();
    let deactivated = 0;

    values.slice(1).forEach((row, index) => {
      const productId = String(row[idIndex] || "").trim();
      if (!isRetiredProductId_(productId) || row[activeIndex] === false) return;
      sheet.getRange(index + 2, activeIndex + 1).setValue(false);
      deactivated += 1;
    });

    return {
      ok: true,
      entityType: "maintenance",
      id: "Products",
      retiredProductIds: RETIRED_PRODUCT_IDS.slice(),
      deactivated,
    };
  });
  audit_("deactivateRetiredProducts", true, "maintenance", "Products", "OK");
  return result;
}

function migrateSellerPins() {
  const result = withScriptLock_(() => {
    const sheet = getSheet_("Sellers");
    ensureSheetHeaders_("Sellers", sheet);
    const sellers = readObjects_("Sellers");
    let migrated = 0;

    sellers.forEach((seller) => {
      const legacyPin = String(seller.pin || "");
      if (!legacyPin || seller.pinHash) return;
      if (!/^\d{4,12}$/.test(legacyPin)) {
        throw apiError_("INVALID_PIN", `Invalid PIN for seller ${seller.id}.`);
      }
      const credentials = createSellerPinCredentials_(legacyPin);
      upsertRow_("Sellers", "id", {
        id: seller.id,
        pin: "",
        pinHash: credentials.pinHash,
        pinSalt: credentials.pinSalt,
      });
      migrated += 1;
    });

    return { ok: true, entityType: "maintenance", id: "Sellers", migrated };
  });
  audit_("migrateSellerPins", true, "maintenance", "Sellers", "OK");
  return result;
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

      return headers.map((header) => {
        if (header === "id") return id;
        if (header === "price") return price;
        if (header === "active") return active;
        if (header === "category") return current.category || catalogRow[headers.indexOf("category")];
        return catalogRow[headers.indexOf(header)];
      });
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
  Logger.log("Use this token in the server-only GOOGLE_SCRIPT_TOKEN:");
  Logger.log(token);
  return token;
}

function setPinPepper() {
  const pepper = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  PropertiesService.getScriptProperties().setProperty(PIN_PEPPER_PROPERTY, pepper);
  Logger.log("PIN pepper is configured. Do not rotate it after migrating seller PINs.");
  return { ok: true };
}

function doGet(event) {
  return handleRequest_(event);
}

function doPost(event) {
  return handleRequest_(event);
}

function handleRequest_(event) {
  resetRequestContext_();
  let action = "";
  let authorized = false;
  let actorId = "";
  let targetEntityId = "";
  let targetEntityType = "";
  const startedAt = Date.now();
  try {
    const payload = parsePayload_(event);
    actorId = String(payload.actor && payload.actor.sellerId || "");
    targetEntityId = String(payload.orderId || payload.receiptId || payload.productId || "");
    targetEntityType = payload.productId ? "product" : (payload.receiptId ? "porkReceipt" : (payload.orderId ? "order" : ""));
    assertAuthorized_(payload, event);
    authorized = true;
    action = normalizeAction_(payload.action || (event.parameter && event.parameter.action));
    const result = dispatchAction_(action, payload);
    if (!READ_ONLY_ACTIONS[action] && action !== "loginSeller") {
      audit_(action, result.ok !== false, result.entityType || "", result.id || result.orderId || result.receiptId || "", result.code || "OK", actorId);
    }
    return json_({ ...result, durationMs: Date.now() - startedAt });
  } catch (error) {
    if (authorized && action && API_ACTIONS[action] && !READ_ONLY_ACTIONS[action]) {
      audit_(action, false, targetEntityType, targetEntityId, error.code || "ERROR", actorId);
    }
    const code = error.code || "ERROR";
    return json_({
      ok: false,
      code,
      error: getPublicErrorMessage_(error),
      durationMs: Date.now() - startedAt,
    });
  }
}

function dispatchAction_(action, payload) {
  if (!API_ACTIONS[action]) throw apiError_("UNKNOWN_ACTION", "Unknown action.");
  if ([
    "createOrder",
    "updateOrder",
    "updateOrderStatus",
    "recordOrderPayment",
    "deleteOrder",
    "mergeCustomerBills",
    "updateMergedBillStatus",
  ].includes(action)) {
    assertOrderPaymentsSchemaAvailable_();
  }
  if (action === "getLoginSellers") return getLoginSellers_();
  if (action === "loginSeller") return loginSeller_(payload);
  if (action === "getInitialData") return getInitialData_();
  if (action === "getSellers") return getSellers_(payload);
  if (action === "createOrder") return createOrder_(payload.order, payload.actor);
  if (action === "updateOrder") return updateOrder_(payload.order, payload.actor);
  if (action === "updateOrderStatus") return updateOrderStatus_(payload);
  if (action === "recordOrderPayment") return recordOrderPayment_(payload);
  if (action === "deleteOrder") return deleteOrder_(payload);
  if (action === "mergeCustomerBills") return mergeCustomerBills_(payload);
  if (action === "updateMergedBillStatus") return updateMergedBillStatus_(payload);
  if (action === "cancelMergedBill") return cancelMergedBill_(payload);
  if (action === "getPorkReceipts") return getPorkReceipts_(payload);
  if (action === "getPorkReceivingDashboard") return getPorkReceivingDashboard_(payload);
  if (action === "getPorkReceivingWeightBreakdown") return getPorkReceivingWeightBreakdown_(payload);
  if (action === "createPorkReceipt") return createPorkReceipt_(payload);
  if (action === "updatePorkReceipt") return updatePorkReceipt_(payload);
  if (action === "deletePorkReceipt") return deletePorkReceipt_(payload);
  if (action === "upsertCustomer") return upsertCustomer_(payload);
  if (action === "createSeller") return createSeller_(payload);
  if (action === "updateSeller") return updateSeller_(payload);
  if (action === "setSellerActive") return setSellerActive_(payload);
  if (action === "deleteCustomer") return mutateDelete_("Customers", "id", payload.id);
  if (action === "deleteSeller") {
    return setSellerActive_({ ...payload, active: false });
  }
  if (action === "getProducts") return getProducts_(payload);
  if (action === "createProduct") return createProduct_(payload);
  if (action === "deleteProduct") return deleteProduct_(payload);
  if (action === "updateProductPrice") return updateProductPrice_(payload);
  if (action === "updateProductPrices") return updateProductPrices_(payload);
  throw apiError_("UNKNOWN_ACTION", "Unknown action.");
}

function getLoginSellers_() {
  const cached = getCachedLoginSellers_();
  if (cached) return { ok: true, sellers: cached, cached: true };

  const spreadsheet = getSpreadsheet_();
  const sellers = readObjectsFromSpreadsheet_(spreadsheet, "Sellers")
    .filter((row) => isActive_(row))
    .map(toPublicSeller_);
  putCachedLoginSellers_(sellers);
  return { ok: true, sellers };
}

function getSellers_(payload) {
  const sellers = readObjects_("Sellers").map(toPublicSeller_);
  assertAdminActorFromRows_(sellers, payload && payload.actor);
  return { ok: true, sellers };
}

function loginSeller_(payload) {
  const sellerId = validateId_(payload.sellerId, "sellerId");
  const pin = String(payload.pin || "");
  if (!/^\d{4,12}$/.test(pin)) {
    throw apiError_("INVALID_CREDENTIALS", "Seller or PIN is incorrect.");
  }

  const spreadsheet = getSpreadsheet_();
  const activeSellers = readObjectsFromSpreadsheet_(spreadsheet, "Sellers")
    .filter((row) => isActive_(row));
  const seller = activeSellers
    .find((row) => String(row.id) === sellerId);
  if (!seller || !verifySellerPin_(seller, pin)) {
    throw apiError_("INVALID_CREDENTIALS", "Seller or PIN is incorrect.");
  }

  return {
    ok: true,
    seller: toPublicSeller_(seller),
    initialData: null,
  };
}

function getCachedLoginSellers_() {
  try {
    const value = CacheService.getScriptCache().get(LOGIN_SELLERS_CACHE_KEY);
    if (!value) return null;
    const sellers = JSON.parse(value);
    return Array.isArray(sellers) ? sellers : null;
  } catch (error) {
    return null;
  }
}

function putCachedLoginSellers_(sellers) {
  try {
    CacheService.getScriptCache().put(
      LOGIN_SELLERS_CACHE_KEY,
      JSON.stringify(sellers || []),
      LOGIN_SELLERS_CACHE_SECONDS
    );
  } catch (error) {
    // Cache failure must not block login.
  }
}

function clearLoginSellersCache_() {
  try {
    CacheService.getScriptCache().remove(LOGIN_SELLERS_CACHE_KEY);
  } catch (error) {
    // Cache failure must not block seller maintenance.
  }
}

function toPublicSeller_(seller) {
  return {
    id: String(seller.id || ""),
    name: String(seller.name || ""),
    role: String(seller.role || "Seller"),
    todayOrders: Math.max(0, Number(seller.todayOrders || 0)),
    active: isActive_(seller),
  };
}

function toPublicCustomer_(customer) {
  return {
    ...customer,
    category: String(customer && customer.category || ""),
  };
}

function getInitialData_(spreadsheet, sellerRows) {
  const database = spreadsheet || getSpreadsheet_();
  const sellers = (sellerRows || readObjectsFromSpreadsheet_(database, "Sellers"))
    .filter((row) => isActive_(row))
    .map(toPublicSeller_);
  const customers = readObjectsFromSpreadsheet_(database, "Customers")
    .filter((row) => isActive_(row))
    .map(toPublicCustomer_);
  const products = readObjectsFromSpreadsheet_(database, "Products")
    .filter((row) => isActive_(row) && !isRetiredProductId_(row.id));
  const orderItems = readObjectsFromSpreadsheet_(database, "OrderItems");
  const itemsByOrderId = orderItems.reduce((records, item) => {
    const orderId = String(item.orderId || "");
    if (!records[orderId]) records[orderId] = [];
    records[orderId].push(item);
    return records;
  }, {});

  const orders = readObjectsFromSpreadsheet_(database, "Orders")
    .map((order) => toPublicOrder_(order, itemsByOrderId[String(order.orderId || "")] || []))
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

  const mergedBillData = readMergedBillsForInitialData_(database);
  return {
    ok: true,
    sellers,
    customers,
    products,
    orders,
    orderPaymentsMigrationRequired: !orderPaymentSheetsHaveExpectedHeaders_(database),
    ...mergedBillData,
  };
}

function toPublicOrder_(order, items) {
  const result = { ...order, items: items || [] };
  if (!orderHasPaymentAggregates_(order)) {
    delete result.cashReceived;
    delete result.changeAmount;
    delete result.outstandingAmount;
    return result;
  }
  result.cashReceived = Number(order.cashReceived || 0);
  result.changeAmount = Number(order.changeAmount || 0);
  result.outstandingAmount = Number(order.outstandingAmount || 0);
  return result;
}

function readMergedBillsForInitialData_(spreadsheet) {
  const billSheet = spreadsheet.getSheetByName("MergedBills");
  const lineSheet = spreadsheet.getSheetByName("MergedBillLines");
  if (!billSheet && !lineSheet) {
    return { mergedBills: [], mergedBillsMigrationRequired: true };
  }
  if (!billSheet || !lineSheet || !mergedBillSheetsHaveReadableHeaders_(billSheet, lineSheet)) {
    return { mergedBills: [], mergedBillsMigrationRequired: true };
  }

  const linesByBillId = readObjectsFromSheet_(lineSheet).reduce((records, line) => {
    const mergedBillId = String(line.mergedBillId || "");
    if (!mergedBillId) return records;
    if (!records[mergedBillId]) records[mergedBillId] = [];
    records[mergedBillId].push(toPublicMergedBillLine_(line));
    return records;
  }, {});
  const mergedBills = readObjectsFromSheet_(billSheet)
    .map((bill) => toPublicMergedBill_(bill, linesByBillId[String(bill.mergedBillId || "")] || []))
    .sort((left, right) => String(right.createdAt || "").localeCompare(String(left.createdAt || "")));
  return { mergedBills, mergedBillsMigrationRequired: false };
}

function toPublicMergedBillLine_(line) {
  const sourceTotal = Number(line.sourceTotal || 0);
  const hasOutstanding = line.sourceOutstanding !== "" && line.sourceOutstanding !== null && line.sourceOutstanding !== undefined;
  return {
    sourceOrderId: String(line.sourceOrderId || ""),
    sourceOrderDate: String(line.sourceOrderDate || ""),
    sourceTotal,
    sourceOutstanding: hasOutstanding ? Number(line.sourceOutstanding || 0) : sourceTotal,
    sourceUpdatedAt: String(line.sourceUpdatedAt || ""),
    sortOrder: Number(line.sortOrder || 0),
  };
}

function toPublicMergedBill_(bill, lines) {
  return {
    mergedBillId: String(bill.mergedBillId || ""),
    clientRequestId: String(bill.clientRequestId || ""),
    customerId: String(bill.customerId || ""),
    customerName: String(bill.customerName || "-"),
    total: Number(bill.total || 0),
    paymentStatus: String(bill.paymentStatus || "unpaid"),
    status: String(bill.status || "active"),
    createdById: String(bill.createdById || ""),
    createdBy: String(bill.createdBy || ""),
    createdAt: String(bill.createdAt || ""),
    updatedAt: String(bill.updatedAt || ""),
    lines: (lines || []).slice().sort((left, right) => Number(left.sortOrder) - Number(right.sortOrder)),
  };
}

function createOrder_(order, actorInput) {
  return withScriptLock_(() => {
    const spreadsheet = getSpreadsheet_();
    const ordersSheet = getSheetFromSpreadsheet_(spreadsheet, "Orders");
    const orderItemsSheet = getSheetFromSpreadsheet_(spreadsheet, "OrderItems");
    const validated = validateOrder_(order, false);
    const actor = assertPaymentActor_(actorInput);
    ensureSheetHeaders_("Orders", ordersSheet);
    ensureSheetHeaders_("OrderItems", orderItemsSheet);
    const existingOrder = findOrderByClientRequestId_(ordersSheet, validated.clientRequestId);
    if (existingOrder) {
      const requestedItems = normalizeOrderItemsFromCatalog_(validated.items);
      const requestedTotal = sumOrderAmounts_(requestedItems.map((item) => item.amount));
      const requestedCash = validated.cashReceivedProvided
        ? validated.cashReceived
        : (validated.paymentStatus === "paid" ? requestedTotal : 0);
      const existingItems = readOrderItemsByOrderId_(existingOrder.orderId);
      const paymentsByRequest = readObjects_("OrderPayments").filter((payment) =>
        String(payment.clientRequestId || "") === validated.clientRequestId
      );
      const existingCreatePayment = paymentsByRequest.find((payment) =>
        String(payment.sourceType || "") === "order_create" &&
        String(payment.orderId || "") === String(existingOrder.orderId || "")
      );
      const expectedPayment = calculatePaymentAmounts_(requestedTotal, 0, 0, requestedCash);
      const existingPaymentState = getOrderPaymentState_(existingOrder);
      if (
        Number(existingOrder.total || 0) !== requestedTotal ||
        String(existingOrder.customerId || "") !== String(validated.customerId || "") ||
        paymentsByRequest.some((payment) => payment !== existingCreatePayment) ||
        existingPaymentState.cashReceived !== expectedPayment.cashReceived ||
        existingPaymentState.changeAmount !== expectedPayment.changeAmount ||
        existingPaymentState.outstandingAmount !== expectedPayment.outstandingAmount ||
        (existingItems.length > 0 && !orderItemsMatch_(existingItems, requestedItems)) ||
        (existingCreatePayment && Number(existingCreatePayment.receivedAmount || 0) !== requestedCash)
      ) {
        throw apiError_("CREATE_REQUEST_CONFLICT", "Order request ID is already used with different order data.");
      }
      if (existingItems.length === 0 && requestedItems.length > 0) {
        appendOrderItems_(existingOrder.orderId, requestedItems, orderItemsSheet);
      }
      let repairedPayment = existingCreatePayment ? toPublicOrderPayment_(existingCreatePayment) : null;
      if (requestedCash > 0 && !existingCreatePayment) {
        repairedPayment = appendOrderPaymentLocked_({
          clientRequestId: validated.clientRequestId,
          orderId: existingOrder.orderId,
          receivedAmount: requestedCash,
          appliedAmount: expectedPayment.appliedAmount,
          changeAmount: expectedPayment.paymentChangeAmount,
          actor,
          sourceType: "order_create",
          sourceId: existingOrder.orderId,
          createdAt: existingOrder.updatedAt || existingOrder.createdAt,
        });
      }
      return {
        ok: true,
        entityType: "order",
        orderId: existingOrder.orderId,
        updatedAt: existingOrder.updatedAt,
        order: toPublicOrder_(existingOrder, existingItems.length > 0 ? existingItems : requestedItems),
        payment: repairedPayment,
        deduplicated: true,
      };
    }
    const orderId = generateOrderIdFromSheet_(validated.createdAt || new Date().toISOString(), ordersSheet);
    return appendNewOrderLocked_({ ...validated, orderId }, ordersSheet, orderItemsSheet, actor);
  });
}

function orderItemsMatch_(leftItems, rightItems) {
  if (!Array.isArray(leftItems) || !Array.isArray(rightItems) || leftItems.length !== rightItems.length) return false;
  return leftItems.every((left, index) => {
    const right = rightItems[index] || {};
    return String(left.productId || "") === String(right.productId || "") &&
      String(left.name || "") === String(right.name || "") &&
      Number(left.amount || 0) === Number(right.amount || 0) &&
      Number(left.weight || 0) === Number(right.weight || 0) &&
      Number(left.price || 0) === Number(right.price || 0);
  });
}

function updateOrder_(order, actor) {
  return withScriptLock_(() => {
    const validated = validateOrder_(order, true);
    const mergedLink = getActiveMergedBillLinkForOrder_(validated.orderId);
    assertMergedSourceUpdateAllowed_(
      mergedLink,
      actor,
      validated.paymentStatus,
      validated.orderStatus,
      validated.deliveryStatus,
      validated.customerId
    );
    const result = saveOrderWithItemsLocked_(validated, validated.expectedUpdatedAt, { mergedLink, actor });
    if (!mergedLink) return result;
    const mergedBill = syncMergedBillAfterSourceOrderUpdate_(
      mergedLink,
      result.total,
      result.updatedAt,
      result.outstandingAmount === undefined ? result.total : result.outstandingAmount
    );
    return { ...result, mergedBill };
  });
}

function saveOrderWithItemsLocked_(order, expectedUpdatedAt, options) {
  const normalizedItems = normalizeOrderItemsFromCatalog_(order.items);
  const calculatedTotal = sumOrderAmounts_(normalizedItems.map((item) => item.amount));
  const existingOrder = readObjects_("Orders").find((row) => String(row.orderId) === String(order.orderId)) || {};
  assertVersion_(existingOrder, expectedUpdatedAt);
  const currentPayment = getOrderPaymentState_(existingOrder);
  const enforcePayments = Boolean(options);
  if (enforcePayments && currentPayment.appliedAmount > 0 && currentPayment.outstandingAmount === 0 && calculatedTotal !== Number(existingOrder.total || 0)) {
    throw apiError_("ORDER_HAS_PAYMENTS", "A fully paid order total cannot be changed.");
  }
  if (enforcePayments && calculatedTotal < currentPayment.appliedAmount) {
    throw apiError_("ORDER_TOTAL_BELOW_APPLIED_PAYMENT", "Order total cannot be lower than the applied payment amount.");
  }
  const outstandingAmount = enforcePayments
    ? calculatedTotal - currentPayment.appliedAmount
    : currentPayment.outstandingAmount;
  const paymentStatus = enforcePayments
    ? (outstandingAmount === 0 ? "paid" : "unpaid")
    : order.paymentStatus;
  if (enforcePayments && order.paymentStatus !== paymentStatus) {
    throw apiError_("PAYMENT_STATUS_DERIVED", "Payment status is calculated from the outstanding amount.");
  }
  if (enforcePayments) assertMergedSourceUpdateAllowed_(
    options && options.mergedLink,
    options && options.actor,
    paymentStatus,
    order.orderStatus,
    order.deliveryStatus,
    order.customerId
  );
  const now = new Date().toISOString();
  const orderRow = {
    orderId: order.orderId,
    clientRequestId: existingOrder.clientRequestId || order.clientRequestId || "",
    time: order.time ?? existingOrder.time ?? "",
    sellerId: existingOrder.sellerId || order.sellerId || "",
    seller: existingOrder.seller || order.seller || "",
    customerId: order.customerId || existingOrder.customerId || "GENERAL_CUSTOMER",
    customerName: resolveCustomerName_(
      order.customerId || existingOrder.customerId || "GENERAL_CUSTOMER",
      order.customerName,
      existingOrder.customerName
    ),
    phone: order.phone ?? existingOrder.phone ?? "",
    total: calculatedTotal,
    paymentStatus,
    deliveryStatus: order.deliveryStatus ?? existingOrder.deliveryStatus ?? "",
    orderStatus: order.orderStatus ?? existingOrder.orderStatus ?? "",
    deliveryAddress: order.deliveryAddress ?? existingOrder.deliveryAddress ?? "",
    note: order.note ?? existingOrder.note ?? "",
    createdAt: existingOrder.createdAt || order.createdAt || now,
    updatedAt: now,
    cashReceived: currentPayment.cashReceived,
    changeAmount: currentPayment.changeAmount,
    outstandingAmount,
  };
  upsertRow_("Orders", "orderId", orderRow);
  replaceOrderItems_(order.orderId, normalizedItems);
  return {
    ok: true,
    entityType: "order",
    orderId: order.orderId,
    total: calculatedTotal,
    updatedAt: now,
    cashReceived: currentPayment.cashReceived,
    changeAmount: currentPayment.changeAmount,
    outstandingAmount,
    order: toPublicOrder_(orderRow, normalizedItems),
  };
}

function appendNewOrderLocked_(order, ordersSheet, orderItemsSheet, actor) {
  const normalizedItems = normalizeOrderItemsFromCatalog_(order.items);
  const calculatedTotal = sumOrderAmounts_(normalizedItems.map((item) => item.amount));
  const now = new Date().toISOString();
  const receivedAmount = order.cashReceivedProvided
    ? order.cashReceived
    : (order.paymentStatus === "paid" ? calculatedTotal : 0);
  const payment = calculatePaymentAmounts_(calculatedTotal, 0, 0, receivedAmount);
  const effectiveActor = actor || { id: order.sellerId, name: order.seller || "" };
  const orderRow = {
    orderId: order.orderId,
    clientRequestId: order.clientRequestId,
    time: order.time ?? "",
    sellerId: effectiveActor.id,
    seller: effectiveActor.name,
    customerId: order.customerId,
    customerName: resolveCustomerName_(order.customerId, order.customerName, ""),
    phone: order.phone ?? "",
    total: calculatedTotal,
    paymentStatus: payment.outstandingAmount === 0 ? "paid" : "unpaid",
    deliveryStatus: order.deliveryStatus ?? "",
    orderStatus: order.orderStatus ?? "",
    deliveryAddress: order.deliveryAddress ?? "",
    note: order.note ?? "",
    createdAt: order.createdAt || now,
    updatedAt: now,
    cashReceived: payment.cashReceived,
    changeAmount: payment.changeAmount,
    outstandingAmount: payment.outstandingAmount,
  };

  const targetOrdersSheet = ordersSheet || getSheet_("Orders");
  appendObject_(targetOrdersSheet, SHEETS.Orders, orderRow, "Orders");
  appendOrderItems_(order.orderId, normalizedItems, orderItemsSheet);
  const paymentRecord = receivedAmount > 0 && actor
    ? appendOrderPaymentLocked_({
      clientRequestId: order.clientRequestId,
      orderId: order.orderId,
      receivedAmount,
      appliedAmount: payment.appliedAmount,
      changeAmount: payment.paymentChangeAmount,
      actor,
      sourceType: "order_create",
      sourceId: order.orderId,
      createdAt: now,
    })
    : null;
  return {
    ok: true,
    entityType: "order",
    orderId: order.orderId,
    updatedAt: now,
    order: toPublicOrder_(orderRow, normalizedItems),
    payment: paymentRecord,
  };
}

function roundOrderLineAmount_(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw apiError_("INVALID_NUMBER", "Invalid order item amount.");
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(amount)) * 8;
  return Math.floor(amount + 0.5 + tolerance);
}

function sumOrderAmounts_(values) {
  return (values || []).reduce((total, value) => {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount < 0) throw apiError_("INVALID_NUMBER", "Invalid order amount.");
    return total + amount;
  }, 0);
}

function recordOrderPayment_(payload) {
  return withScriptLock_(() => {
    assertOrderPaymentsSchemaAvailable_();
    const actor = assertPaymentActor_(payload && payload.actor);
    const orderId = validateId_(payload && payload.orderId, "orderId");
    const clientRequestId = validateClientRequestId_(payload && payload.clientRequestId);
    const receivedAmount = validateWholeMoney_(payload && payload.receivedAmount, "receivedAmount", false);
    const existingPayment = readObjects_("OrderPayments").find((payment) =>
      String(payment.clientRequestId || "") === clientRequestId
    );
    if (existingPayment) {
      if (
        String(existingPayment.orderId || "") !== orderId ||
        Number(existingPayment.receivedAmount || 0) !== receivedAmount ||
        String(existingPayment.sourceType || "") !== "order_payment"
      ) {
        throw apiError_("PAYMENT_REQUEST_CONFLICT", "Payment request ID is already used by another order.");
      }
      const existingOrder = readObjects_("Orders").find((order) => String(order.orderId || "") === orderId);
      if (!existingOrder) throw apiError_("ORDER_NOT_FOUND", "Order not found.");
      const reconciled = reconcilePendingOrderPaymentLocked_(
        existingPayment,
        existingOrder,
        payload && payload.expectedUpdatedAt
      );
      return {
        ok: true,
        entityType: "orderPayment",
        id: String(existingPayment.paymentId || ""),
        order: toPublicOrder_(reconciled.order, readOrderItemsByOrderId_(orderId)),
        payment: reconciled.payment,
        deduplicated: true,
      };
    }

    const order = readObjects_("Orders").find((row) => String(row.orderId || "") === orderId);
    if (!order) throw apiError_("ORDER_NOT_FOUND", "Order not found.");
    assertPaymentVersion_(order, payload && payload.expectedUpdatedAt);
    if (getActiveMergedBillLinkForOrder_(orderId)) {
      throw apiError_("PAYMENT_CONTROLLED_BY_MERGED_BILL", "Payment for this order is controlled by an active merged bill.");
    }
    const pendingForOrder = readObjects_("OrderPayments").find((payment) =>
      String(payment.orderId || "") === orderId && String(payment.status || "active") === "pending"
    );
    if (pendingForOrder) {
      throw apiError_("ORDER_CONFLICT", "A previous payment for this order must be retried first.");
    }

    const current = getOrderPaymentState_(order);
    if (current.outstandingAmount <= 0) {
      throw apiError_("ORDER_HAS_PAYMENTS", "This order is already fully paid.");
    }
    const payment = calculatePaymentAmounts_(
      Number(order.total || 0),
      current.cashReceived,
      current.changeAmount,
      receivedAmount
    );
    const now = new Date().toISOString();
    const paymentStatus = payment.outstandingAmount === 0 ? "paid" : "unpaid";
    const orderStatus = getOrderStatusFromFields_(paymentStatus, order.deliveryStatus);
    const paymentRecord = appendOrderPaymentLocked_({
      clientRequestId,
      orderId,
      receivedAmount,
      appliedAmount: payment.appliedAmount,
      changeAmount: payment.paymentChangeAmount,
      actor,
      sourceType: "order_payment",
      sourceId: orderId,
      createdAt: now,
      status: "pending",
    });
    const reconciled = reconcilePendingOrderPaymentLocked_(
      paymentRecord,
      order,
      payload && payload.expectedUpdatedAt
    );
    return {
      ok: true,
      entityType: "orderPayment",
      id: paymentRecord.paymentId,
      order: toPublicOrder_(reconciled.order, readOrderItemsByOrderId_(orderId)),
      payment: reconciled.payment,
    };
  });
}

function reconcilePendingOrderPaymentLocked_(paymentInput, order, expectedUpdatedAt) {
  const payment = { ...paymentInput };
  const status = String(payment.status || "active");
  if (status === "active") {
    return { order, payment: toPublicOrderPayment_(payment) };
  }
  if (status !== "pending") {
    throw apiError_("PAYMENT_REQUEST_CONFLICT", "Payment request is no longer active.");
  }

  let updatedOrder = order;
  const paymentTimestamp = String(payment.createdAt || "");
  if (String(order.updatedAt || "") !== paymentTimestamp) {
    assertPaymentVersion_(order, expectedUpdatedAt);
    if (String(payment.sourceType || "") !== "merged_bill" && getActiveMergedBillLinkForOrder_(order.orderId)) {
      throw apiError_("PAYMENT_CONTROLLED_BY_MERGED_BILL", "Payment for this order is controlled by an active merged bill.");
    }
    const current = getOrderPaymentState_(order);
    if (current.outstandingAmount <= 0) {
      throw apiError_("PAYMENT_DATA_CONFLICT", "Pending payment does not match the current order balance.");
    }
    const next = calculatePaymentAmounts_(
      Number(order.total || 0),
      current.cashReceived,
      current.changeAmount,
      Number(payment.receivedAmount || 0)
    );
    if (
      next.appliedAmount !== Number(payment.appliedAmount || 0) ||
      next.paymentChangeAmount !== Number(payment.changeAmount || 0)
    ) {
      throw apiError_("PAYMENT_DATA_CONFLICT", "Pending payment does not match the current order balance.");
    }
    const paymentStatus = next.outstandingAmount === 0 ? "paid" : "unpaid";
    updatedOrder = {
      ...order,
      orderId: String(order.orderId || payment.orderId || ""),
      paymentStatus,
      orderStatus: getOrderStatusFromFields_(paymentStatus, order.deliveryStatus),
      cashReceived: next.cashReceived,
      changeAmount: next.changeAmount,
      outstandingAmount: next.outstandingAmount,
      updatedAt: paymentTimestamp,
    };
    upsertRow_("Orders", "orderId", updatedOrder);
  } else {
    getOrderPaymentState_(updatedOrder);
  }

  const activePayment = setOrderPaymentStatusLocked_(payment, "active", "");
  return { order: updatedOrder, payment: activePayment };
}

function calculatePaymentAmounts_(totalValue, cashValue, changeValue, receivedValue) {
  const total = validateWholeMoney_(totalValue, "total", true);
  const cashReceived = validateWholeMoney_(cashValue, "cashReceived", true);
  const changeAmount = validateWholeMoney_(changeValue, "changeAmount", true);
  const receivedAmount = validateWholeMoney_(receivedValue, "receivedAmount", true);
  const alreadyApplied = cashReceived - changeAmount;
  if (alreadyApplied < 0 || alreadyApplied > total) {
    throw apiError_("PAYMENT_DATA_CONFLICT", "Stored payment totals are inconsistent with the order total.");
  }
  const outstandingBefore = total - alreadyApplied;
  const appliedAmount = Math.min(receivedAmount, outstandingBefore);
  const paymentChangeAmount = receivedAmount - appliedAmount;
  return {
    cashReceived: cashReceived + receivedAmount,
    changeAmount: changeAmount + paymentChangeAmount,
    outstandingAmount: outstandingBefore - appliedAmount,
    appliedAmount,
    paymentChangeAmount,
  };
}

function getOrderPaymentState_(order) {
  const total = validateWholeMoney_(order && order.total, "total", true);
  if (!orderHasPaymentAggregates_(order)) {
    const legacyPaid = String(order && order.paymentStatus || "") === "paid";
    return {
      cashReceived: legacyPaid ? total : 0,
      changeAmount: 0,
      outstandingAmount: legacyPaid ? 0 : total,
      appliedAmount: legacyPaid ? total : 0,
      legacy: true,
    };
  }
  const cashReceived = validateWholeMoney_(order.cashReceived, "cashReceived", true);
  const changeAmount = validateWholeMoney_(order.changeAmount, "changeAmount", true);
  const outstandingAmount = validateWholeMoney_(order.outstandingAmount, "outstandingAmount", true);
  const appliedAmount = cashReceived - changeAmount;
  if (appliedAmount < 0 || appliedAmount + outstandingAmount !== total) {
    throw apiError_("PAYMENT_DATA_CONFLICT", "Stored payment totals are inconsistent with the order total.");
  }
  return { cashReceived, changeAmount, outstandingAmount, appliedAmount, legacy: false };
}

function orderHasPaymentAggregates_(order) {
  return ["cashReceived", "changeAmount", "outstandingAmount"].every((field) =>
    order && order[field] !== "" && order[field] !== null && order[field] !== undefined
  );
}

function appendOrderPaymentLocked_(input) {
  const sheet = getSheet_("OrderPayments");
  ensureSheetHeaders_("OrderPayments", sheet);
  const record = {
    paymentId: `PMT-${Utilities.getUuid()}`,
    clientRequestId: input.clientRequestId,
    orderId: input.orderId,
    receivedAmount: input.receivedAmount,
    appliedAmount: input.appliedAmount,
    changeAmount: input.changeAmount,
    actorId: input.actor.id,
    actorName: sanitizeText_(input.actor.name, 120),
    sourceType: input.sourceType,
    sourceId: input.sourceId,
    status: input.status || "active",
    createdAt: input.createdAt || new Date().toISOString(),
    voidedAt: "",
  };
  appendObject_(sheet, SHEETS.OrderPayments, record, "OrderPayments");
  return toPublicOrderPayment_(record);
}

function setOrderPaymentStatusLocked_(payment, status, voidedAt) {
  const updated = {
    ...payment,
    paymentId: String(payment.paymentId || ""),
    status,
    voidedAt: voidedAt || "",
  };
  upsertRow_("OrderPayments", "paymentId", {
    paymentId: updated.paymentId,
    status: updated.status,
    voidedAt: updated.voidedAt,
  });
  return toPublicOrderPayment_(updated);
}

function toPublicOrderPayment_(payment) {
  return {
    paymentId: String(payment.paymentId || ""),
    orderId: String(payment.orderId || ""),
    receivedAmount: Number(payment.receivedAmount || 0),
    appliedAmount: Number(payment.appliedAmount || 0),
    changeAmount: Number(payment.changeAmount || 0),
    actorId: String(payment.actorId || ""),
    actorName: String(payment.actorName || ""),
    sourceType: String(payment.sourceType || ""),
    sourceId: String(payment.sourceId || ""),
    status: String(payment.status || "active"),
    createdAt: String(payment.createdAt || ""),
    voidedAt: String(payment.voidedAt || ""),
  };
}

function readOrderItemsByOrderId_(orderId) {
  return readObjects_("OrderItems").filter((item) => String(item.orderId || "") === String(orderId || ""));
}

function assertPaymentActor_(actor) {
  const sellers = readObjects_("Sellers");
  const actorId = assertActiveActorFromRows_(sellers, actor);
  const seller = sellers.find((row) => String(row.id || "") === actorId);
  return { id: actorId, name: String(seller.name || ""), role: String(seller.role || "Seller") };
}

function replaceOrderItems_(orderId, items) {
  const sheet = getSheet_("OrderItems");
  ensureSheetHeaders_("OrderItems", sheet);
  const headers = SHEETS.OrderItems;
  deleteRows_("OrderItems", "orderId", orderId, sheet);

  const rows = items.map((item) => headers.map((header) => {
    if (header === "orderId") return orderId;
    return item[header] ?? "";
  }));

  if (rows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
    invalidateSheetCache_("OrderItems");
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
    invalidateSheetCache_("OrderItems");
  }
}

function updateOrderStatus_(payload) {
  return withScriptLock_(() => {
    const orderId = validateId_(payload.orderId, "orderId");
    const existing = readObjects_("Orders").find((row) => String(row.orderId) === orderId);
    if (!existing) throw apiError_("ORDER_NOT_FOUND", "Order not found.");
    const mergedLink = getActiveMergedBillLinkForOrder_(orderId);
    assertVersion_(existing, payload.expectedUpdatedAt);
    const actor = assertPaymentActor_(payload && payload.actor);
    const payment = getOrderPaymentState_(existing);
    let nextPayment = payment;
    let paymentStatus = payment.outstandingAmount === 0 ? "paid" : "unpaid";
    const requestedPaymentStatus = validateEnum_(payload.paymentStatus, ["paid", "unpaid"], "paymentStatus");
    if (requestedPaymentStatus !== paymentStatus) {
      if (requestedPaymentStatus !== "paid" || paymentStatus !== "unpaid") {
        throw apiError_("PAYMENT_STATUS_DERIVED", "Paid orders cannot be marked unpaid without reversing their payment source.");
      }
      if (mergedLink) {
        throw apiError_("MERGED_BILL_PAYMENT_CONTROLLED", "Payment for this order is controlled by an active merged bill.");
      }
      nextPayment = calculatePaymentAmounts_(
        Number(existing.total || 0),
        payment.cashReceived,
        payment.changeAmount,
        payment.outstandingAmount
      );
      paymentStatus = "paid";
    }
    const updates = {
      paymentStatus,
      deliveryStatus: validateEnum_(payload.deliveryStatus, ["pickup", "pending", "delivered"], "deliveryStatus"),
      orderStatus: validateEnum_(payload.orderStatus, ["active", "completed", "cancelled"], "orderStatus"),
      updatedAt: new Date().toISOString(),
      cashReceived: nextPayment.cashReceived,
      changeAmount: nextPayment.changeAmount,
      outstandingAmount: nextPayment.outstandingAmount,
    };
    assertMergedSourceUpdateAllowed_(
      mergedLink,
      payload && payload.actor,
      updates.paymentStatus,
      updates.orderStatus,
      updates.deliveryStatus,
      existing.customerId
    );
    upsertRow_("Orders", "orderId", { orderId, ...updates });
    if (requestedPaymentStatus === "paid" && payment.outstandingAmount > 0) {
      appendOrderPaymentLocked_({
        clientRequestId: `LEGACY_${orderId}_${String(payload.expectedUpdatedAt || "").replace(/[^0-9]/g, "")}`.slice(0, 100),
        orderId,
        receivedAmount: payment.outstandingAmount,
        appliedAmount: payment.outstandingAmount,
        changeAmount: 0,
        actor,
        sourceType: "legacy_status",
        sourceId: orderId,
        createdAt: updates.updatedAt,
      });
    }
    if (!mergedLink) return { ok: true, entityType: "order", orderId, updatedAt: updates.updatedAt };
    const mergedBill = syncMergedBillAfterSourceOrderUpdate_(
      mergedLink,
      Number(existing.total || 0),
      updates.updatedAt,
      updates.outstandingAmount
    );
    return { ok: true, entityType: "order", orderId, updatedAt: updates.updatedAt, mergedBill };
  });
}

function findOrderByClientRequestId_(sheet, clientRequestId) {
  if (!clientRequestId) return null;
  const headers = SHEETS.Orders;
  const values = readSheetValues_("Orders", sheet);
  const requestIdIndex = headers.indexOf("clientRequestId");
  if (requestIdIndex < 0) return null;
  const row = values.find((value, index) =>
    index > 0 && String(value[requestIdIndex] || "") === String(clientRequestId)
  );
  if (!row) return null;
  return headers.reduce((record, header, index) => {
    record[header] = row[index];
    return record;
  }, {});
}

function normalizeOrderItemsFromCatalog_(items) {
  const sheetProductsById = readObjects_("Products").reduce((records, product) => {
    records[String(product.id)] = product;
    return records;
  }, {});
  const catalogProductsById = PRODUCT_CATALOG.reduce((records, row) => {
    const product = SHEETS.Products.reduce((record, header, index) => {
      record[header] = row[index];
      return record;
    }, {});
    records[String(product.id)] = product;
    return records;
  }, {});

  return items.map((item) => {
    const productId = String(item.productId || "");
    const sheetProduct = sheetProductsById[productId];
    const product = sheetProduct
      ? (isActive_(sheetProduct) ? sheetProduct : null)
      : catalogProductsById[productId];
    const isCustomItem = !sheetProduct && !product && /^CUSTOM_[A-Za-z0-9_-]+$/.test(productId);
    if (!product && !isCustomItem) {
      throw apiError_("PRODUCT_NOT_FOUND", `Product ${productId || "unknown"} not found or inactive.`);
    }
    const price = validateBoundedNumber_(item.price, "price", 0.01, 1000000);
    const weight = validateBoundedNumber_(item.weight, "weight", 0.001, 100000);
    const amount = roundOrderLineAmount_(weight * price);
    if (amount <= 0) throw apiError_("INVALID_ITEMS", "Rounded order item amount must be at least 1.");
    return {
      productId: item.productId,
      name: isCustomItem
        ? sanitizeRequiredText_(item.name, "item.name", 160)
        : sanitizeText_(product.name, 160),
      amount,
      weight,
      price,
    };
  });
}

function resolveCustomerName_(customerId, fallbackName, existingName) {
  if (!customerId || customerId === "GENERAL_CUSTOMER") {
    return sanitizeText_(fallbackName || existingName || "ลูกค้าทั่วไป", 160);
  }
  const customer = readObjects_("Customers")
    .filter((row) => isActive_(row))
    .find((row) => String(row.id) === String(customerId));
  if (!customer) throw apiError_("CUSTOMER_NOT_FOUND", "Customer not found or inactive.");
  return sanitizeText_(customer.name, 160);
}

function deleteOrder_(payload) {
  return withScriptLock_(() => {
    const sellers = readObjects_("Sellers");
    assertActiveActorFromRows_(sellers, payload && payload.actor);
    const id = validateId_(payload && payload.orderId, "orderId");
    const existing = readObjects_("Orders").find((row) => String(row.orderId) === id);
    if (!existing) throw apiError_("ORDER_NOT_FOUND", "Order not found.");
    if (getOrderPaymentState_(existing).appliedAmount > 0) {
      throw apiError_("ORDER_HAS_PAYMENTS", "An order with applied payments cannot be deleted.");
    }
    assertOrderIsNotLockedByMergedBill_(id);
    assertVersion_(existing, payload && payload.expectedUpdatedAt);
    const itemsDeleted = deleteRows_("OrderItems", "orderId", id);
    const result = deleteRow_("Orders", "orderId", id);
    return { ...result, entityType: "order", orderId: id, itemsDeleted };
  });
}

function mergeCustomerBills_(payload) {
  return withScriptLock_(() => {
    const actor = assertMergedBillActor_(payload && payload.actor);
    assertMergedBillsSchemaAvailable_();
    const clientRequestId = validateClientRequestId_(payload && payload.clientRequestId);
    const customerId = validateId_(payload && payload.customerId, "customerId");
    if (customerId === "GENERAL_CUSTOMER") {
      throw apiError_("MERGE_GENERAL_CUSTOMER_FORBIDDEN", "General customer bills cannot be merged.");
    }
    const sourceOrders = Array.isArray(payload && payload.sourceOrders) ? payload.sourceOrders : [];
    if (sourceOrders.length < 2 || sourceOrders.length > 50) {
      throw apiError_("INVALID_MERGE_SOURCES", "Select 2-50 unpaid bills to merge.");
    }
    const sourceIds = sourceOrders.map((source) => validateId_(source && source.orderId, "sourceOrderId"));
    if (new Set(sourceIds).size !== sourceIds.length) {
      throw apiError_("INVALID_MERGE_SOURCES", "A bill may only appear once in a merge.");
    }

    const existingByRequest = readObjects_("MergedBills").find((bill) =>
      String(bill.clientRequestId || "") === clientRequestId
    );
    if (existingByRequest) {
      return {
        ok: true,
        entityType: "mergedBill",
        mergedBill: readMergedBillById_(existingByRequest.mergedBillId),
        deduplicated: true,
      };
    }

    const customersById = readObjects_("Customers").reduce((records, customer) => {
      records[String(customer.id || "")] = customer;
      return records;
    }, {});
    const customer = customersById[customerId];
    if (!customer || !isActive_(customer)) throw apiError_("CUSTOMER_NOT_FOUND", "Customer not found or inactive.");
    const ordersById = readObjects_("Orders").reduce((records, order) => {
      records[String(order.orderId || "")] = order;
      return records;
    }, {});
    const activeSourceIds = getActiveMergedSourceOrderIds_();
    const selectedOrders = sourceIds.map((orderId, index) => {
      const order = ordersById[orderId];
      if (!order) throw apiError_("ORDER_NOT_FOUND", "A selected bill was not found.");
      if (String(order.customerId || "") !== customerId) {
        throw apiError_("MERGE_CUSTOMER_MISMATCH", "All selected bills must belong to the same customer.");
      }
      const payment = getOrderPaymentState_(order);
      if (payment.outstandingAmount <= 0 || String(order.paymentStatus || "") !== "unpaid") {
        throw apiError_("MERGE_ORDER_NOT_UNPAID", "Only unpaid bills can be merged.");
      }
      if (activeSourceIds[orderId]) throw apiError_("ORDER_LOCKED_BY_MERGE", "A selected bill is already in an active merged bill.");
      const expectedUpdatedAt = String(sourceOrders[index] && sourceOrders[index].expectedUpdatedAt || "");
      assertVersion_(order, expectedUpdatedAt);
      return { order, payment };
    });

    const now = new Date().toISOString();
    const billSheet = getSheet_("MergedBills");
    const lineSheet = getSheet_("MergedBillLines");
    const mergedBillId = generateMergedBillIdFromSheet_(now, billSheet);
    const total = sumOrderAmounts_(selectedOrders.map((selection) => selection.payment.outstandingAmount));
    const mergedBill = {
      mergedBillId,
      clientRequestId,
      customerId,
      customerName: sanitizeText_(customer.name, 160),
      total,
      paymentStatus: "unpaid",
      status: "active",
      createdById: actor.id,
      createdBy: actor.name,
      createdAt: now,
      updatedAt: now,
    };
    appendObject_(billSheet, SHEETS.MergedBills, mergedBill, "MergedBills");
    const lineRows = selectedOrders.map((selection, index) => objectToSheetRow_("MergedBillLines", {
      mergedBillId,
      sourceOrderId: selection.order.orderId,
      sourceOrderDate: String(selection.order.createdAt || selection.order.updatedAt || ""),
      sourceTotal: Number(selection.order.total || 0),
      sourceUpdatedAt: String(selection.order.updatedAt || ""),
      sortOrder: index + 1,
      sourceOutstanding: selection.payment.outstandingAmount,
    }));
    lineSheet.getRange(lineSheet.getLastRow() + 1, 1, lineRows.length, SHEETS.MergedBillLines.length).setValues(lineRows);
    invalidateSheetCache_("MergedBillLines");
    return { ok: true, entityType: "mergedBill", mergedBill: toPublicMergedBill_(mergedBill, lineRows.map((row) => rowToObject_(SHEETS.MergedBillLines, row))) };
  });
}

function updateMergedBillStatus_(payload) {
  return withScriptLock_(() => {
    const actor = assertMergedBillActor_(payload && payload.actor);
    assertMergedBillsSchemaAvailable_();
    const mergedBillId = validateId_(payload && payload.mergedBillId, "mergedBillId");
    const mergedBill = readObjects_("MergedBills").find((bill) => String(bill.mergedBillId || "") === mergedBillId);
    if (!mergedBill) throw apiError_("MERGED_BILL_NOT_FOUND", "Merged bill not found.");
    assertVersion_(mergedBill, payload && payload.expectedUpdatedAt);
    if (String(mergedBill.status || "") !== "active") throw apiError_("MERGED_BILL_INACTIVE", "Merged bill is no longer active.");
    const paymentStatus = validateEnum_(payload && payload.paymentStatus, ["paid", "unpaid"], "paymentStatus");
    const currentPaymentStatus = String(mergedBill.paymentStatus || "unpaid");
    if (paymentStatus === currentPaymentStatus) {
      throw apiError_("MERGED_BILL_STATUS_UNCHANGED", "Merged bill payment status is already up to date.");
    }
    const lines = readObjects_("MergedBillLines").filter((line) => String(line.mergedBillId || "") === mergedBillId);
    const orders = readObjects_("Orders");
    const orderPayments = readObjects_("OrderPayments");
    const now = new Date().toISOString();
    const sourceSelections = lines.map((line) => {
      const order = orders.find((item) => String(item.orderId || "") === String(line.sourceOrderId || ""));
      if (!order) {
        throw apiError_("MERGE_SOURCE_CHANGED", "A source bill changed. Reload before marking paid.");
      }
      const payment = getOrderPaymentState_(order);
      const hasSourceOutstanding = line.sourceOutstanding !== "" && line.sourceOutstanding !== null && line.sourceOutstanding !== undefined;
      const sourceOutstanding = hasSourceOutstanding
        ? Number(line.sourceOutstanding || 0)
        : Number(line.sourceTotal || 0);
      const linkedPayments = orderPayments.filter((entry) =>
        String(entry.orderId || "") === String(order.orderId || "") &&
        String(entry.sourceType || "") === "merged_bill" &&
        String(entry.sourceId || "") === mergedBillId &&
        ["active", "pending", "void_pending"].includes(String(entry.status || "active"))
      );
      if (linkedPayments.length > 1) {
        throw apiError_("PAYMENT_DATA_CONFLICT", "Merged-bill payment ledger is duplicated.");
      }
      const linkedPayment = linkedPayments[0] || null;
      if (paymentStatus === "paid") {
        const alreadyApplied = linkedPayment && String(linkedPayment.status || "active") === "active";
        const pendingApplied = linkedPayment && String(linkedPayment.status || "") === "pending" &&
          String(order.updatedAt || "") === String(linkedPayment.createdAt || "");
        if (alreadyApplied || pendingApplied) {
          if (String(order.paymentStatus || "") !== "paid" || payment.outstandingAmount !== 0) {
            throw apiError_("PAYMENT_DATA_CONFLICT", "Merged-bill payment does not match the source order.");
          }
        } else if (
          String(order.paymentStatus || "") !== "unpaid" ||
          payment.outstandingAmount !== sourceOutstanding ||
          String(order.updatedAt || "") !== String(line.sourceUpdatedAt || "")
        ) {
          throw apiError_("MERGE_SOURCE_CHANGED", "A source bill changed. Reload before marking paid.");
        }
      }
      if (paymentStatus === "unpaid") {
        const legacyReversal = !linkedPayment && payment.legacy && String(order.paymentStatus || "") === "paid";
        const voidWasApplied = linkedPayment && String(linkedPayment.status || "") === "void_pending" &&
          String(order.updatedAt || "") === String(linkedPayment.voidedAt || "");
        if (!legacyReversal && (!linkedPayment || (
          !voidWasApplied &&
          (String(linkedPayment.status || "active") !== "active" || String(order.paymentStatus || "") !== "paid")
        ))) {
          throw apiError_("MERGE_SOURCE_CHANGED", "A source bill changed. Reload before reversing payment.");
        }
      }
      return { line, order, payment, sourceOutstanding, hasSourceOutstanding, linkedPayment };
    });

    const sourceOrders = sourceSelections.map((selection) => {
      const line = selection.line;
      const sourceOrderId = String(line.sourceOrderId || "");
      const order = selection.order;
      let updatedOrder = order;
      if (paymentStatus === "paid" && selection.hasSourceOutstanding) {
        let linkedPayment = selection.linkedPayment;
        if (!linkedPayment) {
          const next = calculatePaymentAmounts_(
            Number(order.total || 0),
            selection.payment.cashReceived,
            selection.payment.changeAmount,
            selection.sourceOutstanding
          );
          linkedPayment = appendOrderPaymentLocked_({
            clientRequestId: `MBP_${mergedBillId}_${sourceOrderId}`.slice(0, 100),
            orderId: sourceOrderId,
            receivedAmount: selection.sourceOutstanding,
            appliedAmount: next.appliedAmount,
            changeAmount: next.paymentChangeAmount,
            actor,
            sourceType: "merged_bill",
            sourceId: mergedBillId,
            createdAt: now,
            status: "pending",
          });
        }
        updatedOrder = reconcilePendingOrderPaymentLocked_(
          linkedPayment,
          order,
          String(line.sourceUpdatedAt || "")
        ).order;
      } else if (paymentStatus === "paid") {
        const nextPayment = calculatePaymentAmounts_(
          Number(order.total || 0),
          selection.payment.cashReceived,
          selection.payment.changeAmount,
          selection.sourceOutstanding
        );
        const nextPaymentStatus = nextPayment.outstandingAmount === 0 ? "paid" : "unpaid";
        updatedOrder = {
          ...order,
          orderId: sourceOrderId,
          paymentStatus: nextPaymentStatus,
          orderStatus: getOrderStatusFromFields_(nextPaymentStatus, order.deliveryStatus),
          cashReceived: nextPayment.cashReceived,
          changeAmount: nextPayment.changeAmount,
          outstandingAmount: nextPayment.outstandingAmount,
          updatedAt: now,
        };
        upsertRow_("Orders", "orderId", updatedOrder);
      } else {
        if (!selection.linkedPayment && selection.payment.legacy) {
          updatedOrder = {
            ...order,
            orderId: sourceOrderId,
            paymentStatus: "unpaid",
            orderStatus: getOrderStatusFromFields_("unpaid", order.deliveryStatus),
            cashReceived: 0,
            changeAmount: 0,
            outstandingAmount: Number(order.total || 0),
            updatedAt: now,
          };
          upsertRow_("Orders", "orderId", updatedOrder);
        } else {
          updatedOrder = reconcileMergedPaymentVoidLocked_(selection.linkedPayment, order, now);
        }
      }
      const nextPayment = getOrderPaymentState_(updatedOrder);
      const nextPaymentStatus = nextPayment.outstandingAmount === 0 ? "paid" : "unpaid";
      const orderStatus = getOrderStatusFromFields_(nextPaymentStatus, updatedOrder.deliveryStatus);
      updateMergedBillLineSnapshot_(
        mergedBillId,
        sourceOrderId,
        Number(line.sourceTotal || 0),
        updatedOrder.updatedAt,
        selection.sourceOutstanding
      );
      return {
        orderId: sourceOrderId,
        paymentStatus: nextPaymentStatus,
        orderStatus,
        cashReceived: nextPayment.cashReceived,
        changeAmount: nextPayment.changeAmount,
        outstandingAmount: nextPayment.outstandingAmount,
        updatedAt: updatedOrder.updatedAt,
      };
    });
    upsertRow_("MergedBills", "mergedBillId", { mergedBillId, paymentStatus, updatedAt: now });
    const sourceOrderUpdates = sourceOrders.reduce((records, order) => {
      records[order.orderId] = order.updatedAt;
      return records;
    }, {});
    const updatedLines = lines.map((line) => ({
      ...line,
      sourceUpdatedAt: sourceOrderUpdates[String(line.sourceOrderId || "")] || line.sourceUpdatedAt,
    }));
    return {
      ok: true,
      entityType: "mergedBill",
      id: mergedBillId,
      code: paymentStatus === "paid" ? "MERGED_BILL_MARKED_PAID" : "MERGED_BILL_PAYMENT_REVERSED",
      mergedBill: { ...toPublicMergedBill_(mergedBill, updatedLines.map(toPublicMergedBillLine_)), paymentStatus, updatedAt: now },
      paidOrderIds: paymentStatus === "paid" ? sourceOrders.map((order) => order.orderId) : [],
      affectedOrderIds: sourceOrders.map((order) => order.orderId),
      sourceOrders,
    };
  });
}

function voidMergedBillPaymentsForOrder_(mergedBillId, order, currentPayment, voidedAt) {
  const payments = readObjects_("OrderPayments").filter((payment) =>
    String(payment.orderId || "") === String(order.orderId || "") &&
    String(payment.sourceType || "") === "merged_bill" &&
    String(payment.sourceId || "") === String(mergedBillId || "") &&
    String(payment.status || "active") === "active"
  );
  if (payments.length === 0 && currentPayment.legacy) {
    return { cashReceived: 0, changeAmount: 0, outstandingAmount: Number(order.total || 0) };
  }
  if (payments.length !== 1) {
    throw apiError_("PAYMENT_DATA_CONFLICT", "Merged-bill payment ledger is incomplete or duplicated.");
  }
  const payment = payments[0];
  const cashReceived = currentPayment.cashReceived - Number(payment.receivedAmount || 0);
  const changeAmount = currentPayment.changeAmount - Number(payment.changeAmount || 0);
  const outstandingAmount = currentPayment.outstandingAmount + Number(payment.appliedAmount || 0);
  if (cashReceived < 0 || changeAmount < 0 || outstandingAmount > Number(order.total || 0)) {
    throw apiError_("PAYMENT_DATA_CONFLICT", "Merged-bill payment reversal is inconsistent with the order.");
  }
  upsertRow_("OrderPayments", "paymentId", {
    paymentId: payment.paymentId,
    status: "void",
    voidedAt,
  });
  return { cashReceived, changeAmount, outstandingAmount };
}

function reconcileMergedPaymentVoidLocked_(paymentInput, order, voidedAt) {
  const payment = { ...paymentInput };
  const initialStatus = String(payment.status || "active");
  if (!["active", "void_pending"].includes(initialStatus)) {
    throw apiError_("PAYMENT_DATA_CONFLICT", "Merged-bill payment cannot be reversed.");
  }
  const effectiveVoidedAt = String(payment.voidedAt || voidedAt || new Date().toISOString());
  if (initialStatus === "active") {
    setOrderPaymentStatusLocked_(payment, "void_pending", effectiveVoidedAt);
  }

  let updatedOrder = order;
  if (String(order.updatedAt || "") !== effectiveVoidedAt) {
    const current = getOrderPaymentState_(order);
    const cashReceived = current.cashReceived - Number(payment.receivedAmount || 0);
    const changeAmount = current.changeAmount - Number(payment.changeAmount || 0);
    const outstandingAmount = current.outstandingAmount + Number(payment.appliedAmount || 0);
    if (cashReceived < 0 || changeAmount < 0 || outstandingAmount > Number(order.total || 0)) {
      throw apiError_("PAYMENT_DATA_CONFLICT", "Merged-bill payment reversal is inconsistent with the order.");
    }
    const paymentStatus = outstandingAmount === 0 ? "paid" : "unpaid";
    updatedOrder = {
      ...order,
      orderId: String(order.orderId || payment.orderId || ""),
      paymentStatus,
      orderStatus: getOrderStatusFromFields_(paymentStatus, order.deliveryStatus),
      cashReceived,
      changeAmount,
      outstandingAmount,
      updatedAt: effectiveVoidedAt,
    };
    upsertRow_("Orders", "orderId", updatedOrder);
  } else {
    getOrderPaymentState_(updatedOrder);
  }
  setOrderPaymentStatusLocked_(payment, "void", effectiveVoidedAt);
  return updatedOrder;
}

function cancelMergedBill_(payload) {
  return withScriptLock_(() => {
    assertMergedBillActor_(payload && payload.actor);
    assertMergedBillsSchemaAvailable_();
    const mergedBillId = validateId_(payload && payload.mergedBillId, "mergedBillId");
    const mergedBill = readObjects_("MergedBills").find((bill) => String(bill.mergedBillId || "") === mergedBillId);
    if (!mergedBill) throw apiError_("MERGED_BILL_NOT_FOUND", "Merged bill not found.");
    assertVersion_(mergedBill, payload && payload.expectedUpdatedAt);
    if (String(mergedBill.paymentStatus || "") === "paid") {
      throw apiError_("MERGED_BILL_PAID", "A paid merged bill cannot be cancelled.");
    }
    const now = new Date().toISOString();
    upsertRow_("MergedBills", "mergedBillId", { mergedBillId, status: "cancelled", updatedAt: now });
    return { ok: true, entityType: "mergedBill", mergedBillId, status: "cancelled", updatedAt: now };
  });
}

function assertMergedBillActor_(actor) {
  const sellers = readObjects_("Sellers");
  const actorId = assertActiveActorFromRows_(sellers, actor);
  const seller = sellers.find((row) => String(row.id || "") === actorId);
  if (["Manager", "Admin"].indexOf(String(seller.role || "")) === -1) {
    throw apiError_("FORBIDDEN", "Manager or Admin permission is required.");
  }
  return { id: actorId, name: String(seller.name || "") };
}

function assertMergedBillsSchemaAvailable_() {
  const spreadsheet = getSpreadsheet_();
  const billSheet = spreadsheet.getSheetByName("MergedBills");
  const lineSheet = spreadsheet.getSheetByName("MergedBillLines");
  if (!billSheet || !lineSheet) {
    throw apiError_("SCHEMA_MIGRATION_REQUIRED", "Merged bill schema migration is required before this request can be completed.");
  }
  if (!mergedBillSheetsHaveExpectedHeaders_(billSheet, lineSheet)) {
    throw apiError_("SCHEMA_MISMATCH", "Merged bill headers do not match the expected schema.");
  }
}

function mergedBillSheetsHaveExpectedHeaders_(billSheet, lineSheet) {
  return sheetHasExpectedHeaders_(billSheet, SHEETS.MergedBills) &&
    sheetHasExpectedHeaders_(lineSheet, SHEETS.MergedBillLines);
}

function mergedBillSheetsHaveReadableHeaders_(billSheet, lineSheet) {
  return sheetHasExpectedHeaders_(billSheet, SHEETS.MergedBills) && (
    sheetHasExpectedHeaders_(lineSheet, SHEETS.MergedBillLines) ||
    sheetHasExpectedHeaders_(lineSheet, SHEETS.MergedBillLines.slice(0, -1))
  );
}

function orderPaymentSheetsHaveExpectedHeaders_(spreadsheet) {
  const database = spreadsheet || getSpreadsheet_();
  return sheetHasExpectedHeaders_(database.getSheetByName("Orders"), SHEETS.Orders) &&
    sheetHasExpectedHeaders_(database.getSheetByName("OrderPayments"), SHEETS.OrderPayments) &&
    sheetHasExpectedHeaders_(database.getSheetByName("MergedBillLines"), SHEETS.MergedBillLines);
}

function assertOrderPaymentsSchemaAvailable_() {
  if (!orderPaymentSheetsHaveExpectedHeaders_(getSpreadsheet_())) {
    throw apiError_(
      "SCHEMA_MIGRATION_REQUIRED",
      "Order payment schema migration is required before this request can be completed."
    );
  }
}

function sheetHasExpectedHeaders_(sheet, expectedHeaders) {
  if (!sheet || sheet.getLastRow() < 1) return false;
  return headersExactlyMatch_(
    readNormalizedHeaders_(sheet, Math.max(sheet.getLastColumn(), expectedHeaders.length)),
    expectedHeaders
  );
}

function getActiveMergedSourceOrderIds_() {
  const activeMergedBillIds = readObjects_("MergedBills")
    .filter((bill) => String(bill.status || "") === "active")
    .reduce((ids, bill) => {
      ids[String(bill.mergedBillId || "")] = true;
      return ids;
    }, {});
  return readObjects_("MergedBillLines").reduce((ids, line) => {
    if (activeMergedBillIds[String(line.mergedBillId || "")]) ids[String(line.sourceOrderId || "")] = true;
    return ids;
  }, {});
}

function getActiveMergedBillLinkForOrder_(orderId) {
  const spreadsheet = getSpreadsheet_();
  const billSheet = spreadsheet.getSheetByName("MergedBills");
  const lineSheet = spreadsheet.getSheetByName("MergedBillLines");
  if (!billSheet && !lineSheet) return null;
  if (!mergedBillSheetsHaveExpectedHeaders_(billSheet, lineSheet)) {
    throw apiError_("SCHEMA_MISMATCH", "Merged bill headers do not match the expected schema.");
  }

  const normalizedOrderId = String(orderId || "");
  const activeBillsById = readObjects_("MergedBills")
    .filter((bill) => String(bill.status || "") === "active")
    .reduce((records, bill) => {
      records[String(bill.mergedBillId || "")] = bill;
      return records;
    }, {});
  const matches = readObjects_("MergedBillLines")
    .filter((line) => String(line.sourceOrderId || "") === normalizedOrderId)
    .map((line) => ({
      bill: activeBillsById[String(line.mergedBillId || "")],
      line,
    }))
    .filter((link) => Boolean(link.bill));

  if (matches.length > 1) {
    throw apiError_("MERGED_BILL_DATA_CONFLICT", "This order belongs to more than one active merged bill.");
  }
  return matches[0] || null;
}

function assertMergedSourceUpdateAllowed_(mergedLink, actor, paymentStatus, orderStatus, deliveryStatus, customerId) {
  if (!mergedLink) return;
  assertMergedBillActor_(actor);
  if (String(mergedLink.bill.paymentStatus || "") === "paid") {
    throw apiError_("MERGED_BILL_PAID_LOCKED", "บิลนี้อยู่ในบิลรวมที่ชำระแล้ว กรุณายกเลิกการชำระบิลรวมก่อนแก้ไข");
  }
  if (String(paymentStatus || "") !== "unpaid") {
    throw apiError_("MERGED_BILL_PAYMENT_CONTROLLED", "สถานะชำระเงินของบิลต้นทางควบคุมจากบิลรวม");
  }
  if (String(orderStatus || "") !== getOrderStatusFromFields_("unpaid", deliveryStatus)) {
    throw apiError_("MERGED_BILL_SOURCE_STATUS_CONTROLLED", "สถานะหลักของบิลต้นทางต้องสอดคล้องกับบิลรวม");
  }
  if (customerId && String(customerId) !== String(mergedLink.bill.customerId || "")) {
    throw apiError_("MERGE_CUSTOMER_MISMATCH", "ไม่สามารถย้ายบิลต้นทางไปยังลูกค้ารายอื่นขณะอยู่ในบิลรวม");
  }
}

function updateMergedBillLineSnapshot_(mergedBillId, sourceOrderId, sourceTotal, sourceUpdatedAt, sourceOutstanding) {
  const sheet = getSheet_("MergedBillLines");
  ensureSheetHeaders_("MergedBillLines", sheet);
  const headers = SHEETS.MergedBillLines;
  const values = readSheetValues_("MergedBillLines", sheet);
  const mergedBillIndex = headers.indexOf("mergedBillId");
  const sourceOrderIndex = headers.indexOf("sourceOrderId");
  const rowIndex = values.findIndex((row, index) =>
    index > 0 &&
    String(row[mergedBillIndex] || "") === String(mergedBillId || "") &&
    String(row[sourceOrderIndex] || "") === String(sourceOrderId || "")
  );
  if (rowIndex === -1) {
    throw apiError_("MERGE_SOURCE_NOT_FOUND", "Merged bill source line was not found.");
  }
  const nextValues = headers.map((header, index) => {
    if (header === "sourceTotal") return Number(sourceTotal || 0);
    if (header === "sourceOutstanding") return Number(sourceOutstanding || 0);
    if (header === "sourceUpdatedAt") return String(sourceUpdatedAt || "");
    return values[rowIndex][index];
  });
  sheet.getRange(rowIndex + 1, 1, 1, headers.length).setValues([nextValues]);
  invalidateSheetCache_("MergedBillLines");
}

function syncMergedBillAfterSourceOrderUpdate_(mergedLink, sourceTotal, sourceUpdatedAt, sourceOutstanding) {
  const mergedBillId = String(mergedLink.bill.mergedBillId || "");
  const sourceOrderId = String(mergedLink.line.sourceOrderId || "");
  updateMergedBillLineSnapshot_(mergedBillId, sourceOrderId, sourceTotal, sourceUpdatedAt, sourceOutstanding);
  const lines = readObjects_("MergedBillLines")
    .filter((line) => String(line.mergedBillId || "") === mergedBillId);
  const total = sumOrderAmounts_(lines.map((line) => Number(line.sourceOutstanding || 0)));
  upsertRow_("MergedBills", "mergedBillId", {
    mergedBillId,
    total,
    updatedAt: sourceUpdatedAt,
  });
  return toPublicMergedBill_(
    { ...mergedLink.bill, total, updatedAt: sourceUpdatedAt },
    lines.map(toPublicMergedBillLine_)
  );
}

function assertOrderIsNotLockedByMergedBill_(orderId) {
  if (getActiveMergedBillLinkForOrder_(orderId)) {
    throw apiError_("ORDER_LOCKED_BY_MERGE", "This order belongs to an active merged bill.");
  }
}

function getOrderStatusFromFields_(paymentStatus, deliveryStatus) {
  return paymentStatus === "paid" && (deliveryStatus === "pickup" || deliveryStatus === "delivered")
    ? "completed"
    : "active";
}

function generateMergedBillIdFromSheet_(dateValue, sheet) {
  const date = new Date(dateValue);
  const dateKey = Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyyMMdd");
  const prefix = `MBL-${dateKey}-`;
  const idIndex = SHEETS.MergedBills.indexOf("mergedBillId");
  const maximum = sheet.getDataRange().getValues().slice(1).reduce((highest, row) => {
    const match = new RegExp(`^${prefix}(\\d+)$`).exec(String(row[idIndex] || ""));
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  return `${prefix}${String(maximum + 1).padStart(3, "0")}`;
}

function rowToObject_(headers, row) {
  return headers.reduce((record, header, index) => {
    record[header] = row[index];
    return record;
  }, {});
}

function readMergedBillById_(mergedBillId) {
  const bill = readObjects_("MergedBills").find((item) => String(item.mergedBillId || "") === String(mergedBillId));
  if (!bill) throw apiError_("MERGED_BILL_NOT_FOUND", "Merged bill not found.");
  const lines = readObjects_("MergedBillLines")
    .filter((line) => String(line.mergedBillId || "") === String(mergedBillId))
    .map(toPublicMergedBillLine_);
  return toPublicMergedBill_(bill, lines);
}

function assertReceivingActor_(actor) {
  const sellers = readObjects_("Sellers");
  const actorId = assertActiveActorFromRows_(sellers, actor);
  const seller = sellers.find((row) => String(row.id) === actorId);
  if (["Manager", "Admin"].indexOf(String(seller.role || "")) === -1) {
    throw apiError_("FORBIDDEN", "Manager or Admin permission is required.");
  }
  return seller;
}

function getPorkReceivingDashboard_(payload) {
  assertReceivingActor_(payload && payload.actor);
  const range = validatePorkReceivingDashboardRange_(payload && payload.range);
  const receipts = readObjects_("PorkReceipts");
  return {
    ok: true,
    ...buildPorkReceivingDashboard_(receipts, range, new Date()),
  };
}

function validatePorkReceivingDashboardRange_(value) {
  const range = String(value || "").trim();
  if (["daily", "monthly", "yearly"].indexOf(range) === -1) {
    throw apiError_(
      "INVALID_DASHBOARD_RANGE",
      "Receiving dashboard range must be daily, monthly, or yearly."
    );
  }
  return range;
}

function buildPorkReceivingDashboard_(receipts, range, referenceDate) {
  const timezone = Session.getScriptTimeZone();
  const safeRange = validatePorkReceivingDashboardRange_(range);
  const todayKey = Utilities.formatDate(referenceDate || new Date(), timezone, "yyyy-MM-dd");
  const buckets = buildPorkReceivingDashboardBuckets_(safeRange, todayKey);
  const bucketsByKey = buckets.reduce((record, bucket) => {
    record[bucket.key] = bucket;
    return record;
  }, {});

  (receipts || []).forEach((receipt) => {
    const dateKey = getPorkReceivingDashboardDateKey_(receipt && receipt.receivedAt, timezone);
    const bucketKey = getPorkReceivingDashboardBucketKey_(dateKey, safeRange);
    const bucket = bucketsByKey[bucketKey];
    if (!bucket) return;

    bucket.totalCost += normalizePorkReceivingDashboardTotal_(receipt && receipt.totalCost);
    bucket.totalWeight += normalizePorkReceivingDashboardTotal_(receipt && receipt.totalWeight);
    bucket.receiptCount += 1;
  });

  const summaryRaw = buckets.reduce((summary, bucket) => ({
    totalCost: summary.totalCost + bucket.totalCost,
    totalWeight: summary.totalWeight + bucket.totalWeight,
    receiptCount: summary.receiptCount + bucket.receiptCount,
  }), { totalCost: 0, totalWeight: 0, receiptCount: 0 });

  return {
    range: safeRange,
    summary: finalizePorkReceivingDashboardTotals_(summaryRaw),
    trend: buckets.map(finalizePorkReceivingDashboardBucket_),
  };
}

function buildPorkReceivingDashboardBuckets_(range, todayKey) {
  const today = parsePorkReceivingDashboardDateKey_(todayKey);
  if (!today) throw apiError_("INVALID_DATE", "Invalid receiving dashboard reference date.");
  const buckets = [];

  if (range === "daily") {
    for (let offset = 13; offset >= 0; offset -= 1) {
      const date = new Date(Date.UTC(today.year, today.month - 1, today.day - offset, 12));
      const year = date.getUTCFullYear();
      const month = date.getUTCMonth() + 1;
      const day = date.getUTCDate();
      buckets.push({
        key: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
        label: `${day} ${getThaiMonthAbbreviation_(month)}`,
        totalCost: 0,
        totalWeight: 0,
        receiptCount: 0,
      });
    }
    return buckets;
  }

  if (range === "monthly") {
    const currentMonthIndex = (today.year * 12) + today.month - 1;
    for (let offset = 11; offset >= 0; offset -= 1) {
      const monthIndex = currentMonthIndex - offset;
      const year = Math.floor(monthIndex / 12);
      const month = (monthIndex % 12) + 1;
      buckets.push({
        key: `${year}-${String(month).padStart(2, "0")}`,
        label: `${getThaiMonthAbbreviation_(month)} ${String(year + 543).slice(-2)}`,
        totalCost: 0,
        totalWeight: 0,
        receiptCount: 0,
      });
    }
    return buckets;
  }

  for (let year = today.year - 4; year <= today.year; year += 1) {
    buckets.push({
      key: String(year),
      label: String(year + 543),
      totalCost: 0,
      totalWeight: 0,
      receiptCount: 0,
    });
  }
  return buckets;
}

function getPorkReceivingDashboardDateKey_(dateValue, timezone) {
  if (dateValue instanceof Date) {
    return Number.isNaN(dateValue.getTime())
      ? ""
      : Utilities.formatDate(dateValue, timezone, "yyyy-MM-dd");
  }

  const text = String(dateValue || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return parsePorkReceivingDashboardDateKey_(text) ? text : "";
  }
  const date = new Date(text);
  return Number.isNaN(date.getTime())
    ? ""
    : Utilities.formatDate(date, timezone, "yyyy-MM-dd");
}

function getPorkReceivingDashboardBucketKey_(dateKey, range) {
  if (!dateKey) return "";
  if (range === "daily") return dateKey;
  if (range === "monthly") return dateKey.slice(0, 7);
  return dateKey.slice(0, 4);
}

function parsePorkReceivingDashboardDateKey_(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  ) return null;
  return { year, month, day };
}

function getThaiMonthAbbreviation_(month) {
  return ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."][month - 1] || "";
}

function normalizePorkReceivingDashboardTotal_(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : 0;
}

function roundPorkReceivingDashboardNumber_(value, decimalPlaces) {
  const factor = 10 ** decimalPlaces;
  return Math.round((Number(value || 0) + Number.EPSILON) * factor) / factor;
}

function finalizePorkReceivingDashboardTotals_(totals) {
  const rawTotalCost = normalizePorkReceivingDashboardTotal_(totals.totalCost);
  const rawTotalWeight = normalizePorkReceivingDashboardTotal_(totals.totalWeight);
  return {
    totalCost: roundPorkReceivingDashboardNumber_(rawTotalCost, 2),
    totalWeight: roundPorkReceivingDashboardNumber_(rawTotalWeight, 3),
    averageCostPerKg: rawTotalWeight > 0
      ? roundPorkReceivingDashboardNumber_(rawTotalCost / rawTotalWeight, 2)
      : 0,
    receiptCount: Math.max(0, Number(totals.receiptCount || 0)),
  };
}

function finalizePorkReceivingDashboardBucket_(bucket) {
  return {
    key: bucket.key,
    label: bucket.label,
    ...finalizePorkReceivingDashboardTotals_(bucket),
  };
}

function getPorkReceivingWeightBreakdown_(payload) {
  assertReceivingActor_(payload && payload.actor);
  const range = validatePorkReceivingWeightRange_(payload && payload.range);
  const period = getRequestedPorkReceivingWeightPeriod_(
    range,
    payload && payload.periodKey,
    new Date()
  );
  const receipts = readObjects_("PorkReceipts").filter((receipt) => (
    getPorkReceivingWeightPeriodKey_(receipt && receipt.receivedAt, range, period.timezone) === period.key
  ));
  const receiptIds = receipts.reduce((record, receipt) => {
    const receiptId = String(receipt && receipt.receiptId || "").trim();
    if (receiptId) record[receiptId] = true;
    return record;
  }, {});
  const items = Object.keys(receiptIds).length === 0
    ? []
    : readObjects_("PorkReceiptItems").filter((item) => receiptIds[String(item && item.receiptId || "")]);

  return {
    ok: true,
    ...buildPorkReceivingWeightBreakdown_(receipts, items, range, period),
  };
}

function validatePorkReceivingWeightRange_(value) {
  const range = String(value || "").trim();
  if (["monthly", "yearly"].indexOf(range) === -1) {
    throw apiError_(
      "INVALID_RECEIVING_WEIGHT_RANGE",
      "Receiving weight range must be monthly or yearly."
    );
  }
  return range;
}

function getCurrentPorkReceivingWeightPeriod_(range, referenceDate) {
  const safeRange = validatePorkReceivingWeightRange_(range);
  const timezone = Session.getScriptTimeZone();
  const todayKey = Utilities.formatDate(referenceDate || new Date(), timezone, "yyyy-MM-dd");
  const parsed = parsePorkReceivingDashboardDateKey_(todayKey);
  if (!parsed) throw apiError_("INVALID_DATE", "Invalid receiving weight reference date.");
  const buddhistYear = parsed.year + 543;
  return safeRange === "monthly"
    ? {
      key: `${parsed.year}-${String(parsed.month).padStart(2, "0")}`,
      label: `${getThaiMonthName_(parsed.month)} ${buddhistYear}`,
      timezone,
    }
    : {
      key: String(parsed.year),
      label: `ปี ${buddhistYear}`,
      timezone,
    };
}

function getRequestedPorkReceivingWeightPeriod_(range, requestedPeriodKey, referenceDate) {
  const safeRange = validatePorkReceivingWeightRange_(range);
  const currentPeriod = getCurrentPorkReceivingWeightPeriod_(safeRange, referenceDate);
  if (safeRange !== "monthly") return currentPeriod;

  const periodKey = String(requestedPeriodKey || "").trim();
  if (!periodKey) return currentPeriod;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodKey)) {
    throw apiError_("INVALID_MONTH", "Month must use YYYY-MM format.");
  }

  const parts = periodKey.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  return {
    key: periodKey,
    label: `${getThaiMonthName_(month)} ${year + 543}`,
    timezone: currentPeriod.timezone,
  };
}

function getPorkReceivingWeightPeriodKey_(dateValue, range, timezone) {
  const dateKey = getPorkReceivingDashboardDateKey_(dateValue, timezone);
  if (!dateKey) return "";
  return range === "monthly" ? dateKey.slice(0, 7) : dateKey.slice(0, 4);
}

function normalizePorkReceivingWeightTypeName_(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function buildPorkReceivingWeightBreakdown_(receipts, items, range, period) {
  const safeRange = validatePorkReceivingWeightRange_(range);
  const safePeriod = period || getCurrentPorkReceivingWeightPeriod_(safeRange, new Date());
  const groups = {};

  (items || []).forEach((item) => {
    const weight = normalizePorkReceivingDashboardTotal_(item && item.weight);
    if (weight <= 0) return;
    const name = normalizePorkReceivingWeightTypeName_(item && item.name);
    const productId = String(item && item.productId || "unknown").trim();
    const key = String(name || productId || "unknown").toLocaleLowerCase("th-TH");
    if (!groups[key]) {
      groups[key] = {
        key,
        label: name || "ไม่ระบุประเภท",
        itemCount: 0,
        totalWeight: 0,
      };
    }
    groups[key].itemCount += 1;
    groups[key].totalWeight += weight;
  });

  const data = Object.keys(groups)
    .map((key) => ({
      ...groups[key],
      totalWeight: roundPorkReceivingDashboardNumber_(groups[key].totalWeight, 3),
    }))
    .sort((left, right) => (
      right.totalWeight - left.totalWeight
      || left.label.localeCompare(right.label, "th-TH", { sensitivity: "base" })
    ));

  return {
    range: safeRange,
    periodKey: safePeriod.key,
    periodLabel: safePeriod.label,
    summary: {
      totalWeight: roundPorkReceivingDashboardNumber_(
        data.reduce((total, item) => total + item.totalWeight, 0),
        3
      ),
      receiptCount: Math.max(0, (receipts || []).length),
      typeCount: data.length,
    },
    data,
  };
}

function getThaiMonthName_(month) {
  return [
    "มกราคม",
    "กุมภาพันธ์",
    "มีนาคม",
    "เมษายน",
    "พฤษภาคม",
    "มิถุนายน",
    "กรกฎาคม",
    "สิงหาคม",
    "กันยายน",
    "ตุลาคม",
    "พฤศจิกายน",
    "ธันวาคม",
  ][month - 1] || "";
}

function getPorkReceipts_(payload) {
  assertReceivingActor_(payload && payload.actor);
  const month = String(payload && payload.month || "").trim();
  if (!/^\d{4}-\d{2}$/.test(month)) throw apiError_("INVALID_MONTH", "Month must use YYYY-MM format.");

  const receipts = readObjects_("PorkReceipts")
    .filter((receipt) => getPorkReceiptMonth_(receipt.receivedAt) === month);
  const receiptIds = receipts.reduce((record, receipt) => {
    record[String(receipt.receiptId || "")] = true;
    return record;
  }, {});
  const itemsByReceiptId = readObjects_("PorkReceiptItems").reduce((record, item) => {
    const receiptId = String(item.receiptId || "");
    if (!receiptIds[receiptId]) return record;
    if (!record[receiptId]) record[receiptId] = [];
    record[receiptId].push(item);
    return record;
  }, {});

  return {
    ok: true,
    receipts: receipts
      .map((receipt) => ({ ...receipt, items: itemsByReceiptId[String(receipt.receiptId || "")] || [] }))
      .sort((left, right) => String(right.receivedAt || "").localeCompare(String(left.receivedAt || ""))),
  };
}

function getPorkReceiptMonth_(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM");
}

function createPorkReceipt_(payload) {
  return withScriptLock_(() => {
    const actor = assertReceivingActor_(payload && payload.actor);
    const validated = validatePorkReceipt_(payload && payload.receipt, false);
    const receiptSheet = getSheet_("PorkReceipts");
    const itemSheet = getSheet_("PorkReceiptItems");
    ensureSheetHeaders_("PorkReceipts", receiptSheet);
    ensureSheetHeaders_("PorkReceiptItems", itemSheet);

    const existing = readObjects_("PorkReceipts").find(
      (row) => String(row.clientRequestId || "") === validated.clientRequestId
    );
    if (existing) {
      return { ok: true, entityType: "porkReceipt", receiptId: existing.receiptId, updatedAt: existing.updatedAt, deduplicated: true };
    }

    const receiptId = generatePorkReceiptIdFromSheet_(validated.receivedAt, receiptSheet);
    return savePorkReceiptLocked_({ ...validated, receiptId, receiverId: actor.id, receiverName: actor.name }, null, itemSheet);
  });
}

function updatePorkReceipt_(payload) {
  return withScriptLock_(() => {
    const actor = assertReceivingActor_(payload && payload.actor);
    const validated = validatePorkReceipt_(payload && payload.receipt, true);
    return savePorkReceiptLocked_({ ...validated, receiverId: actor.id, receiverName: actor.name }, validated.expectedUpdatedAt);
  });
}

function savePorkReceiptLocked_(receipt, expectedUpdatedAt, itemSheet) {
  const isUpdate = Boolean(expectedUpdatedAt);
  const existing = isUpdate
    ? readObjects_("PorkReceipts").find((row) => String(row.receiptId) === String(receipt.receiptId))
    : null;
  if (isUpdate && !existing) throw apiError_("RECEIPT_NOT_FOUND", "Pork receipt not found.");
  if (isUpdate) assertEntityVersion_(existing, expectedUpdatedAt, "RECEIPT_VERSION_REQUIRED", "RECEIPT_CONFLICT");

  const persistedItems = receipt.items.map((item) => ({
    ...item,
    amount: floorPorkReceiptLineAmount_(item.amount),
  }));
  const totals = persistedItems.reduce((summary, item) => ({
    totalCost: summary.totalCost + item.amount,
    totalWeight: summary.totalWeight + item.weight,
  }), { totalCost: 0, totalWeight: 0 });
  const now = new Date().toISOString();
  const row = {
    receiptId: receipt.receiptId,
    clientRequestId: (existing && existing.clientRequestId) || receipt.clientRequestId,
    receivedAt: receipt.receivedAt,
    sourceName: receipt.sourceName,
    receiverId: receipt.receiverId,
    receiverName: receipt.receiverName,
    totalCost: totals.totalCost,
    totalWeight: totals.totalWeight,
    note: receipt.note,
    createdAt: (existing && existing.createdAt) || now,
    updatedAt: now,
  };
  upsertRow_("PorkReceipts", "receiptId", row);
  replacePorkReceiptItems_(receipt.receiptId, persistedItems, itemSheet);
  return { ok: true, entityType: "porkReceipt", receiptId: receipt.receiptId, updatedAt: now };
}

function floorPorkReceiptLineAmount_(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) throw apiError_("INVALID_NUMBER", "Invalid item amount.");
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(amount)) * 8;
  return Math.floor(amount + tolerance);
}

function replacePorkReceiptItems_(receiptId, items, providedSheet) {
  const sheet = providedSheet || getSheet_("PorkReceiptItems");
  if (!providedSheet) ensureSheetHeaders_("PorkReceiptItems", sheet);
  deleteRows_("PorkReceiptItems", "receiptId", receiptId, sheet);
  const headers = SHEETS.PorkReceiptItems;
  const rows = items.map((item) => headers.map((header) => header === "receiptId" ? receiptId : (item[header] ?? "")));
  if (rows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
    invalidateSheetCache_("PorkReceiptItems");
  }
}

function deletePorkReceipt_(payload) {
  return withScriptLock_(() => {
    assertReceivingActor_(payload && payload.actor);
    const receiptId = validateId_(payload && payload.receiptId, "receiptId");
    const existing = readObjects_("PorkReceipts").find((row) => String(row.receiptId) === receiptId);
    if (!existing) throw apiError_("RECEIPT_NOT_FOUND", "Pork receipt not found.");
    assertEntityVersion_(existing, sanitizeRequiredText_(payload.expectedUpdatedAt, "expectedUpdatedAt", 50), "RECEIPT_VERSION_REQUIRED", "RECEIPT_CONFLICT");
    const itemsDeleted = deleteRows_("PorkReceiptItems", "receiptId", receiptId);
    const result = deleteRow_("PorkReceipts", "receiptId", receiptId);
    return { ok: true, entityType: "porkReceipt", receiptId, deleted: result.deleted, itemsDeleted };
  });
}

function validatePorkReceipt_(receipt, requireId) {
  if (!receipt || typeof receipt !== "object") throw apiError_("INVALID_RECEIPT", "Pork receipt is required.");
  if (!Array.isArray(receipt.items) || receipt.items.length === 0 || receipt.items.length > 100) {
    throw apiError_("INVALID_ITEMS", "Pork receipt must contain 1-100 items.");
  }
  const receivedAt = sanitizeRequiredText_(receipt.receivedAt, "receivedAt", 50);
  if (Number.isNaN(new Date(receivedAt).getTime())) throw apiError_("INVALID_DATE", "Invalid receivedAt date.");
  const catalogById = readObjects_("Products").reduce((record, product) => {
    if (isActive_(product) && !isRetiredProductId_(product.id)) record[String(product.id)] = product;
    return record;
  }, {});
  if (requireId) {
    const existingItemIds = readObjects_("PorkReceiptItems")
      .filter((item) => String(item.receiptId || "") === String(receipt.receiptId || ""))
      .reduce((record, item) => { record[String(item.productId || "")] = true; return record; }, {});
    readObjects_("Products").forEach((product) => {
      if (existingItemIds[String(product.id || "")]) catalogById[String(product.id)] = product;
    });
  }
  const seenProductIds = {};
  return {
    receiptId: requireId ? validateId_(receipt.receiptId, "receiptId") : "",
    clientRequestId: requireId ? sanitizeText_(receipt.clientRequestId, 100) : validateClientRequestId_(receipt.clientRequestId),
    expectedUpdatedAt: requireId ? sanitizeRequiredText_(receipt.expectedUpdatedAt, "expectedUpdatedAt", 50) : "",
    receivedAt,
    sourceName: sanitizeText_(receipt.sourceName, 160),
    note: sanitizeText_(receipt.note, MAX_TEXT_LENGTH),
    items: receipt.items.map((item) => {
      const productId = validateId_(item.productId, "productId");
      if (seenProductIds[productId]) throw apiError_("INVALID_ITEMS", "Duplicate product in pork receipt.");
      seenProductIds[productId] = true;
      const customItem = item.customItem === true;
      if (customItem && productId.indexOf("CUSTOM_") !== 0) {
        throw apiError_("INVALID_ITEMS", "Invalid custom product ID.");
      }
      if (!customItem && !catalogById[productId]) {
        throw apiError_("PRODUCT_NOT_FOUND", "Product not found or inactive.");
      }
      return {
        productId,
        name: customItem
          ? sanitizeRequiredText_(item.name, "item.name", 160)
          : sanitizeRequiredText_(catalogById[productId].name, "item.name", 160),
        amount: floorPorkReceiptLineAmount_(validateBoundedNumber_(item.amount, "amount", 1, 100000000)),
        weight: validateBoundedNumber_(item.weight, "weight", 0.001, 100000),
        unitCost: validateBoundedNumber_(item.unitCost, "unitCost", 0.01, 1000000),
        customItem,
      };
    }),
  };
}

function generatePorkReceiptIdFromSheet_(dateValue, sheet) {
  const date = new Date(dateValue);
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const prefix = `RCV-${Utilities.formatDate(safeDate, Session.getScriptTimeZone(), "yyyyMMdd")}-`;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return `${prefix}001`;
  const idColumn = SHEETS.PorkReceipts.indexOf("receiptId") + 1;
  const values = sheet.getRange(2, idColumn, lastRow - 1, 1).getValues();
  const max = values.reduce((highest, row) => {
    const id = String(row[0] || "");
    if (!id.startsWith(prefix)) return highest;
    const value = Number(id.slice(prefix.length));
    return Number.isFinite(value) ? Math.max(highest, value) : highest;
  }, 0);
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

function updateProductPrice_(payload) {
  return withScriptLock_(() => {
    assertCatalogActor_(payload && payload.actor);
    const productId = validateId_(payload.productId, "productId");
    if (isRetiredProductId_(productId)) throw apiError_("PRODUCT_NOT_FOUND", "Product not found.");
    const products = readObjects_("Products");
    const currentProduct = products.find((product) => String(product.id) === productId);
    if (!currentProduct) throw apiError_("PRODUCT_NOT_FOUND", "Product not found.");
    const oldPrice = validatePositiveNumber_(currentProduct.price, "oldPrice", true);
    const newPrice = validatePositiveNumber_(payload.newPrice, "newPrice", true);
    upsertRow_("Products", "id", {
      id: productId,
      name: currentProduct.name,
      price: newPrice,
      imageKey: currentProduct.imageKey,
      category: currentProduct.category || inferProductCategory_(productId),
      active: currentProduct.active,
    });
    return { ok: true, entityType: "product", id: productId, productId, oldPrice, newPrice };
  });
}

function updateProductPrices_(payload) {
  return withScriptLock_(() => {
    assertCatalogActor_(payload && payload.actor);
    const requestedUpdates = payload && payload.products;
    if (!Array.isArray(requestedUpdates) || requestedUpdates.length === 0 || requestedUpdates.length > 200) {
      throw apiError_("INVALID_ITEMS", "Product prices must contain 1-200 items.");
    }

    const seen = {};
    const updates = requestedUpdates.map((item) => {
      const productId = validateId_(item && item.productId, "productId");
      if (isRetiredProductId_(productId)) throw apiError_("PRODUCT_NOT_FOUND", "Product not found.");
      if (seen[productId]) throw apiError_("INVALID_ITEMS", "Duplicate product price update.");
      seen[productId] = true;
      return {
        productId,
        newPrice: validatePositiveNumber_(item && item.newPrice, "newPrice", true),
      };
    });

    const sheet = getSheet_("Products");
    ensureSheetHeaders_("Products", sheet);
    const headers = SHEETS.Products;
    const values = readSheetValues_("Products", sheet);
    const idIndex = headers.indexOf("id");
    const priceIndex = headers.indexOf("price");
    const rowById = values.reduce((record, row, index) => {
      if (index > 0) record[String(row[idIndex] || "")] = index;
      return record;
    }, {});

    const changedProducts = updates.map((update) => {
      const rowIndex = rowById[update.productId];
      if (!rowIndex) throw apiError_("PRODUCT_NOT_FOUND", `Product ${update.productId} not found.`);
      const oldPrice = validatePositiveNumber_(values[rowIndex][priceIndex], "oldPrice", true);
      values[rowIndex][priceIndex] = update.newPrice;
      return { productId: update.productId, oldPrice, newPrice: update.newPrice };
    });

    if (values.length > 1) {
      const rows = values.slice(1).map((row) => headers.map((header, index) => row[index] ?? ""));
      sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
      invalidateSheetCache_("Products");
    }
    return {
      ok: true,
      entityType: "product",
      id: "bulk",
      updated: changedProducts.length,
      products: changedProducts,
    };
  });
}

function assertCatalogActor_(actor) {
  const sellers = readObjects_("Sellers");
  const actorId = assertActiveActorFromRows_(sellers, actor);
  const seller = sellers.find((row) => String(row.id) === actorId);
  if (["Manager", "Admin"].indexOf(String(seller.role || "")) === -1) {
    throw apiError_("FORBIDDEN", "Manager or Admin permission is required.");
  }
  return seller;
}

function getProducts_(payload) {
  assertCatalogActor_(payload && payload.actor);
  const includeInactive = payload && (payload.includeInactive === true || String(payload.includeInactive).toLowerCase() === "true");
  const products = readObjects_("Products")
    .filter((product) => !isRetiredProductId_(product.id))
    .filter((product) => includeInactive || isActive_(product));
  return { ok: true, products };
}

function createProduct_(payload) {
  return withScriptLock_(() => {
    assertCatalogActor_(payload && payload.actor);
    const category = String(payload && payload.category || "").trim();
    if (category !== "other") throw apiError_("INVALID_ENUM", "Only the other category can be created here.");
    const name = sanitizeRequiredText_(payload && payload.name, "name", 160);
    const price = validatePositiveNumber_(payload && payload.price, "price", false);
    const products = readObjects_("Products");
    const normalizedName = normalizeProductName_(name);
    const duplicate = products.find((product) => normalizeProductName_(product.name) === normalizedName);
    if (duplicate) {
      throw apiError_("PRODUCT_NAME_EXISTS", "Product name already exists.");
    }

    const product = {
      id: generateProductId_(products),
      name,
      price,
      imageKey: "other",
      category: "other",
      active: true,
    };
    upsertRow_("Products", "id", product);
    return { ok: true, entityType: "product", id: product.id, productId: product.id, product };
  });
}

function deleteProduct_(payload) {
  return withScriptLock_(() => {
    assertCatalogActor_(payload && payload.actor);
    const productId = validateId_(payload && payload.productId, "productId");
    const products = readObjects_("Products");
    const product = products.find((item) => String(item.id) === productId);
    if (!product || isRetiredProductId_(productId)) throw apiError_("PRODUCT_NOT_FOUND", "Product not found.");
    if (String(product.category || inferProductCategory_(productId)) !== "other") {
      throw apiError_("FORBIDDEN", "Only products in the other category can be deleted.");
    }
    preserveProductSequence_(products);
    deleteRow_("Products", "id", productId);
    return { ok: true, entityType: "product", id: productId, productId, deleted: true };
  });
}

function normalizeProductName_(value) {
  const text = String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
  try {
    return text.normalize("NFKC");
  } catch (ignored) {
    return text;
  }
}

function generateProductId_(products) {
  const rowMaximum = (products || []).reduce((highest, product) => {
    const match = /^P(\d+)$/.exec(String(product.id || "").trim());
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  const properties = PropertiesService.getScriptProperties();
  const storedValue = Number(properties.getProperty(PRODUCT_SEQUENCE_PROPERTY) || 0);
  const storedMaximum = Number.isFinite(storedValue) ? storedValue : 0;
  const next = Math.max(rowMaximum, storedMaximum) + 1;
  properties.setProperty(PRODUCT_SEQUENCE_PROPERTY, String(next));
  return `P${String(next).padStart(3, "0")}`;
}

function preserveProductSequence_(products) {
  const maximum = (products || []).reduce((highest, product) => {
    const match = /^P(\d+)$/.exec(String(product.id || "").trim());
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  const properties = PropertiesService.getScriptProperties();
  const storedValue = Number(properties.getProperty(PRODUCT_SEQUENCE_PROPERTY) || 0);
  const storedMaximum = Number.isFinite(storedValue) ? storedValue : 0;
  if (maximum > storedMaximum) properties.setProperty(PRODUCT_SEQUENCE_PROPERTY, String(maximum));
}

function inferProductCategory_(productId) {
  const id = String(productId || "").trim();
  const groups = {
    primary: ["P008", "P004", "P009", "P005", "P010", "P002", "P001", "P006", "P011"],
    "bone-skin": ["P012", "P013", "P014", "P015", "P016", "P017", "P018", "P019", "P020", "P021"],
    "cut-minced": ["P003", "P022", "P023", "P024", "P025"],
    trim: ["P026", "P027", "P028"],
    offal: ["P029", "P030", "P031", "P032", "P033", "P034", "P035", "P036", "P037"],
    processed: ["P038", "P039", "P040", "P041"],
    "shabu-grill": ["P042", "P043", "P044", "P045", "P046", "P047", "P048"],
    addon: ["P049", "P050", "P051"],
  };
  const match = Object.keys(groups).find((category) => groups[category].indexOf(id) !== -1);
  return match || "other";
}

function isRetiredProductId_(productId) {
  return RETIRED_PRODUCT_IDS.indexOf(String(productId || "").trim()) !== -1;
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

function upsertRow_(sheetName, keyName, data, providedSheet) {
  if (!data || !data[keyName]) throw new Error(`Missing ${sheetName}.${keyName}`);

  const sheet = providedSheet || getSheet_(sheetName);
  ensureSheetHeaders_(sheetName, sheet);
  const headers = SHEETS[sheetName];
  const rows = readSheetValues_(sheetName, sheet);
  const keyIndex = headers.indexOf(keyName);
  const rowIndex = rows.findIndex((row, index) => index > 0 && String(row[keyIndex]) === String(data[keyName]));

  if (rowIndex === -1) {
    appendObject_(sheet, headers, data, sheetName);
  } else {
    const currentValues = rows[rowIndex];
    const nextValues = headers.map((header, index) =>
      Object.prototype.hasOwnProperty.call(data, header) ? data[header] : currentValues[index]
    );
    sheet.getRange(rowIndex + 1, 1, 1, headers.length).setValues([nextValues]);
    invalidateSheetCache_(sheetName);
  }

  return { ok: true, id: data[keyName] };
}

function deleteRow_(sheetName, keyName, keyValue, providedSheet) {
  if (!keyValue) throw new Error(`Missing ${sheetName}.${keyName}`);

  const sheet = providedSheet || getSheet_(sheetName);
  ensureSheetHeaders_(sheetName, sheet);
  const headers = SHEETS[sheetName];
  const rows = readSheetValues_(sheetName, sheet);
  const keyIndex = headers.indexOf(keyName);
  const rowIndex = rows.findIndex((row, index) => index > 0 && String(row[keyIndex]) === String(keyValue));

  if (rowIndex === -1) {
    return { ok: true, id: keyValue, deleted: false };
  }

  sheet.deleteRow(rowIndex + 1);
  invalidateSheetCache_(sheetName);
  return { ok: true, id: keyValue, deleted: true };
}

function deleteRows_(sheetName, keyName, keyValue, providedSheet) {
  const sheet = providedSheet || getSheet_(sheetName);
  ensureSheetHeaders_(sheetName, sheet);
  const headers = SHEETS[sheetName];
  const keyIndex = headers.indexOf(keyName);
  const values = readSheetValues_(sheetName, sheet);
  const rowNumbers = values.reduce((matches, row, index) => {
    if (index > 0 && String(row[keyIndex]) === String(keyValue)) matches.push(index + 1);
    return matches;
  }, []);
  deleteRowGroups_(sheet, rowNumbers);
  if (rowNumbers.length > 0) invalidateSheetCache_(sheetName);
  return rowNumbers.length;
}

function deleteRowsByPrefix_(sheetName, keyName, prefix, providedSheet) {
  const sheet = providedSheet || getSheet_(sheetName);
  ensureSheetHeaders_(sheetName, sheet);
  const headers = SHEETS[sheetName];
  const keyIndex = headers.indexOf(keyName);
  const values = readSheetValues_(sheetName, sheet);
  const rowNumbers = values.reduce((matches, row, index) => {
    if (index > 0 && String(row[keyIndex]).startsWith(prefix)) matches.push(index + 1);
    return matches;
  }, []);
  deleteRowGroups_(sheet, rowNumbers);
  if (rowNumbers.length > 0) invalidateSheetCache_(sheetName);
  return rowNumbers.length;
}

function deleteRowGroups_(sheet, rowNumbers) {
  if (!rowNumbers.length) return;
  const sorted = rowNumbers.slice().sort((left, right) => right - left);
  let groupEnd = sorted[0];
  let groupStart = groupEnd;

  for (let index = 1; index <= sorted.length; index += 1) {
    const rowNumber = sorted[index];
    if (rowNumber === groupStart - 1) {
      groupStart = rowNumber;
      continue;
    }
    sheet.deleteRows(groupStart, groupEnd - groupStart + 1);
    groupEnd = rowNumber;
    groupStart = rowNumber;
  }
}

function deleteOrdersByPrefix_(prefix) {
  const orders = readObjects_("Orders").filter((order) => String(order.orderId).startsWith(prefix));
  orders.forEach((order) => {
    deleteRows_("OrderItems", "orderId", order.orderId);
    deleteRow_("Orders", "orderId", order.orderId);
  });
  return orders.length;
}

function appendObject_(sheet, headers, data, sheetName) {
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, headers.length).setValues([
    headers.map((header) => data[header] ?? ""),
  ]);
  if (sheetName) invalidateSheetCache_(sheetName);
}

function readObjects_(sheetName) {
  const context = getRequestContext_();
  if (Object.prototype.hasOwnProperty.call(context.objects, sheetName)) {
    return context.objects[sheetName];
  }
  const objects = readObjectsFromSheet_(getSheet_(sheetName), readSheetValues_(sheetName));
  context.objects[sheetName] = objects;
  return objects;
}

function readObjectsFromSpreadsheet_(spreadsheet, sheetName) {
  const context = getRequestContext_();
  if (spreadsheet === context.spreadsheet) return readObjects_(sheetName);
  return readObjectsFromSheet_(getSheetFromSpreadsheet_(spreadsheet, sheetName));
}

function readObjectsFromSheet_(sheet, providedValues) {
  const values = providedValues || sheet.getDataRange().getValues();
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
  if (!secureEquals_(token, configuredToken)) throw apiError_("UNAUTHORIZED", "Unauthorized request.");
}

function normalizeAction_(value) {
  const action = String(value || "").trim();
  if (
    !action ||
    action.length > MAX_ACTION_LENGTH ||
    !/^[A-Za-z][A-Za-z0-9]*$/.test(action) ||
    !API_ACTIONS[action]
  ) {
    throw apiError_("UNKNOWN_ACTION", "Unknown action.");
  }
  return action;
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

function upsertCustomer_(payload) {
  const customerInput = payload && payload.customer;
  const categoryWasProvided = Boolean(
    customerInput && Object.prototype.hasOwnProperty.call(customerInput, "category")
  );
  const customer = validateCustomer_(customerInput);

  return withScriptLock_(() => {
    const sheet = getSheet_("Customers");
    ensureSheetHeaders_("Customers", sheet);
    const existing = readObjects_("Customers")
      .find((row) => String(row.id || "") === String(customer.id));
    const nextCustomer = { ...customer };

    if (!categoryWasProvided) {
      nextCustomer.category = existing ? sanitizeCustomerCategory_(existing.category) : "";
    }

    return {
      ...upsertRow_("Customers", "id", nextCustomer, sheet),
      entityType: "Customers",
    };
  });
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
  const cashReceivedProvided = Object.prototype.hasOwnProperty.call(order, "cashReceived");
  const result = {
    orderId: requireId ? validateId_(order.orderId, "orderId") : "",
    clientRequestId: requireId
      ? sanitizeText_(order.clientRequestId, 100)
      : validateClientRequestId_(order.clientRequestId),
    expectedUpdatedAt: requireId ? sanitizeRequiredText_(order.expectedUpdatedAt, "expectedUpdatedAt", 50) : "",
    time: sanitizeText_(order.time, 80),
    sellerId: validateId_(order.sellerId, "sellerId"),
    seller: sanitizeRequiredText_(order.seller, "seller", 120),
    customerId: requireId && !order.customerId
      ? ""
      : validateId_(order.customerId || "GENERAL_CUSTOMER", "customerId"),
    customerName: sanitizeText_(order.customerName, 160),
    phone: sanitizeText_(order.phone, 40),
    paymentStatus: validateEnum_(order.paymentStatus, ["paid", "unpaid"], "paymentStatus"),
    cashReceivedProvided,
    cashReceived: cashReceivedProvided
      ? validateWholeMoney_(order.cashReceived, "cashReceived", true)
      : 0,
    deliveryStatus: validateEnum_(order.deliveryStatus, ["pickup", "pending", "delivered"], "deliveryStatus"),
    orderStatus: validateEnum_(order.orderStatus, ["active", "completed", "cancelled"], "orderStatus"),
    deliveryAddress: sanitizeText_(order.deliveryAddress, MAX_TEXT_LENGTH),
    note: sanitizeText_(order.note, MAX_TEXT_LENGTH),
    createdAt: sanitizeText_(order.createdAt, 50),
    items: order.items.map((item) => ({
      productId: validateId_(item.productId, "productId"),
      name: sanitizeText_(item.name, 160),
      amount: validateBoundedNumber_(item.amount, "amount", 0.01, 100000000),
      weight: validateBoundedNumber_(item.weight, "weight", 0.001, 100000),
      price: validateBoundedNumber_(item.price, "price", 0.01, 1000000),
    })),
  };
  return result;
}

function validateCustomer_(customer) {
  if (!customer) throw apiError_("INVALID_CUSTOMER", "Customer is required.");
  const result = {
    ...customer,
    id: validateId_(customer.id, "customer.id"),
    name: sanitizeRequiredText_(customer.name, "customer.name", 160),
    address: sanitizeText_(customer.address, MAX_TEXT_LENGTH),
    note: sanitizeText_(customer.note, MAX_TEXT_LENGTH),
    customPrices: sanitizeText_(customer.customPrices || "{}", 5000),
    savedProducts: sanitizeText_(customer.savedProducts || "[]", 5000),
    savedCustomProducts: validateSavedCustomProductsJson_(customer.savedCustomProducts || "[]"),
    active: customer.active !== false,
  };
  if (Object.prototype.hasOwnProperty.call(customer, "category")) {
    result.category = sanitizeCustomerCategory_(customer.category);
  } else {
    delete result.category;
  }
  return result;
}

function sanitizeCustomerCategory_(value) {
  const normalized = String(value ?? "").trim().replace(/\s+/g, " ");
  return sanitizeText_(normalized, 80);
}

function validateSavedCustomProductsJson_(value) {
  let products;
  try {
    products = Array.isArray(value) ? value : JSON.parse(String(value || "[]"));
  } catch (error) {
    throw apiError_("INVALID_CUSTOM_PRODUCTS", "savedCustomProducts must be valid JSON.");
  }

  if (!Array.isArray(products) || products.length > 50) {
    throw apiError_("INVALID_CUSTOM_PRODUCTS", "savedCustomProducts must contain at most 50 items.");
  }

  const seen = {};
  const normalized = products.map((product) => {
    if (!product || typeof product !== "object" || Array.isArray(product)) {
      throw apiError_("INVALID_CUSTOM_PRODUCTS", "Invalid saved custom product.");
    }

    const id = validateId_(product.id, "savedCustomProducts.id");
    if (id.indexOf("CUSTOM_") !== 0 || seen[id]) {
      throw apiError_("INVALID_CUSTOM_PRODUCTS", "Invalid or duplicate saved custom product ID.");
    }
    seen[id] = true;

    return {
      id,
      name: sanitizeRequiredText_(product.name, "savedCustomProducts.name", 160),
    };
  });

  const serialized = JSON.stringify(normalized);
  if (serialized.length > 5000) {
    throw apiError_("INVALID_CUSTOM_PRODUCTS", "savedCustomProducts is too large.");
  }
  return serialized;
}

function createSeller_(payload) {
  const sellerInput = payload && payload.seller;
  if (!sellerInput) throw apiError_("INVALID_SELLER", "Seller is required.");

  const result = withScriptLock_(() => {
    const sheet = getSheet_("Sellers");
    ensureSheetHeaders_("Sellers", sheet);
    const sellers = readObjects_("Sellers");
    assertAdminActorFromRows_(sellers, payload.actor);
    const name = sanitizeRequiredText_(sellerInput.name, "seller.name", 120);
    const role = validateEnum_(sellerInput.role || "Seller", ["Seller", "Manager", "Admin"], "seller.role");
    const pin = validateSellerPin_(sellerInput.pin, true);
    assertUniqueSellerName_(sellers, name, "");

    const credentials = createSellerPinCredentials_(pin);
    const seller = {
      id: getNextSellerId_(sellers),
      name,
      role,
      todayOrders: 0,
      pin: "",
      pinHash: credentials.pinHash,
      pinSalt: credentials.pinSalt,
      active: true,
    };
    upsertRow_("Sellers", "id", seller);
    return { ok: true, entityType: "seller", id: seller.id, seller: toPublicSeller_(seller) };
  });

  clearLoginSellersCache_();
  return result;
}

function updateSeller_(payload) {
  const sellerInput = payload && payload.seller;
  if (!sellerInput) throw apiError_("INVALID_SELLER", "Seller is required.");

  const result = withScriptLock_(() => {
    const sheet = getSheet_("Sellers");
    ensureSheetHeaders_("Sellers", sheet);
    const sellers = readObjects_("Sellers");
    const sellerId = validateId_(sellerInput.id, "seller.id");
    const actorId = assertAdminActorFromRows_(sellers, payload.actor);
    const current = sellers.find((seller) => String(seller.id) === sellerId);
    if (!current) throw apiError_("SELLER_NOT_FOUND", "Seller not found.");

    const name = sanitizeRequiredText_(sellerInput.name, "seller.name", 120);
    const role = validateEnum_(sellerInput.role || current.role || "Seller", ["Seller", "Manager", "Admin"], "seller.role");
    if (sellerId === actorId && (name !== String(current.name || "") || role !== String(current.role || "Seller"))) {
      throw apiError_("CANNOT_MODIFY_SELF", "Sign in with another Admin to change your own name or role.");
    }
    assertUniqueSellerName_(sellers, name, sellerId);
    assertLastAdminRemains_(sellers, current, role, isActive_(current));

    const pin = validateSellerPin_(sellerInput.pin, false);
    if (!pin && (!current.pinHash || !current.pinSalt)) {
      throw apiError_("INVALID_PIN", "Set a new PIN before saving this legacy seller.");
    }
    const credentials = pin ? createSellerPinCredentials_(pin) : null;
    const seller = {
      ...current,
      id: sellerId,
      name,
      role,
      pin: "",
      pinHash: credentials ? credentials.pinHash : current.pinHash,
      pinSalt: credentials ? credentials.pinSalt : current.pinSalt,
      active: isActive_(current),
    };
    upsertRow_("Sellers", "id", seller);
    return { ok: true, entityType: "seller", id: seller.id, seller: toPublicSeller_(seller) };
  });

  clearLoginSellersCache_();
  return result;
}

function setSellerActive_(payload) {
  const result = withScriptLock_(() => {
    const sheet = getSheet_("Sellers");
    ensureSheetHeaders_("Sellers", sheet);
    const sellers = readObjects_("Sellers");
    const sellerId = validateId_(payload && payload.id, "seller.id");
    const actorId = assertAdminActorFromRows_(sellers, payload && payload.actor);
    if (typeof payload.active !== "boolean") {
      throw apiError_("INVALID_SELLER", "Seller active state must be boolean.");
    }

    const current = sellers.find((seller) => String(seller.id) === sellerId);
    if (!current) throw apiError_("SELLER_NOT_FOUND", "Seller not found.");
    if (sellerId === actorId && payload.active === false) {
      throw apiError_("CANNOT_MODIFY_SELF", "You cannot deactivate your own account.");
    }
    assertLastAdminRemains_(sellers, current, current.role || "Seller", payload.active);

    const seller = { ...current, active: payload.active };
    upsertRow_("Sellers", "id", { id: sellerId, active: payload.active });
    return { ok: true, entityType: "seller", id: sellerId, seller: toPublicSeller_(seller) };
  });

  clearLoginSellersCache_();
  return result;
}

function validateSellerPin_(value, required) {
  const pin = String(value || "").trim();
  if (!pin && !required) return "";
  if (!/^\d{4,12}$/.test(pin)) {
    throw apiError_("INVALID_PIN", "PIN must contain 4-12 digits.");
  }
  return pin;
}

function validateActorSellerId_(actor) {
  return validateId_(actor && actor.sellerId, "actor.sellerId");
}

function assertAdminActorFromRows_(sellers, actor) {
  const actorId = assertActiveActorFromRows_(sellers, actor);
  const currentActor = sellers.find((seller) => String(seller.id) === actorId);
  if (String(currentActor.role) !== "Admin") {
    throw apiError_("FORBIDDEN", "Admin permission is required.");
  }
  return actorId;
}

function assertActiveActorFromRows_(sellers, actor) {
  const actorId = validateActorSellerId_(actor);
  const currentActor = sellers.find((seller) => String(seller.id) === actorId);
  if (!currentActor || !isActive_(currentActor)) {
    throw apiError_("FORBIDDEN", "Active seller permission is required.");
  }
  return actorId;
}

function normalizeSellerName_(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function assertUniqueSellerName_(sellers, name, excludedId) {
  const normalizedName = normalizeSellerName_(name);
  const duplicate = sellers.some((seller) =>
    String(seller.id) !== String(excludedId || "") && normalizeSellerName_(seller.name) === normalizedName
  );
  if (duplicate) throw apiError_("SELLER_NAME_EXISTS", "Seller name already exists.");
}

function assertLastAdminRemains_(sellers, current, nextRole, nextActive) {
  if (String(current.role || "Seller") !== "Admin" || !isActive_(current)) return;
  if (nextRole === "Admin" && nextActive !== false) return;

  const activeAdmins = sellers.filter((seller) => isActive_(seller) && String(seller.role) === "Admin");
  if (activeAdmins.length <= 1) {
    throw apiError_("LAST_ADMIN_REQUIRED", "At least one active Admin is required.");
  }
}

function getNextSellerId_(sellers) {
  const max = sellers.reduce((highest, seller) => {
    const match = /^S(\d+)$/.exec(String(seller.id || ""));
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  return `S${String(max + 1).padStart(3, "0")}`;
}

function createSellerPinCredentials_(pin) {
  const pinSalt = Utilities.getUuid().replace(/-/g, "");
  return {
    pinSalt,
    pinHash: hashSellerPin_(pin, pinSalt),
  };
}

function verifySellerPin_(seller, pin) {
  const pinHash = String(seller.pinHash || "");
  const pinSalt = String(seller.pinSalt || "");
  if (pinHash && pinSalt) {
    return secureEquals_(pinHash, hashSellerPin_(pin, pinSalt));
  }
  return secureEquals_(String(seller.pin || ""), String(pin || ""));
}

function hashSellerPin_(pin, pinSalt) {
  const pepper = getPinPepper_();
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    `${pepper}:${pinSalt}:${pin}`,
    Utilities.Charset.UTF_8
  );
  return bytes.map((byte) => {
    const normalized = byte < 0 ? byte + 256 : byte;
    return normalized.toString(16).padStart(2, "0");
  }).join("");
}

function getPinPepper_() {
  const properties = PropertiesService.getScriptProperties();
  let pepper = properties.getProperty(PIN_PEPPER_PROPERTY);
  if (!pepper) {
    pepper = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
    properties.setProperty(PIN_PEPPER_PROPERTY, pepper);
  }
  return pepper;
}

function secureEquals_(left, right) {
  const leftText = String(left || "");
  const rightText = String(right || "");
  let mismatch = leftText.length ^ rightText.length;
  const length = Math.max(leftText.length, rightText.length);
  for (let index = 0; index < length; index += 1) {
    mismatch |= (leftText.charCodeAt(index) || 0) ^ (rightText.charCodeAt(index) || 0);
  }
  return mismatch === 0;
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

function validateBoundedNumber_(value, field, minimum, maximum) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < minimum || number > maximum) {
    throw apiError_("INVALID_NUMBER", `Invalid ${field}.`);
  }
  return number;
}

function validateWholeMoney_(value, field, allowZero) {
  const number = Number(value);
  const minimum = allowZero ? 0 : 1;
  if (!Number.isSafeInteger(number) || number < minimum || number > 100000000) {
    throw apiError_("INVALID_NUMBER", `Invalid ${field}.`);
  }
  return number;
}

function validateClientRequestId_(value) {
  const requestId = String(value || "").trim();
  if (!/^[A-Za-z0-9_-]{12,100}$/.test(requestId)) {
    throw apiError_("INVALID_ID", "Invalid clientRequestId.");
  }
  return requestId;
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
  if (!expectedUpdatedAt) {
    throw apiError_("ORDER_VERSION_REQUIRED", "Order version is required.");
  }
  if (current.updatedAt && String(current.updatedAt) !== String(expectedUpdatedAt)) {
    throw apiError_("ORDER_CONFLICT", "Order was updated by another device. Reload before saving.");
  }
}

function assertPaymentVersion_(current, expectedUpdatedAt) {
  if (!expectedUpdatedAt) {
    throw apiError_("PAYMENT_VERSION_REQUIRED", "Order version is required before recording payment.");
  }
  if (current.updatedAt && String(current.updatedAt) !== String(expectedUpdatedAt)) {
    throw apiError_("ORDER_CONFLICT", "Order was updated by another device. Reload before recording payment.");
  }
}

function assertEntityVersion_(current, expectedUpdatedAt, requiredCode, conflictCode) {
  if (!expectedUpdatedAt) throw apiError_(requiredCode, "Entity version is required.");
  if (current.updatedAt && String(current.updatedAt) !== String(expectedUpdatedAt)) {
    throw apiError_(conflictCode, "Pork receipt was updated by another device. Reload before saving.");
  }
}

function apiError_(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function getPublicErrorMessage_(error) {
  const publicCodes = {
    UNKNOWN_ACTION: true,
    UNAUTHORIZED: true,
    FORBIDDEN: true,
    SERVER_NOT_CONFIGURED: true,
    INVALID_CREDENTIALS: true,
    INVALID_ORDER: true,
    INVALID_ITEMS: true,
    INVALID_SELLER: true,
    INVALID_CUSTOM_PRODUCTS: true,
    INVALID_ID: true,
    INVALID_ENUM: true,
    INVALID_NUMBER: true,
    REQUIRED_FIELD: true,
    TEXT_TOO_LONG: true,
    INVALID_PIN: true,
    SELLER_NOT_FOUND: true,
    SELLER_NAME_EXISTS: true,
    CANNOT_MODIFY_SELF: true,
    LAST_ADMIN_REQUIRED: true,
    ORDER_CONFLICT: true,
    CREATE_REQUEST_CONFLICT: true,
    ORDER_NOT_FOUND: true,
    PRODUCT_NOT_FOUND: true,
    PRODUCT_NAME_EXISTS: true,
    CUSTOMER_NOT_FOUND: true,
    ORDER_VERSION_REQUIRED: true,
    PAYMENT_VERSION_REQUIRED: true,
    PAYMENT_REQUEST_CONFLICT: true,
    PAYMENT_CONTROLLED_BY_MERGED_BILL: true,
    PAYMENT_STATUS_DERIVED: true,
    PAYMENT_DATA_CONFLICT: true,
    ORDER_TOTAL_BELOW_APPLIED_PAYMENT: true,
    ORDER_HAS_PAYMENTS: true,
    INVALID_RECEIPT: true,
    INVALID_MONTH: true,
    INVALID_DASHBOARD_RANGE: true,
    INVALID_DATE: true,
    RECEIPT_CONFLICT: true,
    RECEIPT_NOT_FOUND: true,
    RECEIPT_VERSION_REQUIRED: true,
    SCHEMA_MIGRATION_REQUIRED: true,
    MERGED_BILL_PAID_LOCKED: true,
    MERGED_BILL_PAYMENT_CONTROLLED: true,
    MERGED_BILL_SOURCE_STATUS_CONTROLLED: true,
    MERGED_BILL_STATUS_UNCHANGED: true,
    MERGED_BILL_DATA_CONFLICT: true,
    MERGE_SOURCE_NOT_FOUND: true,
    MERGE_CUSTOMER_MISMATCH: true,
  };
  return publicCodes[error.code] ? String(error.message || "Request failed.") : "Request failed.";
}

function sanitizeAuditCell_(value, maxLength) {
  let text = String(value ?? "").trim();
  const limit = Math.max(1, Number(maxLength || 160));
  if (text.length > limit) text = text.slice(0, limit);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return text;
}

function audit_(action, ok, entityType, entityId, code, actorId) {
  try {
    withScriptLock_(() => {
      const spreadsheet = getSpreadsheet_();
      let sheet = spreadsheet.getSheetByName("AuditLog");
      if (!sheet) {
        sheet = spreadsheet.insertSheet("AuditLog");
        getRequestContext_().sheets.AuditLog = sheet;
      }
      ensureSheetHeaders_("AuditLog", sheet);
      sheet.getRange(sheet.getLastRow() + 1, 1, 1, SHEETS.AuditLog.length).setValues([[
        new Date().toISOString(),
        sanitizeAuditCell_(action, MAX_ACTION_LENGTH),
        Boolean(ok),
        sanitizeAuditCell_(entityType, 80),
        sanitizeAuditCell_(entityId, 120),
        sanitizeAuditCell_(code, 80),
        sanitizeAuditCell_(actorId || "", 120),
      ]]);
      invalidateSheetCache_("AuditLog");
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

function resetRequestContext_() {
  REQUEST_CONTEXT = {
    spreadsheet: null,
    sheets: {},
    values: {},
    objects: {},
    headers: {},
  };
}

function getRequestContext_() {
  if (!REQUEST_CONTEXT) resetRequestContext_();
  return REQUEST_CONTEXT;
}

function getSpreadsheet_() {
  const context = getRequestContext_();
  if (!context.spreadsheet) {
    const configuredId = String(
      PropertiesService.getScriptProperties().getProperty(SPREADSHEET_ID_PROPERTY) || ""
    ).trim();
    context.spreadsheet = SpreadsheetApp.openById(configuredId || SPREADSHEET_ID);
  }
  return context.spreadsheet;
}

function getSheet_(sheetName) {
  const context = getRequestContext_();
  if (!context.sheets[sheetName]) {
    context.sheets[sheetName] = getSheetFromSpreadsheet_(getSpreadsheet_(), sheetName);
  }
  return context.sheets[sheetName];
}

function readSheetValues_(sheetName, providedSheet) {
  const context = getRequestContext_();
  if (!Object.prototype.hasOwnProperty.call(context.values, sheetName)) {
    const sheet = providedSheet || getSheet_(sheetName);
    context.values[sheetName] = sheet.getDataRange().getValues();
  }
  return context.values[sheetName];
}

function invalidateSheetCache_(sheetName) {
  const context = getRequestContext_();
  delete context.values[sheetName];
  delete context.objects[sheetName];
}

function getSheetFromSpreadsheet_(spreadsheet, sheetName) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) throw new Error(`Missing sheet: ${sheetName}. Run setupDatabase first.`);
  return sheet;
}

function ensureSheetHeaders_(sheetName, sheet) {
  const context = getRequestContext_();
  const cacheHeaders = context.sheets[sheetName] === sheet;
  if (cacheHeaders && context.headers[sheetName]) return;
  const expectedHeaders = SHEETS[sheetName];
  if (!expectedHeaders) throw new Error(`Unknown sheet: ${sheetName}`);

  if (sheet.getLastRow() === 0) {
    writeSheetData_(sheet, expectedHeaders, []);
    invalidateSheetCache_(sheetName);
    if (cacheHeaders) context.headers[sheetName] = true;
    return;
  }

  const headerWidth = Math.max(sheet.getLastColumn(), expectedHeaders.length);
  const currentHeaders = readNormalizedHeaders_(sheet, headerWidth);

  if (sheetName === "Orders" || sheetName === "MergedBillLines" || sheetName === "OrderPayments") {
    if (headersExactlyMatch_(currentHeaders, expectedHeaders)) {
      if (cacheHeaders) context.headers[sheetName] = true;
      return;
    }
    const legacyHeaders = sheetName === "Orders"
      ? expectedHeaders.slice(0, -3)
      : (sheetName === "MergedBillLines" ? expectedHeaders.slice(0, -1) : []);
    if (legacyHeaders.length > 0 && headersExactlyMatch_(currentHeaders, legacyHeaders)) {
      throw apiError_(
        "SCHEMA_MIGRATION_REQUIRED",
        "Order payment schema migration is required before this request can be completed."
      );
    }
    throw apiError_("SCHEMA_MISMATCH", `${sheetName} headers do not match the expected schema.`);
  }

  if (sheetName === "Customers") {
    if (headersExactlyMatch_(currentHeaders, expectedHeaders)) {
      if (cacheHeaders) context.headers[sheetName] = true;
      return;
    }

    const legacyHeaders = expectedHeaders.slice(0, -1);
    if (headersExactlyMatch_(currentHeaders, legacyHeaders)) {
      throw apiError_(
        "SCHEMA_MIGRATION_REQUIRED",
        "Customers schema migration is required before this request can be completed."
      );
    }
    throw apiError_("SCHEMA_MISMATCH", "Customers headers do not match the expected schema.");
  }

  const alreadyAligned =
    currentHeaders.length >= expectedHeaders.length &&
    expectedHeaders.every((header, index) => currentHeaders[index] === header);

  if (alreadyAligned) {
    if (cacheHeaders) context.headers[sheetName] = true;
    return;
  }

  alignSheetSchema_(sheetName, sheet);
  invalidateSheetCache_(sheetName);
  if (cacheHeaders) context.headers[sheetName] = true;
}

function readNormalizedHeaders_(sheet, width) {
  const headers = sheet.getRange(1, 1, 1, Math.max(1, width)).getValues()[0]
    .map((header) => String(header || "").trim());
  while (headers.length > 0 && !headers[headers.length - 1]) headers.pop();
  return headers;
}

function headersExactlyMatch_(currentHeaders, expectedHeaders) {
  return currentHeaders.length === expectedHeaders.length &&
    expectedHeaders.every((header, index) => currentHeaders[index] === header);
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
  if (header === "savedCustomProducts") return "[]";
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
