import React, { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  Store,
  UserRound,
  ArrowLeft,
  ArrowRight,
  Search,
  Plus,
  ReceiptText,
  Trash2,
  Pencil,
  Calculator,
  PackageCheck,
  ClipboardList,
  BarChart3,
  Settings,
  Printer,
  FileText,
  CheckCircle2,
  Truck,
  Copy,
  Save,
  CalendarDays,
  XCircle,
  Menu,
  X,
  ShoppingBasket,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AppShell,
  CardBlock,
  InfoBox,
  PageTitle,
} from "@/components/pos/common";
import DashboardPage from "@/features/dashboard/DashboardPage";
import LoginPage from "@/features/auth/LoginPage";
import CheckoutPage from "@/features/checkout/CheckoutPage";
import PricesPage from "@/features/prices/PricesPage";
import {
  buildCalendarDays,
  buildDashboardTrendData,
  buildDefaultCustomPrices,
  buildDraftPrices,
  calculateOrderLine,
  formatDateKey,
  formatInputNumber,
  formatReceiptDate,
  formatThaiDate,
  formatThaiMonth,
  getNextEntityId,
  getNextOrderId,
  getOrderDateKey,
  getOrderLineDrivers,
  getOrdersKg,
  getReceiptTotals,
  makeDateWithCurrentTime,
  normalizeCustomers,
  normalizeOrders,
  normalizeProfileName,
  normalizeSellers,
  parseSavedProductIds,
  serializeProfileCustomPrices,
  serializeSavedProductIds,
  shiftMonth,
  uniqueById,
} from "@/domain/pos";
import {
  createOrder as createSheetOrder,
  deleteCustomer as deleteSheetCustomer,
  deleteSeller as deleteSheetSeller,
  getAuthState,
  getInitialData,
  isGoogleSheetsConfigured,
  loginSeller as authenticateSeller,
  logoutSeller as endSellerSession,
  updateOrder as updateSheetOrder,
  updateOrderStatus as updateSheetOrderStatus,
  updateProductPrice as updateSheetProductPrice,
  upsertCustomer as upsertSheetCustomer,
  upsertSeller as upsertSheetSeller,
} from "@/services/googleSheetsApi";

const LEGACY_SHEETS_CACHE_KEY = "pork-pos-google-sheets-cache-v5";
const HERO_SLIDES = [
  { src: "/hero-pork-belly-new.jpg", alt: "หมูสามชั้นสด", position: "center 52%" },
  { src: "/hero-pork-loin-new.webp", alt: "สันนอกหมูสด", position: "center 50%" },
  { src: "/hero-pork-cuts-new.jpg", alt: "เนื้อหมูตัดชิ้นสด", position: "center 48%" },
  { src: "/hero-pork-ribs-new.jpg", alt: "ซี่โครงหมูสด", position: "center 52%" },
];

const PDF_EXPORT_MAX_CANVAS_PIXELS = 18_000_000;
const PDF_PAGE_OVERFLOW_TOLERANCE_MM = 1;
const PDF_EXPORT_STAGE_MESSAGES = {
  "PDF-01": "ข้อมูลบิลไม่พร้อม",
  "PDF-02": "ไม่พบพื้นที่บิลสำหรับสร้าง PDF",
  "PDF-03": "ฟอนต์หรือรูปภาพในบิลยังไม่พร้อม",
  "PDF-04": "จับภาพบิลไม่สำเร็จ",
  "PDF-05": "แปลงภาพบิลไม่สำเร็จ",
  "PDF-06": "สร้างหรือดาวน์โหลดไฟล์ PDF ไม่สำเร็จ",
};

function nextBrowserPaint() {
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
}

function makeReceiptPdfError(code, message, cause) {
  const error = new Error(message || PDF_EXPORT_STAGE_MESSAGES[code] || "สร้าง PDF ไม่สำเร็จ");
  error.pdfCode = code;
  if (cause) error.cause = cause;
  return error;
}

function formatReceiptPdfError(error, fallbackCode) {
  const code = error?.pdfCode || fallbackCode || "PDF-06";
  const fallbackMessage = PDF_EXPORT_STAGE_MESSAGES[code] || "สร้าง PDF ไม่สำเร็จ";
  let message = "";

  if (typeof error === "string") {
    message = error;
  } else if (error?.message) {
    message = error.message;
  } else if (error != null) {
    try {
      message = JSON.stringify(error);
    } catch {
      message = String(error);
    }
  }

  return `[${code}] ${message || fallbackMessage}`;
}

async function waitForReceiptFonts(timeoutMs = 5000) {
  if (!document.fonts?.ready) return true;

  let timedOut = false;
  await Promise.race([
    document.fonts.ready,
    new Promise((resolve) => {
      window.setTimeout(() => {
        timedOut = true;
        resolve();
      }, timeoutMs);
    }),
  ]);

  return !timedOut;
}

async function waitForReceiptImages(rootElement) {
  const images = Array.from(rootElement.querySelectorAll("img"));
  await Promise.all(
    images.map(async (image) => {
      if (image.complete && image.naturalWidth > 0) return;

      if (typeof image.decode === "function") {
        try {
          await image.decode();
          return;
        } catch {
          // Fall through to the load/error events for browsers with partial decode support.
        }
      }

      await new Promise((resolve) => {
        image.addEventListener("load", resolve, { once: true });
        image.addEventListener("error", resolve, { once: true });
      });
    })
  );
}

function sanitizePdfFileName(value) {
  const safeName = String(value || "receipt")
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-")
    .replace(/\.+$/g, "");
  return `${safeName || "receipt"}.pdf`;
}

function downloadPdfBlob(blob, fileName) {
  if (!(blob instanceof Blob) || blob.size === 0) {
    throw makeReceiptPdfError("PDF-06", "ไฟล์ PDF ที่สร้างได้ไม่มีข้อมูล");
  }

  const objectUrl = URL.createObjectURL(blob);
  const downloadLink = document.createElement("a");
  downloadLink.href = objectUrl;
  downloadLink.download = fileName;
  downloadLink.rel = "noopener";
  document.body.appendChild(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
}

export default function PorkPOSFrontend() {
  const GENERAL_CUSTOMER_ID = "GENERAL_CUSTOMER";
  const generalCustomer = {
    id: GENERAL_CUSTOMER_ID,
    name: "ลูกค้าทั่วไป",
    address: "",
    note: "ใช้ราคากลาง และเริ่มบิลว่าง",
    customPrices: {},
    savedProductIds: [],
    systemProfile: true,
  };

  const defaultSellers = [
    { id: "S003", name: "Admin", role: "Admin", todayOrders: 0 },
  ];

  const defaultCustomers = [
    {
      id: "C001",
      name: "คุณแดง",
      address: "ตลาดเช้า ซอย 4",
      customPrices: {},
      savedProductIds: [],
      note: "ส่งช่วงเย็น",
    },
    {
      id: "C002",
      name: "ร้านป้าอร",
      address: "ร้านอาหารปากซอย",
      customPrices: {},
      savedProductIds: [],
      note: "รับทุกวันจันทร์",
    },
    {
      id: "C003",
      name: "คุณบอย",
      address: "หมู่บ้านสวนดี",
      customPrices: {},
      savedProductIds: [],
      note: "ชอบหมูบด",
    },
  ];

  const priceCategories = [
    { id: "primary", label: "ชิ้นส่วนหลัก", imageKey: "loin", image: "/category-images/primary.jpg", description: "เนื้อหลัก ยอดขายประจำ", items: ["อะไหล่", "เล้ง", "ซี่โครง", "ซี่โครงอ่อน", "สันนอก", "สันใน", "สันคอ", "สามชั้น", "สะโพกชายสัน", "คอหมู"] },
    { id: "bone-skin", label: "ขา/กระดูก/หนัง", imageKey: "leg", image: "/category-images/bone-skin.jpg", description: "ขา หนัง มัน กระดูก", items: ["กระดูกอ่อน/แก้ว", "มัน", "ขาเลาะ", "ขาหน้า", "ขาหลัง", "คากิ", "คาจัก", "หนังสด", "หนังเผา", "น้ำมันแห"] },
    { id: "cut-minced", label: "บด/หั่น", imageKey: "minced", image: "/category-images/cut-minced.jpg", description: "บด หั่น และแต่งชิ้น", items: ["บดหยาบ", "บดละเอียด", "หั่นหน้า", "หั่นสะโพก", "บะแซะ"] },
    { id: "trim", label: "ลูก/เศษแต่ง", imageKey: "belly", image: "/category-images/trim.jpg", description: "ลูกสินค้าและเศษแต่ง", items: ["ลูกๆสามชั้น", "ลูกๆเนื้อขา", "ลูกสันใน"] },
    { id: "offal", label: "เครื่องใน", imageKey: "ribs", image: "/category-images/offal.jpg", description: "เครื่องในสดและลวก", items: ["ไส้อ่อน", "ตับ", "แก้ม", "ลิ้น", "หัวใจ", "กะเพาะสด", "กะเพาะลวก", "เซี่ยงจี๊", "หัวไส้"] },
    { id: "processed", label: "แปรรูป", imageKey: "minced", image: "/category-images/processed.jpg", description: "พร้อมปรุงและแปรรูป", items: ["หมูหมัก", "หมูเด้ง", "ลูกชิ้น", "กุนเชียง"] },
    { id: "shabu-grill", label: "ชาบู/ปิ้งย่าง", imageKey: "neck", image: "/category-images/shabu-grill.jpg", description: "ถาด ชาบู ปิ้งย่าง", items: ["สันคอชาบูถาดใหญ่", "สามชั้นชาบูถาดใหญ่", "สันนอกชาบูถาดใหญ่", "สามชั้นปิ้งย่าง", "สันคอปิ้งย่าง", "สันคอชาบูถาดเล็ก", "สามชั้นชาบูถาดเล็ก"] },
    { id: "addon", label: "ของเสริม", imageKey: "belly", image: "/category-images/addon.jpg", description: "สินค้าเสริมในออเดอร์", items: ["นารูโตะ", "เบค่อน", "เต้าหู้ชีส"] },
  ];

  const productImageByName = {
    "อะไหล่": "/product-images/primary/spare-parts.webp",
    "เล้ง": "/product-images/primary/pork-bones.webp",
    "ซี่โครง": "/product-images/primary/ribs.webp",
    "ซี่โครงอ่อน": "/product-images/primary/soft-ribs.webp",
    "สันนอก": "/product-images/primary/loin.webp",
    "สันใน": "/product-images/primary/tenderloin.webp",
    "สันคอ": "/product-images/primary/neck.webp",
    "สามชั้น": "/product-images/primary/belly.webp",
    "สะโพกชายสัน": "/product-images/primary/leg-loin.webp",
    "คอหมู": "/product-images/primary/pork-collar.webp",
    "กระดูกอ่อน/แก้ว": "/product-images/bone-skin/soft-cartilage.webp",
    "มัน": "/product-images/bone-skin/pork-fat.webp",
    "ขาเลาะ": "/product-images/bone-skin/boneless-leg.webp",
    "ขาหน้า": "/product-images/bone-skin/front-leg.webp",
    "ขาหลัง": "/product-images/bone-skin/hind-leg.webp",
    "คากิ": "/product-images/bone-skin/trotters.webp",
    "คาจัก": "/product-images/bone-skin/hock.webp",
    "หนังสด": "/product-images/bone-skin/fresh-skin.webp",
    "หนังเผา": "/product-images/bone-skin/roasted-skin.webp",
    "น้ำมันแห": "/product-images/bone-skin/caul-fat.webp",
    "บดหยาบ": "/product-images/cut-minced/coarse-minced.webp",
    "บดละเอียด": "/product-images/cut-minced/fine-minced.webp",
    "หั่นหน้า": "/product-images/cut-minced/front-sliced.webp",
    "หั่นสะโพก": "/product-images/cut-minced/leg-sliced.webp",
    "บะแซะ": "/product-images/cut-minced/basae.webp",
    "ลูกๆสามชั้น": "/product-images/trim/belly-cubes.webp",
    "ลูกๆเนื้อขา": "/product-images/trim/leg-cubes.webp",
    "ลูกสันใน": "/product-images/trim/tenderloin-cuts.webp",
    "ไส้อ่อน": "/product-images/offal/small-intestine.webp",
    "ตับ": "/product-images/offal/liver.webp",
    "แก้ม": "/product-images/offal/cheek.webp",
    "ลิ้น": "/product-images/offal/tongue.webp",
    "หัวใจ": "/product-images/offal/heart.webp",
    "กะเพาะสด": "/product-images/offal/fresh-stomach.webp",
    "กะเพาะลวก": "/product-images/offal/boiled-stomach.webp",
    "เซี่ยงจี๊": "/product-images/offal/kidney.webp",
    "หัวไส้": "/product-images/offal/intestine-head.webp",
    "หมูหมัก": "/product-images/processed/marinated-pork.webp",
    "หมูเด้ง": "/product-images/processed/pork-paste.webp",
    "ลูกชิ้น": "/product-images/processed/meatballs.webp",
    "กุนเชียง": "/product-images/processed/chinese-sausage.webp",
    "สันคอชาบูถาดใหญ่": "/product-images/shabu-grill/neck-shabu-large.webp",
    "สามชั้นชาบูถาดใหญ่": "/product-images/shabu-grill/belly-shabu-large.webp",
    "สันนอกชาบูถาดใหญ่": "/product-images/shabu-grill/loin-shabu-large.webp",
    "สามชั้นปิ้งย่าง": "/product-images/shabu-grill/belly-grill.webp",
    "สันคอปิ้งย่าง": "/product-images/shabu-grill/neck-grill.webp",
    "สันคอชาบูถาดเล็ก": "/product-images/shabu-grill/neck-shabu-small.webp",
    "สามชั้นชาบูถาดเล็ก": "/product-images/shabu-grill/belly-shabu-small.webp",
    "นารูโตะ": "/product-images/addon/naruto.webp",
    "เบค่อน": "/product-images/addon/bacon.webp",
    "เต้าหู้ชีส": "/product-images/addon/cheese-tofu.webp",
  };

  function getProductImageUrl(name = "") {
    return productImageByName[String(name)] || "";
  }

  const legacyProductIds = {
    "สามชั้น": "P001",
    "สันคอ": "P002",
    "บดหยาบ": "P003",
    "ซี่โครง": "P004",
    "สันนอก": "P005",
    "สะโพกชายสัน": "P006",
  };
  const legacyProductPrices = {
    "สามชั้น": 180,
    "สันคอ": 165,
    "บดหยาบ": 150,
    "ซี่โครง": 140,
    "สันนอก": 155,
    "สะโพกชายสัน": 145,
  };

  function getProductImageKey(name = "", categoryId = "", fallback = "belly") {
    const productName = String(name);
    const category = String(categoryId);
    const matchRules = [
      { key: "sausage", words: ["กุนเชียง"] },
      { key: "bacon", words: ["เบค่อน"] },
      { key: "tofu", words: ["เต้าหู้"] },
      { key: "naruto", words: ["นารูโตะ"] },
      { key: "meatball", words: ["ลูกชิ้น"] },
      { key: "processed", words: ["หมูเด้ง"] },
      { key: "marinated", words: ["หมูหมัก"] },
      { key: "shabu", words: ["ชาบู"] },
      { key: "grill", words: ["ปิ้งย่าง"] },
      { key: "belly", words: ["สามชั้น"] },
      { key: "ribs", words: ["ซี่โครง"] },
      { key: "bone", words: ["เล้ง", "กระดูก", "อะไหล่"] },
      { key: "leg", words: ["ขา", "คากิ", "คาจัก"] },
      { key: "skin", words: ["หนัง"] },
      { key: "fat", words: ["มัน"] },
      { key: "minced", words: ["บด"] },
      { key: "cuts", words: ["หั่น", "บะแซะ"] },
      { key: "liver", words: ["ตับ", "เซี่ยงจี๊"] },
      { key: "intestine", words: ["ไส้"] },
      { key: "stomach", words: ["กะเพาะ"] },
      { key: "offal", words: ["แก้ม", "ลิ้น", "หัวใจ"] },
      { key: "neck", words: ["สันคอ", "คอหมู"] },
      { key: "tenderloin", words: ["สันใน"] },
      { key: "leg", words: ["สะโพก"] },
      { key: "loin", words: ["สันนอก"] },
    ];
    const matched = matchRules.find((rule) => rule.words.some((word) => productName.includes(word)));
    if (matched) return matched.key;

    const categoryFallbacks = {
      primary: "loin",
      "bone-skin": "bone",
      "cut-minced": "cuts",
      trim: "cuts",
      offal: "offal",
      processed: "processed",
      "shabu-grill": "shabu",
      addon: "processed",
    };
    return categoryFallbacks[category] || fallback || "belly";
  }

  const defaultProducts = (() => {
    const usedIds = new Set(Object.values(legacyProductIds));
    let nextNumber = 1;
    const nextId = () => {
      while (usedIds.has(`P${String(nextNumber).padStart(3, "0")}`)) nextNumber += 1;
      const id = `P${String(nextNumber).padStart(3, "0")}`;
      usedIds.add(id);
      nextNumber += 1;
      return id;
    };

    return priceCategories.flatMap((category) =>
      category.items.map((name) => ({
        id: legacyProductIds[name] || nextId(),
        name,
        price: legacyProductPrices[name] || 0,
        imageKey: getProductImageKey(name, category.id, category.imageKey),
        imageUrl: getProductImageUrl(name),
        category: category.id,
      }))
    );
  })();

  const productCatalogById = new Map(defaultProducts.map((product) => [product.id, product]));
  const productCategoryByName = defaultProducts.reduce((record, product) => {
    record[product.name] = product.category;
    return record;
  }, {});

  const [sellers, setSellers] = useState(defaultSellers);
  const [page, setPage] = useState("login");
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState("S001");
  const [pin, setPin] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [authSession, setAuthSession] = useState(null);
  const [showAddSellerModal, setShowAddSellerModal] = useState(false);
  const [showEditSellerModal, setShowEditSellerModal] = useState(false);
  const [editingSellerId, setEditingSellerId] = useState(null);
  const [newSellerName, setNewSellerName] = useState("");
  const [newSellerPin, setNewSellerPin] = useState("");
  const [customers, setCustomers] = useState(defaultCustomers);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [showEditCustomerModal, setShowEditCustomerModal] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerNote, setNewCustomerNote] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(GENERAL_CUSTOMER_ID);
  const [customerSearch, setCustomerSearch] = useState("");
  const [products, setProducts] = useState(defaultProducts);
  const [selectedSellCategory, setSelectedSellCategory] = useState("primary");
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [orderLineItems, setOrderLineItems] = useState({});
  const [autoUpdateCustomerProfile, setAutoUpdateCustomerProfile] = useState(false);
  const [customerProfileDirty, setCustomerProfileDirty] = useState(false);
  const [customerProfileSaving, setCustomerProfileSaving] = useState(false);
  const [customerProfileSyncError, setCustomerProfileSyncError] = useState("");
  const [selectedPriceCategory, setSelectedPriceCategory] = useState(null);
  const [priceSearch, setPriceSearch] = useState("");
  const [draftPrices, setDraftPrices] = useState(() => {
    const initial = {};
    defaultProducts.forEach((product) => {
      initial[product.id] = String(product.price);
    });
    return initial;
  });
  const [paymentStatus, setPaymentStatus] = useState("paid");
  const [deliveryStatus, setDeliveryStatus] = useState("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [checkoutDate, setCheckoutDate] = useState(() => formatDateKey(new Date()));
  const [orders, setOrders] = useState([]);
  const [selectedViewOrderId, setSelectedViewOrderId] = useState(null);
  const [orderFilter, setOrderFilter] = useState("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [selectedOrderDate, setSelectedOrderDate] = useState(() => formatDateKey(new Date()));
  const [dashboardRange, setDashboardRange] = useState("daily");
  const sheetsEnabled = isGoogleSheetsConfigured();
  const didLoadSheets = useRef(false);
  const receiptRef = useRef(null);
  const [receiptSnapshot, setReceiptSnapshot] = useState(null);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [receiptError, setReceiptError] = useState("");
  const receiptBusyRef = useRef(false);
  const saveOrderBusyRef = useRef(false);
  const customerProfileSyncTimerRef = useRef(null);
  const customerProfileSyncSeqRef = useRef(0);
  const userChangedOrderLinesRef = useRef(false);
  const [saveOrderBusy, setSaveOrderBusy] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [syncStatus, setSyncStatus] = useState({
    enabled: sheetsEnabled,
    loading: false,
    error: "",
    lastSyncedAt: "",
  });

  useEffect(() => {
    if (!receiptError) return undefined;

    const timeoutId = window.setTimeout(() => {
      setReceiptError("");
    }, 4500);

    return () => window.clearTimeout(timeoutId);
  }, [receiptError]);

  useEffect(() => {
    if (page !== "login") return undefined;

    const intervalId = window.setInterval(() => {
      setHeroSlideIndex((current) => (current + 1) % HERO_SLIDES.length);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [page, heroSlideIndex]);

  useEffect(() => {
    if (!sheetsEnabled || didLoadSheets.current) return;
    didLoadSheets.current = true;

    try {
      window.localStorage.removeItem(LEGACY_SHEETS_CACHE_KEY);
    } catch {
      // Removing the legacy sensitive cache must not block sign-in.
    }

    setSyncStatus((current) => ({ ...current, loading: true, error: "" }));

    getAuthState()
      .then(async (data) => {
        applyLoginSellers(data.sellers);
        if (!data.session) return;

        setAuthSession(data.session);
        setSelectedSeller(data.session.sellerId);
        const initialData = await getInitialData();
        applyInitialData(initialData);
        setPage("sell");
        markSynced();
      })
      .catch((error) => markSyncError(error))
      .finally(() => {
        setSyncStatus((current) => ({ ...current, loading: false }));
      });
  }, [sheetsEnabled]);

  const allCustomers = useMemo(
    () => [
      generalCustomer,
      ...customers.filter((customer) => customer.id !== GENERAL_CUSTOMER_ID),
    ],
    [customers]
  );
  const activeSeller = sellers.find((seller) => seller.id === selectedSeller) || sellers[0];
  const activeCustomer = allCustomers.find((customer) => customer.id === selectedCustomer) || generalCustomer;

  const effectiveProducts = useMemo(() => {
    const customPrices = activeCustomer.customPrices || {};
    return products.map((product) => {
      const customPrice = Number(customPrices[product.id] || 0);
      const price = customPrice > 0 ? customPrice : product.price;
      return {
        ...product,
        basePrice: product.price,
        price,
        hasCustomPrice: customPrice > 0 && customPrice !== product.price,
      };
    });
  }, [activeCustomer, products]);

  const selectedOrderProducts = effectiveProducts.filter((product) => orderLineItems[product.id]);
  const selectedProducts = selectedOrderProducts
    .map((product) => ({
      ...product,
      ...calculateOrderLine(orderLineItems[product.id], product.price),
    }))
    .filter((product) => product.amount > 0 && product.weight > 0 && product.price > 0);
  const selectedCustomerCanSaveProfile =
    Boolean(activeCustomer?.id) &&
    activeCustomer.id !== GENERAL_CUSTOMER_ID &&
    !activeCustomer.systemProfile;
  const canAutoUpdateCustomerProfile = selectedCustomerCanSaveProfile && autoUpdateCustomerProfile;
  const customerProfileSyncMessage = !selectedCustomerCanSaveProfile
    ? "เลือกโปรไฟล์ลูกค้าเพื่อจำรายการ"
    : !autoUpdateCustomerProfile
      ? "ปิดการจำรายการ"
      : customerProfileSaving
        ? "กำลังบันทึก..."
        : customerProfileSyncError
          ? customerProfileSyncError
          : customerProfileDirty
            ? "มีการเปลี่ยนแปลง"
            : "บันทึกแล้ว";
  const customerProfileSyncTone = customerProfileSyncError
    ? "text-[#B94A43]"
    : customerProfileSaving
      ? "text-[#2563EB]"
      : customerProfileDirty
        ? "text-[#F59E0B]"
        : "text-[#16A34A]";
  const normalizedProductSearch = productSearch.trim().toLowerCase();
  const visibleSellProducts = effectiveProducts.filter((product) => {
    if (normalizedProductSearch) {
      return String(product.name || "").toLowerCase().includes(normalizedProductSearch);
    }
    return product.category === selectedSellCategory;
  });

  useEffect(() => {
    if (!canAutoUpdateCustomerProfile || !customerProfileDirty || !userChangedOrderLinesRef.current) return undefined;

    if (customerProfileSyncTimerRef.current) {
      window.clearTimeout(customerProfileSyncTimerRef.current);
    }

    const linesSnapshot = orderLineItems;
    customerProfileSyncTimerRef.current = window.setTimeout(() => {
      persistCustomerProfileFromLines(linesSnapshot);
    }, 1200);

    return () => {
      if (customerProfileSyncTimerRef.current) {
        window.clearTimeout(customerProfileSyncTimerRef.current);
        customerProfileSyncTimerRef.current = null;
      }
    };
  }, [canAutoUpdateCustomerProfile, customerProfileDirty, orderLineItems, selectedCustomer]);

  const subtotal = selectedProducts.reduce((sum, product) => sum + product.amount, 0);
  const netTotal = Math.floor(subtotal);
  const roundingAmount = subtotal - netTotal;

  const statusStyle = {
    paid: "bg-[#ECFDF5] text-[#16A34A]",
    unpaid: "bg-[#F8ECEB] text-[#B94A43]",
    pickup: "bg-[#EFF6FF] text-[#3B82F6]",
    pending: "bg-[#FFFBEB] text-[#F59E0B]",
    delivered: "bg-[#ECFDF5] text-[#16A34A]",
    completed: "bg-[#ECFDF5] text-[#16A34A]",
    active: "bg-[#FFFBEB] text-[#F59E0B]",
    cancelled: "bg-[#F3F4F6] text-[#6B7280]",
  };

  const statusLabel = {
    paid: "จ่ายแล้ว",
    unpaid: "ยังไม่จ่าย",
    pickup: "รับเอง",
    pending: "รอจัดส่ง",
    delivered: "ส่งแล้ว",
    completed: "สำเร็จแล้ว",
    active: "ต้องดำเนินการ",
    cancelled: "ยกเลิก",
  };

  const appTheme = {
    primary: "#96342F",
    primaryDark: "#742622",
    soft: "#F8ECEB",
    softer: "#EFD4D1",
    text: "#742622",
    label: "ขาประจำ / Regular",
  };

  const canManagePrices = ["Manager", "Admin"].includes(authSession?.role);
  const canDeleteCustomers = ["Manager", "Admin"].includes(authSession?.role);
  const navItems = [
    { id: "sell", label: "ขายใหม่", icon: ShoppingBasket },
    { id: "orders", label: "ติดตามบิล", icon: ClipboardList },
    ...(canManagePrices ? [{ id: "prices", label: "ตั้งราคา", icon: Settings }] : []),
    { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  ];

  useEffect(() => {
    if (page === "prices" && authSession && !canManagePrices) setPage("sell");
  }, [page, authSession, canManagePrices]);

  const filteredCustomers = allCustomers.filter((customer) => {
    const query = customerSearch.toLowerCase();
    return (
      String(customer.name || "").toLowerCase().includes(query) ||
      String(customer.address || "").toLowerCase().includes(query) ||
      String(customer.note || "").toLowerCase().includes(query)
    );
  });

  const orderDateSummary = useMemo(() => {
    return orders.reduce((summary, order) => {
      const dateKey = getOrderDateKey(order);
      const current = summary[dateKey] || {
        count: 0,
        total: 0,
        unpaid: 0,
        pending: 0,
      };

      summary[dateKey] = {
        count: current.count + 1,
        total: current.total + Number(order.total || 0),
        unpaid: current.unpaid + (order.paymentStatus === "unpaid" ? 1 : 0),
        pending: current.pending + (order.deliveryStatus === "pending" ? 1 : 0),
      };

      return summary;
    }, {});
  }, [orders]);

  const calendarDays = useMemo(() => buildCalendarDays(selectedOrderDate, orderDateSummary), [orderDateSummary, selectedOrderDate]);
  const selectedDayOrders = orders.filter((order) => getOrderDateKey(order) === selectedOrderDate);
  const selectedDaySummary = orderDateSummary[selectedOrderDate] || {
    count: 0,
    total: 0,
    unpaid: 0,
    pending: 0,
  };

  const filteredOrders = selectedDayOrders.filter((order) => {
    const query = orderSearch.toLowerCase();
    const matchesSearch =
      order.orderId.toLowerCase().includes(query) ||
      order.customerName.toLowerCase().includes(query) ||
      order.seller.toLowerCase().includes(query);

    if (!matchesSearch) return false;
    if (orderFilter === "all") return true;
    if (orderFilter === "needs_action") return order.orderStatus === "active";
    if (orderFilter === "completed") return order.orderStatus === "completed";
    if (orderFilter === "unpaid") return order.paymentStatus === "unpaid";
    if (orderFilter === "pending") return order.deliveryStatus === "pending";
    if (orderFilter === "pickup") return order.deliveryStatus === "pickup";
    if (orderFilter === "delivered") return order.deliveryStatus === "delivered";
    if (orderFilter === "cancelled") return order.orderStatus === "cancelled";
    return true;
  });

  const dashboard = {
    totalSales: orders.reduce((sum, order) => sum + order.total, 0),
    paidTotal: orders.filter((order) => order.paymentStatus === "paid").reduce((sum, order) => sum + order.total, 0),
    unpaidTotal: orders.filter((order) => order.paymentStatus === "unpaid").reduce((sum, order) => sum + order.total, 0),
    pendingCount: orders.filter((order) => order.deliveryStatus === "pending").length,
    completedCount: orders.filter((order) => order.orderStatus === "completed").length,
  };

  const sellerSalesData = sellers.map((seller) => {
    const sellerOrders = orders.filter((order) => order.seller === seller.name);
    return {
      label: seller.name,
      value: sellerOrders.reduce((sum, order) => sum + order.total, 0),
      count: sellerOrders.length,
    };
  });

  const paymentChartData = [
    { label: "จ่ายแล้ว", value: dashboard.paidTotal, color: "#16A34A" },
    { label: "ยังไม่จ่าย", value: dashboard.unpaidTotal, color: "#B94A43" },
  ];

  const deliveryChartData = [
    { label: "รับเอง", value: orders.filter((order) => order.deliveryStatus === "pickup").length, color: "#2563EB" },
    { label: "รอจัดส่ง", value: orders.filter((order) => order.deliveryStatus === "pending").length, color: "#F59E0B" },
    { label: "ส่งแล้ว", value: orders.filter((order) => order.deliveryStatus === "delivered").length, color: "#16A34A" },
  ];

  const hourlySalesData = ["09", "10", "11", "12", "13", "14"].map((hour) => ({
    label: `${hour}:00`,
    value: orders
      .filter((order) => String(order.time).startsWith(hour))
      .reduce((sum, order) => sum + order.total, 0),
  }));

  const productSalesData = products.map((product) => {
    const matchingItems = orders.flatMap((order) => order.items || []).filter((item) => item.productId === product.id);
    return {
      label: product.name,
      value: matchingItems.reduce((sum, item) => sum + Number(item.amount || 0), 0),
      kg: matchingItems.reduce((sum, item) => sum + Number(item.weight || 0), 0),
      count: matchingItems.length,
    };
  }).sort((a, b) => b.value - a.value);

  const todayKey = formatDateKey(new Date());
  const todayOrders = orders.filter((order) => getOrderDateKey(order) === todayKey);
  const totalKg = orders.flatMap((order) => order.items || []).reduce((sum, item) => sum + Number(item.weight || 0), 0);
  const averageBill = orders.length ? Math.round(dashboard.totalSales / orders.length) : 0;
  const todayDeliveryChartData = [
    { label: "รับเอง", value: todayOrders.filter((order) => order.deliveryStatus === "pickup").length, color: "#2563EB" },
    { label: "รอจัดส่ง", value: todayOrders.filter((order) => order.deliveryStatus === "pending").length, color: "#F59E0B" },
    { label: "ส่งแล้ว", value: todayOrders.filter((order) => order.deliveryStatus === "delivered").length, color: "#16A34A" },
  ];
  const unpaidOrders = orders.filter((order) => order.paymentStatus === "unpaid").slice(0, 8);
  const pendingDeliveryOrders = todayOrders.filter((order) => order.deliveryStatus === "pending").slice(0, 6);
  const salesTrendData = buildDashboardTrendData(dashboardRange, orders);
  const salesHeatmapData = Array.from({ length: 12 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (11 - index));
    const key = formatDateKey(date);
    const matchingOrders = orders.filter((order) => {
      const [orderYear, orderMonth] = getOrderDateKey(order).split("-").map(Number);
      return orderYear === date.getFullYear() && orderMonth === date.getMonth() + 1;
    });
    return {
      key,
      label: date.toLocaleDateString("th-TH", { month: "short" }),
      total: matchingOrders.reduce((sum, order) => sum + Number(order.total || 0), 0),
      count: matchingOrders.length,
    };
  });
  const topCustomerData = Object.values(
    orders.reduce((summary, order) => {
      const key = order.customerName || "-";
      const current = summary[key] || { label: key, value: 0, count: 0, kg: 0 };
      summary[key] = {
        ...current,
        value: current.value + Number(order.total || 0),
        count: current.count + 1,
        kg: current.kg + (order.items || []).reduce((sum, item) => sum + Number(item.weight || 0), 0),
      };
      return summary;
    }, {})
  ).sort((a, b) => b.value - a.value).slice(0, 8);

  function readCustomerPriceInputs(prefix) {
    return products.reduce((prices, product) => {
      const input = document.getElementById(`${prefix}-${product.id}`);
      const rawValue = String(input ? input.value : product.price).replace(/[^0-9.]/g, "");
      const price = Number(rawValue || product.price || 0);
      prices[product.id] = price;
      return prices;
    }, {});
  }

  function clearCustomerProfileSyncTimer() {
    if (customerProfileSyncTimerRef.current) {
      window.clearTimeout(customerProfileSyncTimerRef.current);
      customerProfileSyncTimerRef.current = null;
    }
  }

  function markCustomerProfileNeedsSync() {
    if (!selectedCustomerCanSaveProfile) return;
    userChangedOrderLinesRef.current = true;
    setCustomerProfileDirty(true);
    setCustomerProfileSyncError("");
  }

  function resetCustomerProfileAutoSyncState() {
    clearCustomerProfileSyncTimer();
    userChangedOrderLinesRef.current = false;
    setCustomerProfileDirty(false);
    setCustomerProfileSaving(false);
    setCustomerProfileSyncError("");
  }

  function buildCustomerProfileFromLines(customer, lines) {
    const productIds = Object.keys(lines || {}).filter((productId) => products.some((product) => product.id === productId));
    const invalidPriceProduct = productIds.find((productId) => calculateOrderLine(lines[productId]).price <= 0);

    if (invalidPriceProduct) {
      const product = products.find((item) => item.id === invalidPriceProduct);
      return {
        error: `ใส่ราคา/กก. ของ ${product?.name || "สินค้า"} ก่อน`,
      };
    }

    const savedProductIds = productIds;
    const customPrices = savedProductIds.reduce((prices, productId) => {
      const price = calculateOrderLine(lines[productId]).price;
      if (price > 0) prices[productId] = Number(price.toFixed(2));
      return prices;
    }, {});

    return {
      customer: {
        ...customer,
        customPrices,
        savedProductIds,
      },
    };
  }

  async function persistCustomerProfileFromLines(lines = orderLineItems, { force = false, reportGlobalError = true } = {}) {
    if (!canAutoUpdateCustomerProfile && !force) return null;
    if (!selectedCustomerCanSaveProfile) return null;

    const builtProfile = buildCustomerProfileFromLines(activeCustomer, lines);
    if (builtProfile.error) {
      setCustomerProfileSyncError(builtProfile.error);
      return null;
    }

    const nextCustomer = builtProfile.customer;
    const syncSeq = customerProfileSyncSeqRef.current + 1;
    customerProfileSyncSeqRef.current = syncSeq;
    setCustomerProfileSaving(true);
    setCustomerProfileSyncError("");

    setCustomers((current) =>
      current.map((customer) => (customer.id === nextCustomer.id ? nextCustomer : customer))
    );

    try {
      if (sheetsEnabled) {
        await upsertSheetCustomer({
          ...nextCustomer,
          customPrices: serializeProfileCustomPrices(nextCustomer.customPrices, nextCustomer.savedProductIds),
          savedProducts: serializeSavedProductIds(nextCustomer.savedProductIds),
          active: true,
        });
        markSynced();
      }

      if (customerProfileSyncSeqRef.current === syncSeq) {
        userChangedOrderLinesRef.current = false;
        setCustomerProfileDirty(false);
        setCustomerProfileSaving(false);
      }

      return nextCustomer;
    } catch (error) {
      if (customerProfileSyncSeqRef.current === syncSeq) {
        setCustomerProfileSyncError(error?.message || "บันทึกโปรไฟล์ไม่สำเร็จ");
        setCustomerProfileSaving(false);
      }
      if (reportGlobalError) markSyncError(error);
      return null;
    }
  }

  function addProductToOrder(product) {
    if (!orderLineItems[product.id]) markCustomerProfileNeedsSync();
    setOrderLineItems((current) => {
      if (current[product.id]) return current;
      return {
        ...current,
        [product.id]: {
          amount: "",
          weight: "",
          price: String(product.price || ""),
          drivers: Number(product.price || 0) > 0 ? ["price"] : [],
        },
      };
    });
  }

  function updateOrderLine(productId, field, value) {
    if (field === "price") markCustomerProfileNeedsSync();
    setOrderLineItems((current) => {
      const currentLine = current[productId];
      if (!currentLine) return current;
      let drivers = getOrderLineDrivers(currentLine);
      const hasValue = String(value ?? "").trim() !== "";

      if (!hasValue) {
        drivers = drivers.filter((driver) => driver !== field);
      } else if (!drivers.includes(field) && drivers.length < 2) {
        drivers = [...drivers, field];
      }

      return {
        ...current,
        [productId]: { ...currentLine, [field]: value, drivers },
      };
    });
  }

  function removeProductFromOrder(productId) {
    if (orderLineItems[productId]) markCustomerProfileNeedsSync();
    setOrderLineItems((current) => {
      const next = { ...current };
      delete next[productId];
      return next;
    });
  }

  function clearOrderLine(product) {
    if (orderLineItems[product.id]) markCustomerProfileNeedsSync();
    setOrderLineItems((current) => ({
      ...current,
      [product.id]: {
        amount: "",
        weight: "",
        price: String(product.price || ""),
        drivers: Number(product.price || 0) > 0 ? ["price"] : [],
      },
    }));
  }

  function normalizeProducts(rows = []) {
    const sheetProducts = uniqueById(rows).map((product) => {
      const id = String(product.id || "");
      const catalogProduct = productCatalogById.get(id);
      const price = Number(product.price || catalogProduct?.price || 0);

      return catalogProduct
        ? {
            ...product,
            ...catalogProduct,
            price,
          }
        : {
            ...product,
            id,
            name: String(product.name || ""),
            price,
            category: String(product.category || productCategoryByName[product.name] || "primary"),
            imageKey: getProductImageKey(product.name, product.category || productCategoryByName[product.name], product.imageKey || "belly"),
            imageUrl: getProductImageUrl(product.name),
          };
    });

    const sheetProductIds = new Set(sheetProducts.map((product) => product.id));
    const missingProducts = defaultProducts.filter((product) => !sheetProductIds.has(product.id));
    return [...sheetProducts, ...missingProducts];
  }

  function applyInitialData(data) {
    const nextSellers = normalizeSellers(data.sellers);
    const nextCustomers = normalizeCustomers(data.customers);
    const nextProducts = normalizeProducts(data.products);
    const nextOrders = normalizeOrders(data.orders);

    if (nextSellers.length > 0) {
      setSellers(nextSellers);
      setSelectedSeller((current) =>
        nextSellers.some((seller) => seller.id === current) ? current : nextSellers[0].id
      );
    }

    if (nextCustomers.length > 0) {
      setCustomers(nextCustomers);
      setSelectedCustomer((current) =>
        nextCustomers.some((customer) => customer.id === current) ? current : nextCustomers[0].id
      );
    }

    if (nextProducts.length > 0) {
      setProducts(nextProducts);
      setDraftPrices(buildDraftPrices(nextProducts));
    }

    if (Array.isArray(data.orders)) {
      setOrders(nextOrders);
    }
  }

  function applyLoginSellers(rows) {
    const nextSellers = normalizeSellers(rows);
    if (nextSellers.length === 0) return;
    setSellers(nextSellers);
    setSelectedSeller((current) =>
      nextSellers.some((seller) => seller.id === current) ? current : nextSellers[0].id
    );
  }

  function markSynced() {
    setSyncStatus((current) => ({
      ...current,
      loading: false,
      error: "",
      lastSyncedAt: new Date().toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    }));
  }

  function markSyncError(error) {
    setSyncStatus((current) => ({
      ...current,
      loading: false,
      error: error?.message || "Google Sheets sync failed",
    }));
  }

  async function runSheetSync(syncAction) {
    if (!sheetsEnabled) return;

    try {
      setSyncStatus((current) => ({ ...current, loading: true, error: "" }));
      const result = await syncAction();
      markSynced();
      return result;
    } catch (error) {
      markSyncError(error);
      return null;
    }
  }

  function sameOrderSyncTarget(order, target) {
    return (
      Boolean(target.syncClientId && order.syncClientId === target.syncClientId) ||
      String(order.orderId) === String(target.orderId)
    );
  }

  function buildSheetOrderPayload(order) {
    return {
      orderId: order.orderId,
      clientRequestId: order.clientRequestId || order.syncClientId || "",
      time: order.time,
      sellerId: order.sellerId || authSession?.sellerId || activeSeller.id,
      seller: order.seller,
      customerId: order.customerId || GENERAL_CUSTOMER_ID,
      customerName: order.customerName,
      phone: order.phone,
      total: order.total,
      paymentStatus: order.paymentStatus,
      deliveryStatus: order.deliveryStatus,
      orderStatus: order.orderStatus,
      deliveryAddress: order.deliveryAddress,
      note: order.note,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: (order.items || []).map((item) => ({
        productId: item.productId,
        name: item.name,
        amount: item.amount,
        weight: item.weight,
        price: item.price,
      })),
    };
  }

  async function syncOrderToSheet(orderSnapshot, { syncProfileLinesSnapshot = null } = {}) {
    setSyncStatus((current) => ({ ...current, loading: sheetsEnabled, error: "" }));
    setOrders((current) =>
      current.map((order) =>
        sameOrderSyncTarget(order, orderSnapshot)
          ? { ...order, sheetSyncStatus: "pending", sheetSyncError: "" }
          : order
      )
    );

    try {
      let persistedOrder = {
        ...orderSnapshot,
        sheetSyncStatus: sheetsEnabled ? "pending" : "synced",
        sheetSyncError: "",
      };

      if (sheetsEnabled) {
        const result = await createSheetOrder(buildSheetOrderPayload(orderSnapshot));
        persistedOrder = {
          ...orderSnapshot,
          orderId: result.orderId,
          updatedAt: result.updatedAt || orderSnapshot.updatedAt,
          sheetSyncStatus: "synced",
          sheetSyncError: "",
        };
        markSynced();
      }

      setOrders((current) =>
        current.map((order) => (sameOrderSyncTarget(order, orderSnapshot) ? persistedOrder : order))
      );
      setSelectedViewOrderId((current) =>
        current === orderSnapshot.orderId ? persistedOrder.orderId : current
      );

      if (syncProfileLinesSnapshot) {
        persistCustomerProfileFromLines(syncProfileLinesSnapshot, {
          force: true,
          reportGlobalError: false,
        });
      }

      return persistedOrder;
    } catch (error) {
      setOrders((current) =>
        current.map((order) =>
          sameOrderSyncTarget(order, orderSnapshot)
            ? {
                ...order,
                sheetSyncStatus: "failed",
                sheetSyncError: error?.message || "บันทึกลง Google Sheets ไม่สำเร็จ",
              }
            : order
        )
      );
      markSyncError(error);
      return null;
    }
  }

  function retrySyncOrder(orderId) {
    const order = orders.find((item) => String(item.orderId) === String(orderId));
    if (!order) return;
    syncOrderToSheet({ ...order, sheetSyncStatus: "pending", sheetSyncError: "" });
  }

  function getOrderStatus(payment, delivery) {
    if (payment === "paid" && (delivery === "pickup" || delivery === "delivered")) return "completed";
    return "active";
  }

  function markPaid(orderId) {
    const order = orders.find((item) => item.orderId === orderId);
    if (order && !isOrderSynced(order)) {
      setSyncStatus((current) => ({ ...current, error: "รอให้บิลซิงก์กับ Google Sheets สำเร็จก่อนแก้สถานะ" }));
      return;
    }
    const nextOrder = order
      ? {
          ...order,
          paymentStatus: "paid",
          orderStatus: getOrderStatus("paid", order.deliveryStatus),
        }
      : null;

    setOrders((current) =>
      current.map((order) => {
        if (order.orderId !== orderId) return order;
        return {
          ...order,
          paymentStatus: "paid",
          orderStatus: getOrderStatus("paid", order.deliveryStatus),
        };
      })
    );

    if (nextOrder) {
      runSheetSync(() =>
        updateSheetOrderStatus({
          orderId: nextOrder.orderId,
          paymentStatus: nextOrder.paymentStatus,
          deliveryStatus: nextOrder.deliveryStatus,
          orderStatus: nextOrder.orderStatus,
          expectedUpdatedAt: nextOrder.updatedAt,
        })
      ).then((result) => {
        if (!result?.updatedAt) return;
        setOrders((current) => current.map((item) =>
          item.orderId === nextOrder.orderId ? { ...item, updatedAt: result.updatedAt } : item
        ));
      });
    }
  }

  function markDelivered(orderId) {
    const order = orders.find((item) => item.orderId === orderId);
    if (order && !isOrderSynced(order)) {
      setSyncStatus((current) => ({ ...current, error: "รอให้บิลซิงก์กับ Google Sheets สำเร็จก่อนแก้สถานะ" }));
      return;
    }
    const nextOrder = order
      ? {
          ...order,
          deliveryStatus: "delivered",
          orderStatus: getOrderStatus(order.paymentStatus, "delivered"),
        }
      : null;

    setOrders((current) =>
      current.map((order) => {
        if (order.orderId !== orderId) return order;
        return {
          ...order,
          deliveryStatus: "delivered",
          orderStatus: getOrderStatus(order.paymentStatus, "delivered"),
        };
      })
    );

    if (nextOrder) {
      runSheetSync(() =>
        updateSheetOrderStatus({
          orderId: nextOrder.orderId,
          paymentStatus: nextOrder.paymentStatus,
          deliveryStatus: nextOrder.deliveryStatus,
          orderStatus: nextOrder.orderStatus,
          expectedUpdatedAt: nextOrder.updatedAt,
        })
      ).then((result) => {
        if (!result?.updatedAt) return;
        setOrders((current) => current.map((item) =>
          item.orderId === nextOrder.orderId ? { ...item, updatedAt: result.updatedAt } : item
        ));
      });
    }
  }

  function openSavedOrder(orderId) {
    setSelectedViewOrderId(orderId);
  }

  function closeSavedOrder() {
    setSelectedViewOrderId(null);
  }

  async function updateSavedOrder(orderId) {
    const currentOrder = orders.find((order) => order.orderId === orderId);
    if (!currentOrder) return;
    if (!isOrderSynced(currentOrder)) {
      setSyncStatus((current) => ({ ...current, error: "รอให้บิลซิงก์กับ Google Sheets สำเร็จก่อนบันทึกแก้ไข" }));
      return;
    }

    const paymentInput = document.querySelector(`input[name="edit-payment-${orderId}"]:checked`);
    const deliveryInput = document.querySelector(`input[name="edit-delivery-${orderId}"]:checked`);
    const addressInput = document.getElementById(`edit-delivery-address-${orderId}`);
    const noteInput = document.getElementById(`edit-order-note-${orderId}`);

    const nextItems = (currentOrder.items || [])
      .map((item) => {
        const amountInput = document.getElementById(`edit-order-item-${orderId}-${item.productId}`);
        const cleanAmount = amountInput ? amountInput.value.replace(/[^0-9.]/g, "") : String(item.amount || 0);
        const amount = Number(cleanAmount || 0);
        const price = Number(item.price || 0);
        return {
          ...item,
          amount,
          weight: price > 0 ? amount / price : 0,
        };
      })
      .filter((item) => item.amount > 0);

    if (nextItems.length === 0) {
      setSyncStatus((current) => ({ ...current, error: "บิลต้องมีสินค้าอย่างน้อย 1 รายการ" }));
      return;
    }

    const nextPaymentStatus = paymentInput ? paymentInput.value : currentOrder.paymentStatus;
    const nextDeliveryStatus = deliveryInput ? deliveryInput.value : currentOrder.deliveryStatus;
    const nextOrder = {
      ...currentOrder,
      total: Math.floor(nextItems.reduce((sum, item) => sum + Number(item.amount || 0), 0)),
      paymentStatus: nextPaymentStatus,
      deliveryStatus: nextDeliveryStatus,
      orderStatus: getOrderStatus(nextPaymentStatus, nextDeliveryStatus),
      deliveryAddress: addressInput ? addressInput.value.trim() : currentOrder.deliveryAddress,
      note: noteInput ? noteInput.value.trim() : currentOrder.note,
      expectedUpdatedAt: currentOrder.updatedAt,
      updatedAt: new Date().toISOString(),
      items: nextItems,
    };

    setUpdatingOrderId(orderId);
    setSyncStatus((current) => ({ ...current, error: "" }));

    try {
      let persistedOrder = nextOrder;
      if (sheetsEnabled) {
        const result = await updateSheetOrder(nextOrder);
        persistedOrder = { ...nextOrder, updatedAt: result.updatedAt || nextOrder.updatedAt };
        markSynced();
      }

      setOrders((current) => current.map((order) => (order.orderId === orderId ? persistedOrder : order)));
      setSelectedViewOrderId(null);
    } catch (error) {
      markSyncError(error);
    } finally {
      setUpdatingOrderId(null);
    }
  }

  async function handleSellerLogin() {
    if (loginBusy) return;
    if (!pin.trim()) {
      setLoginError("กรุณาใส่รหัส PIN ก่อนเข้าใช้งาน");
      return;
    }

    setLoginBusy(true);
    setLoginError("");
    setSyncStatus((current) => ({ ...current, loading: true, error: "" }));
    try {
      const loginResult = await authenticateSeller(activeSeller.id, pin.trim());
      const session = {
        sellerId: loginResult.seller.id,
        name: loginResult.seller.name,
        role: loginResult.seller.role,
      };
      setAuthSession(session);
      setSelectedSeller(session.sellerId);

      const initialData = loginResult.initialData || await getInitialData();
      applyInitialData(initialData);
      setPin("");
      setPage("sell");
      markSynced();
    } catch (error) {
      setAuthSession(null);
      setLoginError(
        error?.code === "INVALID_CREDENTIALS"
          ? "รหัส PIN ไม่ถูกต้อง"
          : error?.message || "เข้าสู่ระบบไม่สำเร็จ"
      );
      markSyncError(error);
    } finally {
      setLoginBusy(false);
      setSyncStatus((current) => ({ ...current, loading: false }));
    }
  }

  async function handleSellerLogout() {
    setMobileNavOpen(false);
    setPage("login");
    setAuthSession(null);
    setPin("");
    setLoginError("");
    setCustomers(defaultCustomers);
    setProducts(defaultProducts);
    setDraftPrices(buildDraftPrices(defaultProducts));
    setOrders([]);
    setOrderLineItems({});
    setSelectedCustomer(GENERAL_CUSTOMER_ID);
    try {
      await endSellerSession();
    } catch (error) {
      markSyncError(error);
    }
  }

  function addSeller() {
    if (authSession?.role !== "Admin") {
      setLoginError("เฉพาะ Admin เท่านั้นที่จัดการผู้ขายได้");
      return;
    }
    if (!newSellerName.trim() || !newSellerPin.trim()) {
      setLoginError("กรุณากรอกชื่อและรหัสของผู้ขายใหม่ให้ครบ");
      return;
    }

    const newSeller = {
      id: getNextEntityId(sellers, "S"),
      name: newSellerName.trim(),
      role: "Seller",
      todayOrders: 0,
    };
    const sellerPinForSave = newSellerPin.trim();

    setSellers((current) => [...current, newSeller]);
    setSelectedSeller(newSeller.id);
    setNewSellerName("");
    setNewSellerPin("");
    setShowAddSellerModal(false);
    setLoginError("");
    runSheetSync(() => upsertSheetSeller({ ...newSeller, pin: sellerPinForSave, active: true }));
  }

  function deleteSeller(sellerId) {
    if (authSession?.role !== "Admin") {
      setLoginError("เฉพาะ Admin เท่านั้นที่จัดการผู้ขายได้");
      return;
    }
    if (sellers.length <= 1) {
      setLoginError("ต้องมีผู้ขายอย่างน้อย 1 คน");
      return;
    }

    const deletedSeller = sellers.find((seller) => seller.id === sellerId);
    setSellers((current) => current.filter((seller) => seller.id !== sellerId));

    if (selectedSeller === sellerId) {
      const nextSeller = sellers.find((seller) => seller.id !== sellerId);
      if (nextSeller) setSelectedSeller(nextSeller.id);
    }

    setPin("");
    setLoginError("");

    if (deletedSeller) {
      runSheetSync(() => deleteSheetSeller(deletedSeller.id));
    }
  }

  function openEditSeller(seller) {
    setEditingSellerId(seller.id);
    setShowEditSellerModal(true);
    setLoginError("");
  }

  function updateSeller() {
    if (authSession?.role !== "Admin") {
      setLoginError("เฉพาะ Admin เท่านั้นที่จัดการผู้ขายได้");
      return;
    }
    const nameInput = document.getElementById("edit-seller-name");
    const pinInput = document.getElementById("edit-seller-pin");

    const nextName = nameInput ? nameInput.value.trim() : "";
    const nextPin = pinInput ? pinInput.value.trim() : "";

    if (!nextName || !nextPin || !editingSellerId) {
      setLoginError("กรุณากรอกชื่อและรหัสให้ครบก่อนบันทึก");
      return;
    }

    const updatedSeller = sellers.find((seller) => seller.id === editingSellerId);
    const nextSeller = updatedSeller ? { ...updatedSeller, name: nextName } : null;

    setSellers((current) =>
      current.map((seller) =>
        seller.id === editingSellerId
          ? { ...seller, name: nextName }
          : seller
      )
    );

    setShowEditSellerModal(false);
    setEditingSellerId(null);
    setPin("");
    setLoginError("");

    if (nextSeller) {
      runSheetSync(() => upsertSheetSeller({ ...nextSeller, pin: nextPin, active: true }));
    }
  }

  function selectCustomerProfile(customer) {
    resetCustomerProfileAutoSyncState();
    setAutoUpdateCustomerProfile(!customer.systemProfile && customer.id !== GENERAL_CUSTOMER_ID);
    setSelectedCustomer(customer.id);
    if (customer.systemProfile || customer.id === GENERAL_CUSTOMER_ID) {
      setOrderLineItems({});
      setProductSearch("");
      setShowProductPicker(false);
      return;
    }

    const savedProductIds = parseSavedProductIds(customer.savedProductIds);
    if (savedProductIds.length === 0) {
      setOrderLineItems({});
      return;
    }

    const nextLines = savedProductIds.reduce((lines, productId) => {
      const product = products.find((item) => item.id === productId);
      if (!product) return lines;
      const customPrice = Number(customer.customPrices?.[productId] || 0);
      const price = customPrice > 0 ? customPrice : Number(product.price || 0);
      lines[productId] = {
        amount: "",
        weight: "",
        price: price > 0 ? String(price) : "",
        drivers: price > 0 ? ["price"] : [],
      };
      return lines;
    }, {});

    setOrderLineItems(nextLines);
  }

  function saveCustomerProfile() {
    const nameInput = document.getElementById("new-customer-name");
    const noteInput = document.getElementById("new-customer-note");

    const customerNameValue = nameInput ? nameInput.value.trim() : newCustomerName.trim();
    const customerNoteValue = noteInput ? noteInput.value.trim() : newCustomerNote.trim();
    const savedProductIds = selectedOrderProducts.map((product) => product.id);
    const customPrices = selectedOrderProducts.reduce((prices, product) => {
      const calculated = calculateOrderLine(orderLineItems[product.id]);
      const price = calculated.price > 0 ? calculated.price : Number(product.price || 0);
      if (price > 0) prices[product.id] = Number(price.toFixed(2));
      return prices;
    }, {});

    if (!customerNameValue) {
      setProfileError("กรุณาตั้งชื่อ Profile");
      return;
    }

    if (allCustomers.some((customer) => normalizeProfileName(customer.name) === normalizeProfileName(customerNameValue))) {
      setProfileError("ชื่อ Profile นี้มีอยู่แล้ว กรุณาใช้ชื่ออื่น");
      return;
    }

    if (savedProductIds.length === 0) {
      setProfileError("กรุณาเพิ่มสินค้าอย่างน้อย 1 รายการก่อนบันทึก Profile");
      return;
    }

    if (savedProductIds.some((productId) => !customPrices[productId])) {
      setProfileError("กรุณากำหนดราคา/กก. ให้สินค้าทุกรายการ");
      return;
    }

    const newCustomer = {
      id: getNextEntityId(customers, "C"),
      name: customerNameValue,
      address: "",
      note: customerNoteValue,
      customPrices,
      savedProductIds,
    };

    setCustomers((current) => [...current, newCustomer]);
    setSelectedCustomer(newCustomer.id);
    setAutoUpdateCustomerProfile(true);
    resetCustomerProfileAutoSyncState();
    setNewCustomerName("");
    setNewCustomerNote("");
    setProfileError("");
    setShowAddCustomerModal(false);
    runSheetSync(() => upsertSheetCustomer({
      ...newCustomer,
      customPrices: serializeProfileCustomPrices(customPrices, savedProductIds),
      savedProducts: serializeSavedProductIds(savedProductIds),
      active: true,
    }));
  }

  function deleteRegularCustomer(customerId) {
    if (!canDeleteCustomers) {
      setProfileError("เฉพาะ Manager หรือ Admin เท่านั้นที่ลบลูกค้าได้");
      return;
    }
    if (customerId === GENERAL_CUSTOMER_ID) {
      return;
    }

    const deletedCustomer = customers.find((customer) => customer.id === customerId);
    setCustomers((current) => current.filter((customer) => customer.id !== customerId));

    if (selectedCustomer === customerId) {
      setSelectedCustomer(GENERAL_CUSTOMER_ID);
      setAutoUpdateCustomerProfile(false);
      resetCustomerProfileAutoSyncState();
      setOrderLineItems({});
    }

    if (deletedCustomer) {
      runSheetSync(() => deleteSheetCustomer(deletedCustomer.id));
    }
  }

  function openEditRegularCustomer(customer) {
    setEditingCustomerId(customer.id);
    setShowEditCustomerModal(true);
  }

  function updateRegularCustomer() {
    const nameInput = document.getElementById("edit-customer-name");
    const noteInput = document.getElementById("edit-customer-note");

    const nextName = nameInput ? nameInput.value.trim() : "";
    const nextNote = noteInput ? noteInput.value.trim() : "";
    const nextCustomPrices = readCustomerPriceInputs("edit-customer-price");

    if (!nextName || !editingCustomerId) {
      return;
    }

    const currentCustomer = customers.find((customer) => customer.id === editingCustomerId);
    const nextCustomer = currentCustomer
      ? {
          ...currentCustomer,
          name: nextName,
          note: nextNote,
          customPrices: nextCustomPrices,
        }
      : null;

    setCustomers((current) =>
      current.map((customer) =>
        customer.id === editingCustomerId
          ? {
              ...customer,
              name: nextName,
              note: nextNote,
              customPrices: nextCustomPrices,
            }
          : customer
      )
    );

    setShowEditCustomerModal(false);
    setEditingCustomerId(null);

    if (nextCustomer) {
      runSheetSync(() => upsertSheetCustomer({
        ...nextCustomer,
        customPrices: serializeProfileCustomPrices(nextCustomPrices, nextCustomer.savedProductIds),
        savedProducts: serializeSavedProductIds(nextCustomer.savedProductIds),
        active: true,
      }));
    }
  }

  async function saveOrder() {
    if (saveOrderBusyRef.current) return;
    saveOrderBusyRef.current = true;
    setSaveOrderBusy(true);

    const { deliveryAddress: finalDeliveryAddress, note: finalOrderNote } = syncCheckoutMemoFromInputs();
    const selectedOrderDate = makeDateWithCurrentTime(checkoutDate);
    const now = selectedOrderDate.toISOString();
    const nextOrderId = getNextOrderId(orders, selectedOrderDate);
    const syncClientId = `LOCAL-${Date.now()}-${Math.random().toString(16).slice(2)}`;

    const newOrder = {
      orderId: nextOrderId,
      syncClientId,
      clientRequestId: syncClientId,
      sheetSyncStatus: sheetsEnabled ? "pending" : "synced",
      sheetSyncError: "",
      time: "ตอนนี้",
      sellerId: authSession?.sellerId || activeSeller.id,
      seller: activeSeller.name,
      customerId: activeCustomer.id,
      customerName: activeCustomer.name,
      phone: "",
      total: netTotal,
      paymentStatus,
      deliveryStatus,
      orderStatus: getOrderStatus(paymentStatus, deliveryStatus),
      deliveryAddress: finalDeliveryAddress,
      note: finalOrderNote,
      createdAt: now,
      updatedAt: now,
      items: selectedProducts.map((product) => ({
        productId: product.id,
        name: product.name,
        amount: product.amount,
        weight: product.weight,
        price: product.price,
      })),
    };
    setSyncStatus((current) => ({ ...current, loading: sheetsEnabled, error: "" }));
    const shouldSyncCustomerProfileAfterOrder = customerProfileDirty && canAutoUpdateCustomerProfile;
    const customerProfileLinesSnapshot = shouldSyncCustomerProfileAfterOrder ? orderLineItems : null;
    if (shouldSyncCustomerProfileAfterOrder) clearCustomerProfileSyncTimer();

    setOrders((current) => [newOrder, ...current]);
    setSelectedOrderDate(getOrderDateKey(newOrder));
    setPage("orders");
    saveOrderBusyRef.current = false;
    setSaveOrderBusy(false);

    syncOrderToSheet(newOrder, { syncProfileLinesSnapshot: customerProfileLinesSnapshot });
  }

  function goToFreshSale() {
    resetCustomerProfileAutoSyncState();
    setOrderLineItems({});
    setProductSearch("");
    setShowProductPicker(false);
    setPaymentStatus("paid");
    setDeliveryStatus("pickup");
    setDeliveryAddress("");
    setOrderNote("");
    setCheckoutDate(formatDateKey(new Date()));
    setSelectedViewOrderId(null);
    setPage("sell");
  }

  function getCheckoutMemo() {
    const deliveryAddressInput = document.getElementById("checkout-delivery-address");
    const orderNoteInput = document.getElementById("checkout-order-note");

    return {
      deliveryAddress: deliveryAddressInput ? deliveryAddressInput.value.trim() : deliveryAddress,
      note: orderNoteInput ? orderNoteInput.value.trim() : orderNote,
    };
  }

  function syncCheckoutMemoFromInputs() {
    const memo = getCheckoutMemo();
    setDeliveryAddress(memo.deliveryAddress);
    setOrderNote(memo.note);
    return memo;
  }

  function buildCheckoutReceipt(orderId, memo = { deliveryAddress, note: orderNote }) {
    const items = selectedProducts.map((product) => ({
      productId: product.id,
      name: product.name,
      amount: product.amount,
      weight: product.weight,
      price: product.price,
    }));
    const totals = getReceiptTotals(items, netTotal);

    return {
      orderId,
      customerName: activeCustomer.name,
      deliveryAddress: activeCustomer.address || memo.deliveryAddress || "-",
      seller: activeSeller.name,
      date: formatReceiptDate(makeDateWithCurrentTime(checkoutDate)),
      paymentStatus,
      deliveryStatus,
      note: memo.note,
      items,
      ...totals,
    };
  }

  function buildSavedOrderReceipt(order) {
    const items = (order.items || []).map((item) => ({
      productId: item.productId,
      name: item.name,
      amount: Number(item.amount || 0),
      weight: Number(item.weight || 0),
      price: Number(item.price || 0),
    }));
    const totals = getReceiptTotals(items, order.total);

    return {
      orderId: order.orderId,
      customerName: order.customerName || "-",
      deliveryAddress: order.deliveryAddress || "-",
      seller: order.seller || "-",
      date: formatReceiptDate(order.createdAt || order.updatedAt),
      paymentStatus: order.paymentStatus,
      deliveryStatus: order.deliveryStatus,
      note: order.note || "",
      items,
      ...totals,
    };
  }

  function showReceiptSnapshot(receipt) {
    flushSync(() => setReceiptSnapshot(receipt));
  }

  function printReceipt(orderId) {
    const memo = syncCheckoutMemoFromInputs();
    setReceiptError("");
    showReceiptSnapshot(buildCheckoutReceipt(orderId, memo));
    window.setTimeout(() => window.print(), 0);
  }

  function printSavedReceipt(order) {
    setReceiptError("");
    showReceiptSnapshot(buildSavedOrderReceipt(order));
    window.setTimeout(() => window.print(), 0);
  }

  async function exportReceiptPdfFromSnapshot(receipt) {
    if (receiptBusyRef.current) return;
    receiptBusyRef.current = true;
    setReceiptBusy(true);
    setReceiptError("");
    let exportStage = "PDF-01";
    let receiptElement = null;

    try {
      if (!receipt || !Array.isArray(receipt.items) || !receipt.orderId) {
        throw makeReceiptPdfError("PDF-01", "ข้อมูลเลขบิลหรือรายการสินค้าไม่ครบ");
      }

      showReceiptSnapshot(receipt);
      await nextBrowserPaint();
      await nextBrowserPaint();

      exportStage = "PDF-02";
      receiptElement = receiptRef.current;
      if (!receiptElement) {
        throw makeReceiptPdfError("PDF-02");
      }

      receiptElement.dataset.pdfCapturing = "true";
      await nextBrowserPaint();

      const receiptPaper = receiptElement.querySelector(".receipt-paper");
      if (!receiptPaper) {
        throw makeReceiptPdfError("PDF-02", "ไม่พบเนื้อหาใบเสร็จในพื้นที่สร้าง PDF");
      }

      exportStage = "PDF-03";
      const fontsReady = await waitForReceiptFonts();
      if (!fontsReady) {
        console.warn("[ReceiptPDF][PDF-03] โหลดฟอนต์เกิน 5 วินาที จึงใช้ฟอนต์สำรอง");
      }
      await waitForReceiptImages(receiptPaper);
      await nextBrowserPaint();

      const receiptRect = receiptPaper.getBoundingClientRect();
      const captureWidth = Math.ceil(Math.max(receiptPaper.scrollWidth, receiptRect.width));
      const captureHeight = Math.ceil(Math.max(receiptPaper.scrollHeight, receiptRect.height));
      const computedStyle = window.getComputedStyle(receiptPaper);
      if (
        captureWidth < 1 ||
        captureHeight < 1 ||
        computedStyle.display === "none" ||
        computedStyle.visibility === "hidden"
      ) {
        throw makeReceiptPdfError(
          "PDF-02",
          `พื้นที่บิลไม่พร้อม (${captureWidth}x${captureHeight}, ${computedStyle.display}/${computedStyle.visibility})`
        );
      }

      exportStage = "PDF-04";
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);

      const captureScale = Math.max(
        1,
        Math.min(2, Math.sqrt(PDF_EXPORT_MAX_CANVAS_PIXELS / (captureWidth * captureHeight)))
      );
      const canvas = await html2canvas(receiptPaper, {
        backgroundColor: "#ffffff",
        scale: captureScale,
        useCORS: true,
        allowTaint: false,
        logging: false,
        width: captureWidth,
        height: captureHeight,
        windowWidth: Math.max(document.documentElement.clientWidth, captureWidth),
        windowHeight: Math.max(document.documentElement.clientHeight, captureHeight),
        scrollX: 0,
        scrollY: -window.scrollY,
        onclone: (clonedDocument) => {
          const clonedRoot = clonedDocument.querySelector('[data-receipt-pdf-root="true"]');
          if (clonedRoot) {
            clonedRoot.style.position = "absolute";
            clonedRoot.style.left = "0";
            clonedRoot.style.top = "0";
            clonedRoot.style.zIndex = "1";
            clonedRoot.style.visibility = "visible";
            clonedRoot.style.opacity = "1";
            clonedRoot.style.transform = "none";
          }
        },
      });
      if (!canvas.width || !canvas.height) {
        throw makeReceiptPdfError("PDF-04", "Canvas ของใบเสร็จไม่มีข้อมูล");
      }

      exportStage = "PDF-05";
      let imageData = "";
      try {
        imageData = canvas.toDataURL("image/png");
      } catch (error) {
        throw makeReceiptPdfError("PDF-05", error?.message || "Canvas ถูก browser ปฏิเสธการแปลงเป็นรูป", error);
      }
      if (!imageData.startsWith("data:image/png")) {
        throw makeReceiptPdfError("PDF-05", "ข้อมูลรูปภาพใบเสร็จไม่ถูกต้อง");
      }

      exportStage = "PDF-06";
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageHeight = (canvas.height * pageWidth) / canvas.width;
      const pageCount = Math.max(
        1,
        Math.ceil((imageHeight - PDF_PAGE_OVERFLOW_TOLERANCE_MM) / pageHeight)
      );

      for (let pageIndex = 0; pageIndex < pageCount; pageIndex += 1) {
        if (pageIndex > 0) pdf.addPage("a4", "portrait");
        pdf.addImage(
          imageData,
          "PNG",
          0,
          -(pageHeight * pageIndex),
          pageWidth,
          imageHeight,
          "receipt-image",
          "FAST"
        );
      }

      const pdfBlob = pdf.output("blob");
      downloadPdfBlob(pdfBlob, sanitizePdfFileName(receipt.orderId));
    } catch (error) {
      const errorMessage = formatReceiptPdfError(error, exportStage);
      console.error("[ReceiptPDF]", {
        stage: exportStage,
        message: errorMessage,
        error,
        orderId: receipt?.orderId || "",
      });
      setReceiptError(errorMessage);
    } finally {
      if (receiptElement) delete receiptElement.dataset.pdfCapturing;
      receiptBusyRef.current = false;
      setReceiptBusy(false);
    }
  }

  async function exportReceiptPdf(orderId) {
    const memo = syncCheckoutMemoFromInputs();
    await exportReceiptPdfFromSnapshot(buildCheckoutReceipt(orderId, memo));
  }

  async function exportSavedReceiptPdf(order) {
    await exportReceiptPdfFromSnapshot(buildSavedOrderReceipt(order));
  }

  function updateProductPrice(productId) {
    const currentProduct = products.find((product) => product.id === productId);
    const rawValue = readDraftPrice(productId);
    const nextPrice = Number(rawValue || 0);
    setDraftPrices((current) => ({
      ...current,
      [productId]: rawValue,
    }));
    setProducts((current) => current.map((product) => (product.id === productId ? { ...product, price: nextPrice } : product)));
    runSheetSync(() =>
      updateSheetProductPrice({
        productId,
        name: currentProduct?.name || "",
        imageKey: currentProduct?.imageKey || "belly",
        newPrice: nextPrice,
        changedBy: activeSeller.name,
      })
    );
  }

  function saveAllDraftPrices() {
    const nextDraftPrices = products.reduce((draft, product) => {
      draft[product.id] = readDraftPrice(product.id);
      return draft;
    }, {});

    const nextProducts = products.map((product) => ({
      ...product,
      price: Number(nextDraftPrices[product.id] || product.price || 0),
    }));

    setDraftPrices(nextDraftPrices);
    setProducts((current) =>
      current.map((product) => ({
        ...product,
        price: Number(nextDraftPrices[product.id] || product.price || 0),
      }))
    );

    runSheetSync(() =>
      Promise.all(
        nextProducts.map((product) =>
          updateSheetProductPrice({
            productId: product.id,
            name: product.name,
            imageKey: product.imageKey,
            newPrice: product.price,
            changedBy: activeSeller.name,
          })
        )
      )
    );
  }

  function readDraftPrice(productId) {
    const input = document.getElementById(`price-input-${productId}`);
    const rawValue = String(input ? input.value : draftPrices[productId] || "").replace(/[^0-9.]/g, "");

    if (input) {
      input.value = rawValue;
    }

    return rawValue;
  }

  function copyLastWeekPrices() {
    setProducts(defaultProducts);
    const nextDraftPrices = {};
    defaultProducts.forEach((product) => {
      nextDraftPrices[product.id] = String(product.price);
    });
    setDraftPrices(nextDraftPrices);
  }

  function PrintableReceipt({ receipt }) {
    if (!receipt) return null;

    return (
      <div className="receipt-paper">
        <div className="receipt-titlebar">ใบเสร็จรับเงิน</div>

        <div className="receipt-info-grid">
          <div>
            <h2>ข้อมูลลูกค้า</h2>
            <div className="receipt-field-grid">
              <span>ชื่อลูกค้า</span>
              <b>{receipt.customerName}</b>
              <span>ที่อยู่</span>
              <b>{receipt.deliveryAddress || "-"}</b>
            </div>
          </div>

          <div className="receipt-document-info">
            <div>
              <span>เลขที่ใบเสร็จรับเงิน</span>
              <b>{receipt.orderId}</b>
            </div>
            <div>
              <span>เลขที่อ้างอิง</span>
              <b>-</b>
            </div>
            <div>
              <span>วันที่ชำระเงิน</span>
              <b>{receipt.date}</b>
            </div>
            <div>
              <span>ผู้ขาย</span>
              <b>{receipt.seller}</b>
            </div>
          </div>
        </div>

        <table className="receipt-table">
          <thead>
            <tr>
              <th>ลำดับ</th>
              <th>รายการสินค้า</th>
              <th>จำนวน</th>
              <th>ราคา/หน่วย</th>
              <th>ราคารวม</th>
            </tr>
          </thead>
          <tbody>
            {receipt.items.map((product, index) => (
              <tr key={`${product.productId || product.name}-${index}`}>
                <td>{index + 1}</td>
                <td>{product.name}</td>
                <td>{Number(product.weight || 0).toFixed(3)} กก.</td>
                <td>{Number(product.price || 0).toLocaleString()} บาท/กก.</td>
                <td>{Number(product.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="receipt-summary-panel">
          <div className="receipt-summary-row">
            <span>รวมเป็นเงิน</span>
            <b>{receipt.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b>
          </div>
          {receipt.roundingAmount > 0 && (
            <div className="receipt-summary-row">
              <span>ปัดเศษลง</span>
              <b>-{receipt.roundingAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b>
            </div>
          )}
        </div>

        <div className="receipt-grand-total">
          <span>รวมเป็นเงินทั้งสิ้น (ปัดเศษลงแล้ว)</span>
          <b>{receipt.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b>
        </div>

        <div className="receipt-status-note">
          <span>สถานะชำระเงิน: {statusLabel[receipt.paymentStatus] || receipt.paymentStatus}</span>
          <span>สถานะจัดส่ง: {statusLabel[receipt.deliveryStatus] || receipt.deliveryStatus}</span>
        </div>

        {receipt.note && <p className="receipt-bottom-note">หมายเหตุ: {receipt.note}</p>}
      </div>
    );
  }

  function ReceiptSurface({ receipt }) {
    if (!receipt) return null;

    return (
      <div
        ref={receiptRef}
        className="receipt-print-surface"
        data-receipt-pdf-root="true"
        aria-hidden="true"
      >
        <PrintableReceipt receipt={receipt} />
      </div>
    );
  }

  function StatusBadge({ value, compact = false }) {
    return <span className={`inline-flex rounded-full ${compact ? "px-2 py-0.5 text-[9px] lg:px-3 lg:py-1 lg:text-xs" : "px-2.5 py-0.5 text-[10px] lg:px-3 lg:py-1 lg:text-xs"} font-extrabold ${statusStyle[value] || "bg-gray-100 text-gray-600"}`}>{statusLabel[value] || value}</span>;
  }

  function isOrderSynced(order) {
    return !order.sheetSyncStatus || order.sheetSyncStatus === "synced";
  }

  function OrderSyncBadge({ order }) {
    if (!order.sheetSyncStatus || order.sheetSyncStatus === "synced") return null;
    const failed = order.sheetSyncStatus === "failed";
    return (
      <span className={`inline-flex rounded-full px-2 py-0.5 text-[9px] font-extrabold lg:px-3 lg:py-1 lg:text-xs ${failed ? "bg-[#F8ECEB] text-[#B94A43]" : "bg-[#EFF6FF] text-[#2563EB]"}`}>
        {failed ? "ซิงก์ไม่สำเร็จ" : "กำลังซิงก์..."}
      </span>
    );
  }

  function renderOrderLineEditor(product) {
    const line = orderLineItems[product.id];
    if (!line) return null;

    const calculated = calculateOrderLine(line);
    const drivers = getOrderLineDrivers(line);
    const amountEditable = drivers.length < 2 || drivers.includes("amount");
    const weightEditable = drivers.length < 2 || drivers.includes("weight");
    const priceEditable = drivers.length < 2 || drivers.includes("price");

    return (
      <div key={product.id} className="overflow-hidden rounded-xl border border-[#E5E5E5] bg-white shadow-sm lg:rounded-2xl">
        <div className="flex items-center gap-2 border-b border-[#EEEEEE] p-2.5 lg:gap-3 lg:p-4">
          <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[#F8ECEB] lg:h-20 lg:w-24 lg:rounded-xl">
            <ProductImage type={product.imageKey} label={product.name} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-black lg:text-lg">{product.name}</p>
            <p className="mt-0.5 text-[10px] font-bold text-[#777] lg:mt-1 lg:text-xs">
              ราคาเริ่มต้น {Number(product.price || 0).toLocaleString()} บาท/กก.
              {product.hasCustomPrice ? " · ราคาลูกค้า" : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => removeProductFromOrder(product.id)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F8ECEB] text-[#96342F] lg:h-9 lg:w-9"
            aria-label={`ลบ ${product.name}`}
          >
            <Trash2 size={15} className="lg:h-[17px] lg:w-[17px]" />
          </button>
        </div>

        <div className="p-2.5 lg:p-4">
          <div className="grid grid-cols-3 gap-1.5 lg:gap-2">
            <label className="min-w-0 text-[10px] font-bold text-[#666] lg:text-xs">
              ราคารวม
              <Input
                value={amountEditable ? line.amount : calculated.amount > 0 ? formatInputNumber(calculated.amount, 2) : ""}
                onChange={(event) => updateOrderLine(product.id, "amount", event.target.value)}
                disabled={!amountEditable}
                inputMode="text"
                placeholder="0"
                className="mt-1 h-8 rounded-lg px-2 text-xs font-black focus-visible:ring-[#96342F] disabled:bg-[#F3F3F3] disabled:text-[#555] lg:h-10 lg:rounded-xl lg:px-3 lg:text-base"
              />
            </label>
            <label className="min-w-0 text-[10px] font-bold text-[#666] lg:text-xs">
              ราคา/กก.
              <Input
                value={priceEditable ? line.price : calculated.price > 0 ? formatInputNumber(calculated.price, 2) : ""}
                onChange={(event) => updateOrderLine(product.id, "price", event.target.value)}
                disabled={!priceEditable}
                inputMode="decimal"
                placeholder="0"
                className="mt-1 h-8 rounded-lg px-2 text-xs font-black focus-visible:ring-[#96342F] disabled:bg-[#F3F3F3] disabled:text-[#555] lg:h-10 lg:rounded-xl lg:px-3 lg:text-base"
              />
            </label>
            <label className="min-w-0 text-[10px] font-bold text-[#666] lg:text-xs">
              น้ำหนัก (กก.)
              <Input
                value={weightEditable ? line.weight : calculated.weight > 0 ? calculated.weight.toFixed(3) : ""}
                onChange={(event) => updateOrderLine(product.id, "weight", event.target.value)}
                disabled={!weightEditable}
                inputMode="decimal"
                placeholder="0.000"
                className="mt-1 h-8 rounded-lg px-2 text-xs font-black focus-visible:ring-[#96342F] disabled:bg-[#F3F3F3] disabled:text-[#555] lg:h-10 lg:rounded-xl lg:px-3 lg:text-base"
              />
            </label>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-[#F8ECEB] px-2.5 py-1.5 lg:mt-3 lg:rounded-xl lg:px-3 lg:py-2">
            <span className="text-[10px] font-bold text-[#777] lg:text-xs">ยอดรายการ</span>
            <div className="text-right">
              <b className="text-base text-[#96342F] lg:text-lg">฿{formatInputNumber(calculated.amount, 2)}</b>
              <span className="ml-1.5 text-[10px] font-bold text-[#777] lg:ml-2 lg:text-xs">{calculated.weight.toFixed(3)} กก.</span>
            </div>
          </div>
          <button type="button" onClick={() => clearOrderLine(product)} className="mt-1.5 text-[10px] font-bold text-[#777] underline underline-offset-2 lg:mt-2 lg:text-xs">
            ล้างค่ารายการนี้
          </button>
        </div>
      </div>
    );
  }

  function MeatImage({ type = "belly", label = "PORK", className = "" }) {
    const safeType = String(type).replace(/[^a-z0-9-]/gi, "-") || "belly";
    const palette = {
      bg1: "#FFF9F6",
      bg2: "#F7EAE6",
      red: "#96342F",
      redDark: "#6F2723",
      meat: "#E79A91",
      meat2: "#C96D63",
      fat: "#FFF2EA",
      bone: "#F8E8DC",
      shadow: "#6B2B27",
    };
    const key = [
      "belly",
      "neck",
      "minced",
      "ribs",
      "loin",
      "leg",
      "bone",
      "fat",
      "skin",
      "cuts",
      "offal",
      "liver",
      "intestine",
      "stomach",
      "shabu",
      "grill",
      "processed",
      "sausage",
      "bacon",
      "meatball",
      "marinated",
      "tofu",
      "naruto",
      "tenderloin",
    ].includes(type)
      ? type
      : "belly";

    const plate = <ellipse cx="450" cy="392" rx="330" ry="92" fill="#FFFFFF" opacity="0.78" />;
    const garnish = (
      <g stroke="#8E9F63" strokeWidth="10" strokeLinecap="round" opacity="0.75">
        <path d="M704 276 C752 238 786 232 818 226" />
        <path d="M738 248 L716 214" />
        <path d="M766 238 L748 202" />
        <path d="M790 230 L776 196" />
      </g>
    );

    return (
      <svg viewBox="110 40 680 540" className={`h-full w-full ${className}`} role="img" aria-label={label}>
        <defs>
          <linearGradient id={`product-bg-${safeType}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={palette.bg1} />
            <stop offset="1" stopColor={palette.bg2} />
          </linearGradient>
          <linearGradient id={`product-meat-${safeType}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F4BBB3" />
            <stop offset="0.58" stopColor={palette.meat2} />
            <stop offset="1" stopColor={palette.redDark} />
          </linearGradient>
          <filter id={`product-shadow-${safeType}`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="16" stdDeviation="18" floodColor={palette.shadow} floodOpacity="0.16" />
          </filter>
        </defs>
        <rect width="900" height="600" fill={`url(#product-bg-${safeType})`} />
        <circle cx="750" cy="105" r="120" fill="#E8BCAF" opacity="0.38" />
        <circle cx="95" cy="495" r="118" fill="#FFFFFF" opacity="0.72" />
        <circle cx="330" cy="210" r="210" fill="#FFFFFF" opacity="0.2" />
        {plate}

        {key === "minced" && (
          <g filter={`url(#product-shadow-${safeType})`}>
            <ellipse cx="450" cy="325" rx="230" ry="116" fill="#FFF5EE" />
            {[320, 372, 424, 475, 526, 578, 350, 405, 462, 520, 607].map((cx, index) => (
              <circle
                key={cx}
                cx={cx}
                cy={[296, 260, 286, 248, 288, 262, 342, 350, 324, 352, 320][index]}
                r={[38, 32, 36, 34, 40, 34, 31, 35, 33, 37, 30][index]}
                fill={index % 3 === 0 ? palette.red : palette.meat2}
              />
            ))}
            {[374, 466, 548].map((cx, index) => (
              <circle key={cx} cx={cx} cy={[250, 314, 280][index]} r="11" fill={palette.fat} opacity="0.95" />
            ))}
          </g>
        )}

        {key === "ribs" && (
          <g transform="translate(170 132)" filter={`url(#product-shadow-${safeType})`}>
            <path d="M70 105 C176 24 372 26 508 102 C566 134 564 214 500 252 C360 336 170 322 68 242 C16 202 16 142 70 105Z" fill={`url(#product-meat-${safeType})`} />
            <g stroke={palette.fat} strokeWidth="30" strokeLinecap="round" opacity="0.92" fill="none">
              <path d="M143 110 C174 164 170 218 132 255" />
              <path d="M242 78 C281 144 270 237 218 282" />
              <path d="M351 80 C387 148 374 236 314 282" />
              <path d="M452 112 C482 166 472 224 426 258" />
            </g>
          </g>
        )}

        {key === "belly" && (
          <g transform="translate(128 130) rotate(-6 320 170)" filter={`url(#product-shadow-${safeType})`}>
            <rect x="16" y="70" width="632" height="292" rx="70" fill="#E7A299" />
            <path d="M50 130 C150 78 266 146 366 96 C482 38 568 96 630 142 L632 255 C520 322 428 232 322 296 C224 356 128 282 54 326Z" fill={`url(#product-meat-${safeType})`} />
            <path d="M48 202 C154 140 260 224 365 168 C478 106 548 154 640 204" fill="none" stroke={palette.fat} strokeWidth="36" strokeLinecap="round" opacity="0.9" />
            <path d="M80 284 C178 226 282 312 386 250 C492 190 558 234 622 282" fill="none" stroke={palette.fat} strokeWidth="27" strokeLinecap="round" opacity="0.86" />
          </g>
        )}

        {key === "bacon" && (
          <g transform="translate(155 145) rotate(-5 300 150)" filter={`url(#product-shadow-${safeType})`}>
            {[0, 62, 124].map((y, index) => (
              <g key={y} transform={`translate(${index * 16} ${y})`}>
                <rect x="0" y="0" width="565" height="74" rx="34" fill={index % 2 ? palette.redDark : palette.red} />
                <path d="M24 38 C112 0 188 72 282 30 C378 -12 458 36 548 18" fill="none" stroke={palette.fat} strokeWidth="22" strokeLinecap="round" opacity="0.82" />
              </g>
            ))}
          </g>
        )}

        {key === "tenderloin" && (
          <g transform="translate(146 156) rotate(-7 300 150)" filter={`url(#product-shadow-${safeType})`}>
            <path d="M70 154 C150 82 340 64 540 112 C618 130 646 188 590 236 C500 312 272 318 112 260 C34 232 18 196 70 154Z" fill={`url(#product-meat-${safeType})`} />
            <path d="M116 172 C248 118 414 120 556 164" fill="none" stroke={palette.fat} strokeWidth="26" strokeLinecap="round" opacity="0.88" />
            <path d="M156 230 C296 260 420 256 548 218" fill="none" stroke="#F3B6AD" strokeWidth="16" strokeLinecap="round" opacity="0.55" />
          </g>
        )}

        {key === "loin" || key === "neck" || key === "grill" ? (
          <g transform="translate(132 150)" filter={`url(#product-shadow-${safeType})`}>
            {[0, 92, 184].map((x, index) => (
              <g key={x} transform={`translate(${x} ${index % 2 ? 30 : 0}) rotate(${index === 1 ? -5 : 4} 120 110)`}>
                <ellipse cx="155" cy="130" rx="148" ry="92" fill={`url(#product-meat-${safeType})`} />
                <ellipse cx="155" cy="130" rx="104" ry="56" fill={palette.fat} opacity="0.83" />
                <ellipse cx="155" cy="132" rx="66" ry="30" fill={key === "neck" ? palette.red : palette.meat2} opacity="0.62" />
                <path d="M54 111 C108 75 200 74 254 112" fill="none" stroke="#FFF5ED" strokeWidth="18" strokeLinecap="round" opacity="0.88" />
              </g>
            ))}
          </g>
        ) : null}

        {key === "leg" && (
          <g transform="translate(198 124) rotate(-10 260 175)" filter={`url(#product-shadow-${safeType})`}>
            <path d="M72 174 C50 82 128 34 235 56 C326 75 358 138 416 154 C494 174 524 238 480 302 C416 390 276 382 174 332 C108 300 88 238 72 174Z" fill={`url(#product-meat-${safeType})`} />
            <path d="M362 152 C438 105 524 102 548 156 C574 215 516 260 448 254" fill="none" stroke={palette.bone} strokeWidth="48" strokeLinecap="round" />
            <circle cx="246" cy="198" r="75" fill={palette.fat} opacity="0.58" />
          </g>
        )}

        {key === "bone" && (
          <g transform="translate(120 158)" filter={`url(#product-shadow-${safeType})`}>
            {[0, 88, 176].map((x, index) => (
              <g key={x} transform={`translate(${x} ${index % 2 ? 34 : 0}) rotate(${[-9, 4, -4][index]} 170 90)`}>
                <path d="M58 88 C86 38 168 22 248 52 C322 80 372 132 450 124 C494 120 520 166 488 204 C440 260 342 242 260 206 C182 172 104 180 62 154 C34 136 36 104 58 88Z" fill={`url(#product-meat-${safeType})`} />
                <path d="M138 98 C210 82 278 122 344 158" fill="none" stroke={palette.bone} strokeWidth="34" strokeLinecap="round" opacity="0.9" />
              </g>
            ))}
          </g>
        )}

        {key === "fat" && (
          <g transform="translate(210 142)" filter={`url(#product-shadow-${safeType})`}>
            {[0, 130, 260].map((x, index) => (
              <path key={x} d="M58 86 C82 34 174 20 230 64 C296 116 258 222 160 244 C74 264 18 168 58 86Z" transform={`translate(${x} ${index % 2 ? 36 : 0}) rotate(${index * 8})`} fill="#FFF8F2" stroke="#F0C8BB" strokeWidth="12" />
            ))}
          </g>
        )}

        {key === "skin" && (
          <g transform="translate(185 150)" filter={`url(#product-shadow-${safeType})`}>
            {[0, 72, 144].map((y, index) => (
              <path key={y} d="M50 70 C160 20 330 38 512 80 L488 152 C328 124 178 116 64 166Z" transform={`translate(${index * 20} ${y})`} fill={index % 2 ? "#FBD6CA" : "#FFE2D6"} stroke="#DFB0A4" strokeWidth="8" />
            ))}
          </g>
        )}

        {key === "cuts" && (
          <g transform="translate(175 142)" filter={`url(#product-shadow-${safeType})`}>
            {[80, 170, 264, 360, 470].map((cx, index) => (
              <path
                key={cx}
                d="M45 62 C78 18 154 20 190 74 C222 122 178 196 112 204 C40 212 5 112 45 62Z"
                transform={`translate(${cx - 110} ${[40, 0, 62, 16, 54][index]}) rotate(${[-12, 9, -5, 12, -8][index]} 110 110)`}
                fill={index % 2 ? palette.meat2 : `url(#product-meat-${safeType})`}
              />
            ))}
          </g>
        )}

        {key === "offal" || key === "liver" ? (
          <g transform="translate(172 136)" filter={`url(#product-shadow-${safeType})`}>
            {[0, 128, 266].map((x, index) => (
              <path
                key={x}
                d="M76 84 C112 26 220 24 276 74 C338 130 300 228 210 250 C108 276 22 174 76 84Z"
                transform={`translate(${x} ${index % 2 ? 56 : 0}) rotate(${[-9, 7, -4][index]} 160 140)`}
                fill={key === "liver" ? "#7B272A" : index === 1 ? "#B65350" : palette.red}
              />
            ))}
            <path d="M222 144 C280 100 356 112 410 176" fill="none" stroke="#EAB5AA" strokeWidth="18" strokeLinecap="round" opacity="0.46" />
          </g>
        ) : null}

        {key === "intestine" && (
          <g transform="translate(170 130)" filter={`url(#product-shadow-${safeType})`}>
            <path d="M116 182 C118 78 252 66 262 162 C274 274 104 268 108 362 C112 456 266 448 278 348 C292 224 420 226 430 336 C438 430 558 414 560 320 C562 210 448 196 448 110" fill="none" stroke="#F0C7BE" strokeWidth="62" strokeLinecap="round" />
            <path d="M116 182 C118 78 252 66 262 162 C274 274 104 268 108 362 C112 456 266 448 278 348 C292 224 420 226 430 336 C438 430 558 414 560 320 C562 210 448 196 448 110" fill="none" stroke={palette.red} strokeWidth="28" strokeLinecap="round" opacity="0.46" />
          </g>
        )}

        {key === "stomach" && (
          <g transform="translate(170 130)" filter={`url(#product-shadow-${safeType})`}>
            <path d="M102 142 C158 34 350 42 456 112 C552 176 538 302 438 372 C322 452 154 398 100 286 C76 236 78 190 102 142Z" fill="#F6D8C8" />
            <g stroke="#C88478" strokeWidth="14" strokeLinecap="round" opacity="0.7">
              <path d="M164 126 C230 176 304 188 408 152" />
              <path d="M130 208 C230 244 324 246 476 214" />
              <path d="M150 286 C254 326 346 326 452 288" />
            </g>
          </g>
        )}

        {key === "shabu" && (
          <g transform="translate(130 118)" filter={`url(#product-shadow-${safeType})`}>
            <rect x="58" y="116" width="590" height="232" rx="54" fill="#FFFFFF" opacity="0.9" />
            {[0, 86, 172, 258, 344].map((x, index) => (
              <g key={x} transform={`translate(${x + 92} ${index % 2 ? 132 : 105}) rotate(${[-6, 5, -3, 4, -5][index]} 86 72)`}>
                <ellipse cx="90" cy="78" rx="92" ry="56" fill={`url(#product-meat-${safeType})`} />
                <path d="M26 75 C78 42 118 42 166 76" fill="none" stroke={palette.fat} strokeWidth="18" strokeLinecap="round" opacity="0.88" />
              </g>
            ))}
          </g>
        )}

        {key === "processed" || key === "meatball" ? (
          <g transform="translate(190 138)" filter={`url(#product-shadow-${safeType})`}>
            <ellipse cx="260" cy="246" rx="270" ry="92" fill="#FFF7F0" />
            {[120, 206, 292, 378, 464, 250, 336].map((cx, index) => (
              <circle key={cx} cx={cx} cy={[210, 176, 210, 174, 212, 268, 268][index]} r={key === "meatball" ? 48 : 44} fill={index % 2 ? "#E2A19A" : palette.meat2} />
            ))}
          </g>
        ) : null}

        {key === "sausage" && (
          <g transform="translate(150 162)" filter={`url(#product-shadow-${safeType})`}>
            {[0, 76, 152].map((y, index) => (
              <path key={y} d="M82 78 C210 8 428 12 548 82 C590 108 590 166 548 192 C420 264 206 260 82 190 C34 162 34 106 82 78Z" transform={`translate(${index * 10} ${y}) rotate(${index % 2 ? 4 : -5} 310 130)`} fill={index % 2 ? palette.redDark : palette.red} />
            ))}
          </g>
        )}

        {key === "marinated" && (
          <g transform="translate(175 142)" filter={`url(#product-shadow-${safeType})`}>
            {[60, 170, 286, 404].map((cx, index) => (
              <path key={cx} d="M58 70 C96 16 210 30 242 96 C274 162 212 222 126 216 C48 210 14 126 58 70Z" transform={`translate(${cx - 80} ${[35, 0, 58, 28][index]}) rotate(${[-8, 7, -3, 9][index]})`} fill={`url(#product-meat-${safeType})`} />
            ))}
            <g fill="#C79545" opacity="0.58">
              <circle cx="164" cy="168" r="12" />
              <circle cx="374" cy="118" r="10" />
              <circle cx="488" cy="244" r="11" />
            </g>
          </g>
        )}

        {key === "tofu" && (
          <g transform="translate(190 132)" filter={`url(#product-shadow-${safeType})`}>
            {[0, 136, 272].map((x, index) => (
              <g key={x} transform={`translate(${x} ${index % 2 ? 72 : 0})`}>
                <rect x="52" y="62" width="142" height="142" rx="28" fill="#FFF4BE" stroke="#E8BA5F" strokeWidth="10" />
                <circle cx="123" cy="132" r="38" fill="#F4C86A" opacity="0.72" />
              </g>
            ))}
          </g>
        )}

        {key === "naruto" && (
          <g transform="translate(176 136)" filter={`url(#product-shadow-${safeType})`}>
            {[0, 132, 264].map((x, index) => (
              <g key={x} transform={`translate(${x} ${index % 2 ? 50 : 0})`}>
                <ellipse cx="122" cy="134" rx="104" ry="80" fill="#FFFFFF" stroke="#F1C9C1" strokeWidth="10" />
                <path d="M82 132 C84 86 158 84 164 124 C170 166 96 170 94 132 C92 104 132 104 132 128" fill="none" stroke={palette.red} strokeWidth="18" strokeLinecap="round" />
              </g>
            ))}
          </g>
        )}

        {garnish}
      </svg>
    );
  }

  function ProductImage({ type = "belly", label = "PORK", className = "" }) {
    const imageUrl = getProductImageUrl(label);
    if (imageUrl) {
      return <img src={imageUrl} alt={label} className={`h-full w-full object-cover ${className}`} loading="lazy" />;
    }
    return <MeatImage type={type} label={label} className={className} />;
  }

  function AppHeader() {
    const showAuthenticatedNav = Boolean(authSession) && page !== "login";

    return (
      <>
        <header className="sticky top-0 z-40 border-b border-[#ECECEC] bg-white/95 shadow-sm backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-2 py-1.5 sm:px-3 sm:py-2 md:px-5 lg:px-8 lg:py-3">
            <button onClick={() => setPage(showAuthenticatedNav ? "sell" : "login")} className="flex shrink-0 items-center gap-1.5 text-left sm:gap-3">
              <img
                src="/chanchai-pork-logo.png"
                alt="โลโก้ร้านหมูชาญชัย"
                className="h-7 w-7 rounded-full border border-black object-cover shadow-sm sm:h-9 sm:w-9 sm:border-2 lg:h-12 lg:w-12"
              />
              <div>
                <h1 className="whitespace-nowrap text-xs font-black leading-tight text-[#96342F] sm:text-sm lg:text-base">ร้านหมูชาญชัย</h1>
                <p className="whitespace-nowrap text-[8px] font-bold uppercase tracking-wide text-[#777] sm:text-[9px] lg:text-[10px]">Porkky Store POS</p>
              </div>
            </button>

            {showAuthenticatedNav && (
              <>
                <nav className="hidden items-center gap-3 text-[10px] font-black uppercase tracking-wide md:flex lg:text-[11px] xl:gap-7">
                  {navItems.map((item) => {
                    const active = page === item.id || (item.id === "sell" && ["sell", "checkout"].includes(page));
                    return (
                      <button key={item.id} onClick={() => setPage(item.id)} className={active ? "text-[#96342F]" : "text-[#555] hover:text-[#96342F]"}>
                        {item.label}
                      </button>
                    );
                  })}
                </nav>

                <div className="hidden items-center gap-2 lg:gap-3 md:flex">
                  <div className="rounded-full bg-[#F7F7F7] px-3 py-1.5 text-[10px] font-bold text-[#777] lg:px-4 lg:py-2 lg:text-[11px]">
                    Seller: <span className="text-[#222]">{activeSeller.name}</span>
                  </div>
                  {syncStatus.enabled && (
                    <div
                      className={`max-w-[180px] truncate rounded-full px-3 py-1.5 text-[10px] font-bold lg:max-w-[240px] lg:px-4 lg:py-2 lg:text-[11px] ${
                        syncStatus.error
                          ? "bg-[#F8ECEB] text-[#B94A43]"
                          : "bg-[#ECFDF5] text-[#16A34A]"
                      }`}
                      title={syncStatus.error || (syncStatus.lastSyncedAt ? `Synced ${syncStatus.lastSyncedAt}` : "Google Sheets connected")}
                    >
                      {syncStatus.loading
                        ? "Sheets: syncing"
                        : syncStatus.error
                          ? `Sheets: ${syncStatus.error}`
                          : syncStatus.lastSyncedAt
                            ? `Sheets: ${syncStatus.lastSyncedAt}`
                            : "Sheets: ready"}
                    </div>
                  )}
                  <button onClick={handleSellerLogout} className="rounded-full border border-[#E5E5E5] px-3 py-1.5 text-[10px] font-black uppercase text-[#555] hover:border-[#96342F] hover:text-[#96342F] lg:px-4 lg:py-2 lg:text-[11px]">
                    Switch
                  </button>
                </div>
              </>
            )}

            {showAuthenticatedNav && (
              <button onClick={() => setMobileNavOpen(true)} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] sm:h-9 sm:w-9 md:hidden">
                <Menu size={18} />
              </button>
            )}
          </div>
        </header>
      </>
    );
  }

  const appShellProps = {
    header: AppHeader(),
    mobileNavOpen,
    navItems,
    onNavigate: (nextPage) => {
      setPage(nextPage);
      setMobileNavOpen(false);
    },
    onCloseMobileNav: () => setMobileNavOpen(false),
  };

  if (page === "login") {
    return (
      <LoginPage
        header={<AppHeader />}
        heroSlides={HERO_SLIDES}
        heroSlideIndex={heroSlideIndex}
        sellers={sellers}
        selectedSeller={selectedSeller}
        onSellerSelect={(sellerId) => {
          setSelectedSeller(sellerId);
          setLoginError("");
        }}
        onAddSellerOpen={() => {
          setShowAddSellerModal(true);
          setLoginError("");
        }}
        onEditSellerOpen={openEditSeller}
        onDeleteSeller={deleteSeller}
        pin={pin}
        onPinChange={(value) => {
          setPin(value);
          setLoginError("");
        }}
        loginError={loginError}
        onLogin={handleSellerLogin}
        loginBusy={loginBusy}
        activeSeller={activeSeller}
        canManageSellers={authSession?.role === "Admin"}
        syncStatus={syncStatus}
        addModal={{
          open: showAddSellerModal,
          name: newSellerName,
          pin: newSellerPin,
          onNameChange: setNewSellerName,
          onPinChange: setNewSellerPin,
          onClose: () => {
            setShowAddSellerModal(false);
            setNewSellerName("");
            setNewSellerPin("");
          },
          onSubmit: addSeller,
        }}
        editModal={{
          open: showEditSellerModal,
          sellerId: editingSellerId,
          onClose: () => {
            setShowEditSellerModal(false);
            setEditingSellerId(null);
          },
          onSubmit: updateSeller,
        }}
      />
    );
  }

  if (page === "sell") {
    return (
      <AppShell {...appShellProps}>
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <PageTitle title="เลือกสินค้า / เปิดบิล" subtitle={`ผู้ขาย: ${activeSeller.name} · ลูกค้า: ${activeCustomer.name}`} compact />
        </div>

        <Card className="sell-customer-card mb-6 rounded-3xl border bg-white shadow-sm">
          <CardContent className="p-5">
            <div className="flex h-full flex-col">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-black tracking-[0.08em] text-[#777]">โปรไฟล์ลูกค้า</p>
                  {selectedCustomerCanSaveProfile && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-black text-[#742622]">
                        <input
                          type="checkbox"
                          checked={autoUpdateCustomerProfile}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setAutoUpdateCustomerProfile(checked);
                            clearCustomerProfileSyncTimer();
                            setCustomerProfileSyncError("");
                            if (checked) {
                              userChangedOrderLinesRef.current = true;
                              setCustomerProfileDirty(true);
                            } else {
                              userChangedOrderLinesRef.current = false;
                              setCustomerProfileDirty(false);
                              setCustomerProfileSaving(false);
                            }
                          }}
                          className="h-3.5 w-3.5 accent-[#96342F]"
                        />
                        จำรายการ/ราคาให้ลูกค้า
                      </label>
                      <span className={`text-[11px] font-black ${customerProfileSyncTone}`}>
                        {customerProfileSyncMessage}
                      </span>
                    </div>
                  )}
                </div>
                <Button
                  onClick={() => {
                    setProfileError("");
                    setShowAddCustomerModal(true);
                  }}
                  disabled={selectedOrderProducts.length === 0}
                  className="h-10 rounded-xl bg-[#96342F] px-3 text-xs font-black hover:bg-[#742622] disabled:opacity-40 sm:px-4 sm:text-sm"
                  title={selectedOrderProducts.length === 0 ? "เพิ่มสินค้าในบิลก่อนบันทึก Profile" : "บันทึกรายการและราคาเป็น Profile"}
                >
                  <Save size={16} className="mr-2" />Save Profile
                </Button>
              </div>
              <div className="sell-customer-panel flex min-h-0 flex-1 flex-col justify-start rounded-2xl bg-[#F7F7F7] p-3 sm:p-4">
                <div className="relative mb-2 sm:mb-3">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777]" size={18} />
                  <Input value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} placeholder="ค้นหาลูกค้าขาประจำ" className="h-9 rounded-lg border-[#DDD] bg-white pl-10 text-xs focus-visible:ring-[#96342F] lg:h-12 lg:rounded-2xl lg:pl-11 lg:text-base" />
                </div>
                <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto overflow-y-hidden pb-2 pr-1 overscroll-x-contain">
                  {filteredCustomers.map((customer) => {
                    const active = selectedCustomer === customer.id;
                    return (
                      <button key={customer.id} onClick={() => selectCustomerProfile(customer)} className={`w-[220px] shrink-0 snap-start rounded-2xl border p-3 text-left sm:w-[240px] ${active ? "border-[#96342F] bg-white text-[#742622]" : "border-transparent bg-white text-[#555]"}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-black">{customer.name}</p>
                            {customer.systemProfile ? (
                              <p className="mt-1 text-xs font-bold text-[#777]">ราคากลาง · ไม่มีรายการค้าง</p>
                            ) : (
                              customer.savedProductIds?.length > 0 && <p className="mt-1 text-xs font-bold text-[#96342F]">{customer.savedProductIds.length} รายการประจำ</p>
                            )}
                            {customer.address && <p className="mt-1 line-clamp-2 text-xs text-[#777]">{customer.address}</p>}
                            {customer.note && <p className="mt-1 line-clamp-2 text-xs text-[#999]">{customer.note}</p>}
                          </div>
                          {!customer.systemProfile && canDeleteCustomers && (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  deleteRegularCustomer(customer.id);
                                }}
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F8ECEB] text-[#B94A43] transition hover:bg-[#EFD4D1]"
                                aria-label={`Delete ${customer.name}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                  </div>
                </div>
            </div>
          </CardContent>
        </Card>

        {showAddCustomerModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
            <Card className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border bg-white shadow-2xl">
              <CardContent className="p-6">
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-2xl font-black uppercase">Save Profile</h3>
                    <p className="mt-1 text-sm text-[#777]">ตั้งชื่อและบันทึกรายการพร้อมราคา/กก. จากบิลปัจจุบัน</p>
                  </div>
                  <button
                    onClick={() => {
                      setShowAddCustomerModal(false);
                      setNewCustomerName("");
                      setNewCustomerNote("");
                      setProfileError("");
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777]"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-black uppercase">ชื่อ Profile / ชื่อลูกค้า</label>
                    <Input
                      id="new-customer-name"
                      defaultValue={newCustomerName}
                      placeholder="เช่น ร้านป้าอร"
                      className="mt-2 h-12 rounded-2xl border-[#DDD] focus-visible:ring-[#96342F]"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-black uppercase">Note</label>
                    <textarea
                      id="new-customer-note"
                      defaultValue={newCustomerNote}
                      placeholder="เช่น ส่งช่วงเย็น / ชอบหมูบด / หมายเหตุพิเศษ"
                      className="mt-2 min-h-[88px] w-full rounded-2xl border border-[#DDD] p-4 outline-none focus:ring-2 focus:ring-[#96342F]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-sm font-black uppercase">รายการที่จะบันทึก</label>
                      <span className="text-xs font-bold text-[#777]">{selectedOrderProducts.length} รายการ</span>
                    </div>
                    <div className="mt-2 max-h-64 space-y-2 overflow-y-auto rounded-2xl bg-[#F7F7F7] p-2">
                      {selectedOrderProducts.map((product) => {
                        const calculated = calculateOrderLine(orderLineItems[product.id]);
                        const profilePrice = calculated.price > 0 ? calculated.price : Number(product.price || 0);
                        return (
                          <div key={product.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5">
                            <span className="min-w-0 truncate text-sm font-black">{product.name}</span>
                            <b className={`shrink-0 text-sm ${profilePrice > 0 ? "text-[#96342F]" : "text-[#B94A43]"}`}>
                              {profilePrice > 0 ? `${formatInputNumber(profilePrice, 2)} บาท/กก.` : "ยังไม่มีราคา"}
                            </b>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {profileError && <p className="rounded-xl bg-[#F8ECEB] px-3 py-2 text-sm font-bold text-[#B94A43]">{profileError}</p>}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowAddCustomerModal(false);
                      setNewCustomerName("");
                      setNewCustomerNote("");
                      setProfileError("");
                    }}
                    className="h-12 rounded-2xl font-black"
                  >
                    ยกเลิก
                  </Button>
                  <Button onClick={saveCustomerProfile} className="h-12 rounded-2xl bg-[#96342F] font-black hover:bg-[#742622]">
                    <Save size={17} className="mr-2" />บันทึก Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {showEditCustomerModal && (() => {
          const editingCustomer = customers.find((customer) => customer.id === editingCustomerId);
          if (!editingCustomer) return null;
          const editingPrices = {
            ...buildDefaultCustomPrices(products),
            ...(editingCustomer.customPrices || {}),
          };

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
              <Card className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border bg-white shadow-2xl">
                <CardContent className="p-6">
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-2xl font-black">แก้ไขโปรไฟล์ลูกค้า</h3>
                      <p className="mt-1 text-sm text-[#777]">แก้ข้อมูลลูกค้าและราคาหมูเฉพาะโปรไฟล์นี้</p>
                    </div>
                    <button
                      onClick={() => {
                        setShowEditCustomerModal(false);
                        setEditingCustomerId(null);
                      }}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777]"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-black uppercase">ชื่อลูกค้า</label>
                      <Input
                        id="edit-customer-name"
                        defaultValue={editingCustomer.name}
                        placeholder="เช่น คุณแดง"
                        className="mt-2 h-12 rounded-2xl border-[#DDD] focus-visible:ring-[#96342F]"
                      />
                    </div>
                  <div>
                    <label className="text-sm font-black uppercase">Note</label>
                    <textarea
                      id="edit-customer-note"
                      defaultValue={editingCustomer.note || ""}
                      placeholder="เช่น ส่งช่วงเย็น / ชอบหมูบด / หมายเหตุพิเศษ"
                      className="mt-2 min-h-[88px] w-full rounded-2xl border border-[#DDD] p-4 outline-none focus:ring-2 focus:ring-[#96342F]"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-black uppercase">ราคาหมูเฉพาะลูกค้า</label>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      {products.map((product) => (
                        <div key={product.id} className="rounded-2xl border border-[#ECECEC] bg-[#F7F7F7] p-3">
                          <label className="text-xs font-black text-[#555]">{product.name}</label>
                          <Input
                            id={`edit-customer-price-${product.id}`}
                            defaultValue={editingPrices[product.id] || product.price}
                            inputMode="decimal"
                            className="mt-2 h-11 rounded-2xl border-[#DDD] bg-white font-black focus-visible:ring-[#96342F]"
                          />
                          <p className="mt-1 text-[11px] font-bold text-[#999]">ราคากลาง {product.price} บาท/กก.</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowEditCustomerModal(false);
                        setEditingCustomerId(null);
                      }}
                      className="h-12 rounded-2xl font-black"
                    >
                      ยกเลิก
                    </Button>
                    <Button onClick={updateRegularCustomer} className="h-12 rounded-2xl bg-[#96342F] font-black hover:bg-[#742622]">
                      บันทึกแก้ไข
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })()}

        {showProductPicker && (
          <div className="fixed inset-0 z-[70] flex items-end bg-black/50 sm:items-center sm:justify-center sm:px-4 sm:py-6">
            <div className="flex h-[88vh] max-h-[94vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:h-[760px] sm:max-h-[88vh] sm:max-w-4xl sm:rounded-3xl">
              <div className="flex items-center justify-between border-b border-[#ECECEC] px-4 py-4 sm:px-6">
                <div>
                  <h2 className="text-xl font-black sm:text-2xl">เพิ่มสินค้า</h2>
                  <p className="text-xs font-bold text-[#777]">เลือกสินค้าเข้ารายการบิล</p>
                </div>
                <button type="button" onClick={() => setShowProductPicker(false)} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F3F3]" aria-label="ปิด">
                  <X size={20} />
                </button>
              </div>

              <div className="border-b border-[#ECECEC] px-4 py-3 sm:px-6">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777]" size={18} />
                  <Input
                    value={productSearch}
                    onChange={(event) => setProductSearch(event.target.value)}
                    placeholder="ค้นหารายการหมู"
                    className="h-12 rounded-xl border-[#DDD] pl-11 focus-visible:ring-[#96342F]"
                    autoFocus
                  />
                </div>
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="หมวดสินค้า">
                  {priceCategories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      role="tab"
                      aria-selected={selectedSellCategory === category.id}
                      onClick={() => {
                        setSelectedSellCategory(category.id);
                        setProductSearch("");
                      }}
                      className={`h-9 shrink-0 rounded-full border px-3 text-xs font-black ${selectedSellCategory === category.id && !normalizedProductSearch ? "border-[#96342F] bg-[#F8ECEB] text-[#96342F]" : "border-[#E5E5E5] bg-white text-[#555]"}`}
                    >
                      {category.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 sm:p-5">
                <div className="grid gap-2 md:grid-cols-2">
                  {visibleSellProducts.map((product) => {
                    const added = Boolean(orderLineItems[product.id]);
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => addProductToOrder(product)}
                        disabled={added}
                        className={`flex min-h-[86px] items-center gap-3 rounded-2xl border p-2 text-left transition ${added ? "border-[#96342F] bg-[#F8ECEB]" : "border-[#E7E7E7] bg-white active:bg-[#F7F7F7]"}`}
                      >
                        <div className="h-[70px] w-[92px] shrink-0 overflow-hidden rounded-xl bg-[#F8ECEB] sm:h-[74px] sm:w-[98px]">
                          <ProductImage type={product.imageKey} label={product.name} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-black lg:text-base">{product.name}</p>
                          <p className="mt-1 text-xs font-bold text-[#777]">{Number(product.price || 0).toLocaleString()} บาท/กก.</p>
                          {product.hasCustomPrice && <p className="mt-0.5 text-[11px] font-bold text-[#96342F]">ราคาประจำลูกค้า</p>}
                        </div>
                        <span className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${added ? "bg-[#96342F] px-3 text-white" : "bg-[#F3F3F3] text-[#96342F]"}`}>
                          {added ? "เพิ่มแล้ว" : <Plus size={17} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {visibleSellProducts.length === 0 && (
                  <div className="py-12 text-center text-sm font-bold text-[#777]">ไม่พบสินค้าที่ค้นหา</div>
                )}
              </div>

              <div className="border-t border-[#ECECEC] p-3 sm:px-6 sm:py-4">
                <Button onClick={() => setShowProductPicker(false)} className="h-12 w-full rounded-xl bg-[#96342F] font-black hover:bg-[#742622]">
                  เสร็จสิ้น · เลือกแล้ว {selectedOrderProducts.length} รายการ
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.12em] text-[#777]">รายการสินค้า</p>
            <h2 className="mt-1 text-xl font-black sm:text-2xl">{selectedOrderProducts.length > 0 ? `${selectedOrderProducts.length} รายการในบิล` : "เริ่มเพิ่มสินค้าในบิล"}</h2>
          </div>
          <Button onClick={() => setShowProductPicker(true)} className="h-11 shrink-0 rounded-xl bg-[#96342F] px-4 font-black hover:bg-[#742622]">
            <Plus size={18} className="mr-2" />เพิ่มสินค้า
          </Button>
        </div>

        <div className="sell-main-grid grid gap-3 pb-28 sm:gap-4 lg:grid-cols-[1fr_390px] lg:gap-6 lg:pb-0">
          <section className="min-w-0 space-y-3">
            {selectedOrderProducts.length === 0 ? (
              <button
                type="button"
                onClick={() => setShowProductPicker(true)}
                className="flex min-h-[150px] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D8D8D8] bg-white p-4 text-center lg:min-h-[210px] lg:rounded-2xl lg:p-6"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F8ECEB] text-[#96342F] lg:h-12 lg:w-12"><Plus size={20} className="lg:h-6 lg:w-6" /></span>
                <b className="mt-2 text-sm lg:mt-3 lg:text-lg">ยังไม่มีรายการสินค้า</b>
                <span className="mt-1 text-xs font-bold text-[#777] lg:text-sm">แตะเพื่อเลือกรายการหมู</span>
              </button>
            ) : (
              selectedOrderProducts.map((product) => renderOrderLineEditor(product))
            )}
          </section>

          <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
            <Card className="rounded-3xl border bg-white shadow-lg">
              <CardContent className="p-5">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-black">รวม</h3>
                    <p className="text-sm text-[#777]">{activeCustomer.name}</p>
                  </div>
                  <ReceiptText style={{ color: appTheme.primary }} size={30} />
                </div>
                <div className="space-y-3">
                  {selectedProducts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed p-6 text-center text-sm text-[#777]">ยังไม่มีรายการสินค้า</div>
                  ) : (
                    selectedProducts.map((product) => (
                      <div key={product.id} className="rounded-2xl border border-[#ECECEC] p-4">
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-black">{product.name}</p>
                            <p className="text-sm text-[#777]">{product.weight.toFixed(3)} กก. x {product.price}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-black">฿{product.amount.toLocaleString()}</p>
                            <button onClick={() => removeProductFromOrder(product.id)} className="mt-2 text-xs font-bold text-[#B94A43]">
                              <Trash2 size={13} className="mr-1 inline" />ลบ
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="mt-5 rounded-2xl bg-[#F7F7F7] p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#777]">รวมสินค้าก่อนปัดเศษ</span>
                    <b>฿{subtotal.toLocaleString()}</b>
                  </div>
                  {roundingAmount > 0 && (
                    <div className="mt-2 flex justify-between text-sm text-[#96342F]">
                      <span>ปัดเศษลง</span>
                      <b>-฿{roundingAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}</b>
                    </div>
                  )}
                  <div className="mt-3 border-t pt-3">
                    <div className="flex items-end justify-between">
                      <div>
                        <b>รวมสุทธิ</b>
                        <p className="text-xs text-[#777]">ปัดจุดทศนิยมลงแล้ว</p>
                      </div>
                      <b className="text-3xl" style={{ color: appTheme.primary }}>฿{netTotal.toLocaleString()}</b>
                    </div>
                  </div>
                </div>
                <Button onClick={() => setPage("checkout")} disabled={selectedProducts.length === 0} className="mt-5 h-12 w-full rounded-2xl text-base font-black uppercase text-white disabled:opacity-50" style={{ backgroundColor: appTheme.primary }}>ไปหน้าสรุปบิล</Button>
                <p className="mt-4 text-center text-xs text-[#777]"><Calculator size={14} className="mr-1 inline" />น้ำหนักแสดง 3 ตำแหน่ง ยอดสุทธิปัดเศษลง</p>
              </CardContent>
            </Card>
          </aside>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#ECECEC] bg-white/95 px-2.5 py-2 shadow-[0_-12px_30px_rgba(0,0,0,0.12)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-3xl items-center gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-black uppercase text-[#777]">
                <ReceiptText size={15} style={{ color: appTheme.primary }} />
                <span>รวม</span>
                <span className="rounded-full bg-[#F3F3F3] px-2 py-0.5">{selectedProducts.length} รายการ</span>
              </div>
              <div className="mt-1 flex items-end justify-between gap-3">
                <span className="text-sm font-bold text-[#555]">{activeCustomer.name}</span>
                <div className="shrink-0 text-right">
                  <b className="block text-xl leading-none" style={{ color: appTheme.primary }}>฿{netTotal.toLocaleString()}</b>
                  <span className="mt-1 block text-[10px] font-bold text-[#777]">ปัดเศษลงแล้ว</span>
                </div>
              </div>
            </div>
            <Button
              onClick={() => setPage("checkout")}
              disabled={selectedProducts.length === 0}
              className="h-10 shrink-0 rounded-xl px-3 text-xs font-black uppercase text-white disabled:opacity-50"
              style={{ backgroundColor: appTheme.primary }}
            >
              สรุปบิล
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  if (page === "checkout") {
    const checkoutDateTime = makeDateWithCurrentTime(checkoutDate);
    const orderId = getNextOrderId(orders, checkoutDateTime);
    return (
      <CheckoutPage
        appShellProps={appShellProps}
        checkoutDate={checkoutDate}
        onCheckoutDateChange={(value) => setCheckoutDate(value || formatDateKey(new Date()))}
        checkoutDateTime={checkoutDateTime}
        orderId={orderId}
        seller={activeSeller}
        customer={activeCustomer}
        products={selectedProducts}
        renderProductImage={(product) => <ProductImage type={product.imageKey} label={product.name} />}
        paymentStatus={paymentStatus}
        onPaymentStatusChange={setPaymentStatus}
        deliveryStatus={deliveryStatus}
        onDeliveryStatusChange={setDeliveryStatus}
        deliveryAddress={deliveryAddress}
        onDeliveryAddressChange={setDeliveryAddress}
        orderNote={orderNote}
        onOrderNoteChange={setOrderNote}
        receiptSurface={<ReceiptSurface receipt={receiptSnapshot || buildCheckoutReceipt(orderId)} />}
        netTotal={netTotal}
        subtotal={subtotal}
        roundingAmount={roundingAmount}
        renderStatusBadge={(value) => <StatusBadge value={value} />}
        onSaveOrder={saveOrder}
        orderSaving={saveOrderBusy}
        onExportPdf={() => exportReceiptPdf(orderId)}
        onPrint={() => printReceipt(orderId)}
        receiptBusy={receiptBusy}
        receiptError={receiptError}
      />
    );
  }

  if (page === "orders") {
    const filters = [["all", "ทั้งหมด"], ["needs_action", "ต้องดำเนินการ"], ["completed", "สำเร็จแล้ว"], ["unpaid", "ยังไม่จ่าย"], ["pending", "รอจัดส่ง"], ["pickup", "รับเอง"], ["delivered", "ส่งแล้ว"], ["cancelled", "ยกเลิก"]];
    const weekDays = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

    return (
      <AppShell {...appShellProps}>
        <div className="mb-2 flex flex-col gap-2 lg:mb-6 lg:gap-4 md:flex-row md:items-center md:justify-between">
          <PageTitle title="รายการติดตามบิล" subtitle={`ดูรายการของ ${formatThaiDate(selectedOrderDate)}`} compact dense />
          <Button onClick={goToFreshSale} variant="outline" className="h-8 rounded-lg border-[#96342F] px-2.5 text-[11px] font-black text-[#96342F] hover:bg-[#F8ECEB] lg:h-12 lg:rounded-2xl lg:px-5 lg:text-sm">
            <ArrowLeft size={14} className="mr-1.5 lg:mr-2 lg:h-[18px] lg:w-[18px]" />
            กลับไปเลือกรายการ
          </Button>
        </div>
        <ReceiptSurface receipt={receiptSnapshot} />
        {receiptError && (
          <p className="mb-3 rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-xs font-bold text-[#B94A43] lg:rounded-2xl lg:px-4 lg:py-3 lg:text-sm">
            PDF: {receiptError}
          </p>
        )}

        <div className="grid min-w-0 items-start gap-3 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[390px_minmax(0,1fr)]">
          <Card className="w-full self-start rounded-xl border bg-white shadow-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:w-[380px] lg:overflow-y-auto lg:rounded-3xl lg:overscroll-contain xl:w-[390px]">
            <CardContent className="p-3 lg:p-5">
              <div className="mb-2 flex items-center justify-between gap-2 lg:mb-4 lg:gap-3">
                <button
                  onClick={() => setSelectedOrderDate(shiftMonth(selectedOrderDate, -1))}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] hover:bg-[#F8ECEB] hover:text-[#96342F] lg:h-10 lg:w-10"
                  aria-label="Previous month"
                >
                  <ArrowLeft size={15} />
                </button>
                <div className="text-center">
                  <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#96342F] lg:text-xs lg:tracking-[0.18em]">Calendar</p>
                  <h3 className="text-base font-black lg:text-2xl">{formatThaiMonth(selectedOrderDate)}</h3>
                </div>
                <button
                  onClick={() => setSelectedOrderDate(shiftMonth(selectedOrderDate, 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] hover:bg-[#F8ECEB] hover:text-[#96342F] lg:h-10 lg:w-10"
                  aria-label="Next month"
                >
                  <ArrowRight size={15} />
                </button>
              </div>

              <Button
                onClick={() => setSelectedOrderDate(formatDateKey(new Date()))}
                variant="outline"
                className="mb-2 h-8 w-full rounded-lg border-[#96342F] text-[11px] font-black text-[#96342F] hover:bg-[#F8ECEB] lg:mb-4 lg:h-11 lg:rounded-2xl lg:text-sm"
              >
                <CalendarDays size={13} className="mr-1.5 lg:mr-2 lg:h-[17px] lg:w-[17px]" />
                วันนี้
              </Button>

              <div className="grid grid-cols-7 gap-1 text-center text-[9px] font-black text-[#777] lg:gap-2 lg:text-xs">
                {weekDays.map((day) => (
                  <div key={day} className="py-0.5 lg:py-2">{day}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 lg:gap-2">
                {calendarDays.map((day, index) =>
                  day ? (
                    <button
                      key={day.key}
                      onClick={() => setSelectedOrderDate(day.key)}
                      className={`relative min-h-9 rounded-lg border p-1 text-left transition lg:min-h-[58px] lg:rounded-2xl lg:p-2 ${
                        day.key === selectedOrderDate
                          ? "border-[#96342F] bg-[#F8ECEB] text-[#742622]"
                          : day.summary
                            ? "border-[#D9AAA6] bg-white text-[#222] hover:bg-[#FCF8F7]"
                            : "border-[#ECECEC] bg-white text-[#999] hover:bg-[#F7F7F7]"
                      }`}
                    >
                      <span className="text-[10px] font-black lg:text-sm">{day.day}</span>
                      {day.isToday && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#2563EB] lg:right-2 lg:top-2 lg:h-2 lg:w-2" />}
                      {day.summary && (
                        <span className="mt-0.5 block rounded-full bg-[#96342F] px-1 py-px text-center text-[8px] font-black text-white lg:mt-2 lg:px-2 lg:py-0.5 lg:text-[10px]">
                          {day.summary.count > 9 ? "9+" : day.summary.count} บิล
                        </span>
                      )}
                    </button>
                  ) : (
                    <div key={`blank-${index}`} />
                  )
                )}
              </div>
            </CardContent>
          </Card>

          <div className="min-w-0 space-y-3 lg:space-y-5">
            <div className="grid grid-cols-4 gap-1.5 lg:gap-3">
              <InfoBox label="จำนวนบิล" value={`${selectedDaySummary.count} บิล`} compact />
              <InfoBox label="ยอดรวม" value={`฿${selectedDaySummary.total.toLocaleString()}`} compact />
              <InfoBox label="ยังไม่จ่าย" value={`${selectedDaySummary.unpaid} บิล`} compact />
              <InfoBox label="รอจัดส่ง" value={`${selectedDaySummary.pending} บิล`} compact />
            </div>

            <Card className="min-w-0 overflow-hidden rounded-xl border bg-white shadow-sm lg:rounded-3xl">
              <CardContent className="min-w-0 space-y-2 p-3 lg:space-y-4 lg:p-5">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#777] lg:left-4" size={15} />
                  <Input value={orderSearch} onChange={(event) => setOrderSearch(event.target.value)} placeholder="ค้นหาเลขบิล ลูกค้า หรือผู้ขาย" className="h-8 rounded-lg border-[#DDD] pl-8 text-[11px] focus-visible:ring-[#96342F] lg:h-12 lg:rounded-2xl lg:pl-12 lg:text-base" />
                </div>
                <div className="flex max-w-full gap-1.5 overflow-x-auto pb-1 lg:flex-wrap lg:gap-2 lg:overflow-visible lg:pb-0">
                  {filters.map(([id, label]) => (
                    <button key={id} onClick={() => setOrderFilter(id)} className={`h-7 shrink-0 rounded-full px-2.5 text-[10px] font-bold lg:h-auto lg:px-4 lg:py-2 lg:text-sm ${orderFilter === id ? "bg-[#96342F] text-white" : "bg-[#F3F3F3] text-[#777]"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {filteredOrders.length === 0 ? (
              <Card className="rounded-xl border border-dashed bg-white shadow-sm lg:rounded-3xl">
                <CardContent className="p-5 text-center lg:p-10">
                  <CalendarDays className="mx-auto mb-2 h-5 w-5 text-[#96342F] lg:mb-3 lg:h-[34px] lg:w-[34px]" />
                  <h3 className="text-sm font-black lg:text-xl">ไม่มีบิลในวันที่เลือก</h3>
                  <p className="mt-1 text-[11px] text-[#777] lg:mt-2 lg:text-sm">ลองเลือกวันอื่น หรือปรับ filter/search ด้านบน</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-2 lg:grid-cols-2 lg:gap-4">
                {filteredOrders.map((order) => {
                  const orderSynced = isOrderSynced(order);
                  return (
                  <Card key={order.syncClientId || order.orderId} className={`rounded-xl border bg-white shadow-sm lg:rounded-3xl ${order.sheetSyncStatus === "failed" ? "border-[#D9AAA6]" : ""}`}>
                    <CardContent className="p-3 lg:p-5">
                      <div className="mb-2 flex items-start justify-between gap-2 lg:mb-4 lg:gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 lg:gap-2">
                            <h3 className="text-sm font-black lg:text-xl">{order.orderId}</h3>
                            <OrderSyncBadge order={order} />
                          </div>
                          <p className="mt-0.5 text-[10px] text-[#777] lg:mt-1 lg:text-sm">{order.customerName} · {order.time} · {order.seller}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-base font-black text-[#96342F] lg:text-2xl">฿{order.total.toLocaleString()}</p>
                          <StatusBadge value={order.orderStatus} compact />
                        </div>
                      </div>
                      <div className="mb-2 flex flex-wrap gap-1.5 lg:mb-4 lg:gap-2"><StatusBadge value={order.paymentStatus} compact /><StatusBadge value={order.deliveryStatus} compact /></div>
                      {order.sheetSyncStatus === "pending" && (
                        <p className="mb-2 rounded-lg bg-[#EFF6FF] px-2 py-1.5 text-[10px] font-bold text-[#2563EB] lg:mb-3 lg:rounded-xl lg:px-3 lg:py-2 lg:text-xs">
                          กำลังบันทึกบิลลง Google Sheets...
                        </p>
                      )}
                      {order.sheetSyncStatus === "failed" && (
                        <div className="mb-2 rounded-lg bg-[#F8ECEB] px-2 py-1.5 text-[10px] font-bold text-[#B94A43] lg:mb-3 lg:rounded-xl lg:px-3 lg:py-2 lg:text-xs">
                          <p>บันทึกลง Google Sheets ไม่สำเร็จ: {order.sheetSyncError || "ไม่ทราบสาเหตุ"}</p>
                          <Button onClick={() => retrySyncOrder(order.orderId)} className="mt-2 h-7 rounded-lg bg-[#96342F] px-2 text-[10px] font-black hover:bg-[#742622] lg:h-9 lg:rounded-xl lg:px-3 lg:text-xs">
                            ลองบันทึกอีกครั้ง
                          </Button>
                        </div>
                      )}
                      {(order.paymentStatus === "unpaid" || order.deliveryStatus === "pending") && (
                        <div className="mb-2 flex flex-wrap gap-1.5 sm:gap-2">
                          {order.paymentStatus === "unpaid" && <Button onClick={() => markPaid(order.orderId)} disabled={!orderSynced} className="h-7 rounded-lg bg-[#22C55E] px-2 text-[10px] font-bold hover:bg-[#16A34A] disabled:opacity-45 lg:h-10 lg:rounded-xl lg:px-3 lg:text-sm"><CheckCircle2 size={12} className="mr-1 lg:mr-1.5 lg:h-[15px] lg:w-[15px]" />ติ๊กจ่ายแล้ว</Button>}
                          {order.deliveryStatus === "pending" && <Button onClick={() => markDelivered(order.orderId)} disabled={!orderSynced} className="h-7 rounded-lg bg-[#F59E0B] px-2 text-[10px] font-bold hover:bg-[#D97706] disabled:opacity-45 lg:h-10 lg:rounded-xl lg:px-3 lg:text-sm"><Truck size={12} className="mr-1 lg:mr-1.5 lg:h-[15px] lg:w-[15px]" />ติ๊กส่งแล้ว</Button>}
                        </div>
                      )}
                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                        <Button onClick={() => openSavedOrder(order.orderId)} variant="outline" className="h-7 gap-1 whitespace-nowrap rounded-lg px-1 text-[9px] font-black lg:h-10 lg:gap-2 lg:rounded-xl lg:px-3 lg:text-sm"><FileText size={12} className="shrink-0 lg:h-[15px] lg:w-[15px]" />ดูบิล</Button>
                        <Button onClick={() => printSavedReceipt(order)} variant="outline" className="h-7 gap-1 whitespace-nowrap rounded-lg px-1 text-[9px] font-black lg:h-10 lg:gap-2 lg:rounded-xl lg:px-3 lg:text-sm"><Printer size={12} className="shrink-0 lg:h-[15px] lg:w-[15px]" />พิมพ์ซ้ำ</Button>
                        <Button onClick={() => exportSavedReceiptPdf(order)} disabled={receiptBusy} variant="outline" className="h-7 gap-1 whitespace-nowrap rounded-lg px-1 text-[9px] font-black disabled:opacity-50 lg:h-10 lg:gap-2 lg:rounded-xl lg:px-3 lg:text-sm"><FileText size={12} className="shrink-0 lg:h-[15px] lg:w-[15px]" />ดาวน์โหลด</Button>
                      </div>
                    </CardContent>
                  </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {selectedViewOrderId && (() => {
          const viewingOrder = orders.find((order) => order.orderId === selectedViewOrderId);
          if (!viewingOrder) return null;

          const modalItems = viewingOrder.items || [];
          const modalSubtotal = modalItems.reduce((sum, item) => sum + Number(item.amount || 0), 0);
          const modalTotal = Math.floor(modalSubtotal);
          const modalRoundingAmount = modalSubtotal - modalTotal;
          const viewingOrderSynced = isOrderSynced(viewingOrder);

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-2 py-2 sm:px-4 sm:py-6">
              <Card className="max-h-[96vh] w-full max-w-4xl overflow-y-auto rounded-xl border bg-white shadow-2xl lg:max-h-[92vh] lg:rounded-3xl">
                <CardContent className="p-3 lg:p-6">
                  <div className="mb-3 flex items-start justify-between gap-2 sm:mb-5 sm:gap-3">
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#96342F] sm:text-xs sm:tracking-[0.25em]">Saved Order</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 sm:mt-1">
                        <h3 className="text-lg font-black sm:text-3xl">{viewingOrder.orderId}</h3>
                        <OrderSyncBadge order={viewingOrder} />
                      </div>
                      <p className="mt-0.5 text-[10px] text-[#777] sm:mt-1 sm:text-sm">{viewingOrder.customerName} · {viewingOrder.time} · ผู้ขาย {viewingOrder.seller}</p>
                    </div>
                    <button onClick={closeSavedOrder} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777] sm:h-10 sm:w-10">
                      <X size={16} />
                    </button>
                  </div>

                  <div className="grid gap-3 lg:grid-cols-[1fr_320px] lg:gap-6">
                    <div className="space-y-3 sm:space-y-5">
                      <div>
                        <h4 className="mb-2 text-sm font-black sm:mb-3 sm:text-xl">แก้ไขรายการสินค้า</h4>
                        <div className="space-y-2 sm:space-y-3">
                          {modalItems.map((item) => (
                            <div key={item.productId} className="grid grid-cols-[1fr_110px] items-center gap-2 rounded-xl border border-[#ECECEC] p-2 sm:gap-3 sm:rounded-2xl sm:p-4 md:grid-cols-[1fr_180px]">
                              <div>
                                <p className="text-xs font-black lg:text-base">{item.name}</p>
                                <p className="text-[9px] text-[#777] sm:text-sm">ราคา {item.price} บาท/กก. · {Number(item.weight || 0).toFixed(3)} กก.</p>
                              </div>
                              <div>
                                <label className="mb-0.5 block text-[9px] font-black uppercase text-[#777] sm:mb-1 sm:text-xs">ยอดเงิน</label>
                                <Input
                                  id={`edit-order-item-${viewingOrder.orderId}-${item.productId}`}
                                  defaultValue={item.amount}
                                  inputMode="decimal"
                                  className="h-8 rounded-lg border-[#DDD] text-xs font-black focus-visible:ring-[#96342F] lg:h-12 lg:rounded-2xl lg:text-lg"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:gap-5">
                        <div>
                          <h4 className="mb-1.5 text-xs font-black sm:mb-3 sm:text-lg">สถานะชำระเงิน</h4>
                          <div className="grid gap-1.5 sm:gap-3">
                            {[
                              ["paid", "จ่ายแล้ว"],
                              ["unpaid", "ยังไม่จ่าย"],
                            ].map(([value, label]) => (
                              <label key={value} className="flex cursor-pointer items-center justify-between rounded-lg border border-[#ECECEC] p-2 text-[10px] font-black lg:rounded-2xl lg:p-4 lg:text-base">
                                <span>{label}</span>
                                <input name={`edit-payment-${viewingOrder.orderId}`} type="radio" defaultChecked={viewingOrder.paymentStatus === value} value={value} />
                              </label>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h4 className="mb-1.5 text-xs font-black sm:mb-3 sm:text-lg">สถานะจัดส่ง</h4>
                          <div className="grid gap-1.5 sm:gap-3">
                            {[
                              ["pickup", "รับเอง"],
                              ["pending", "รอจัดส่ง"],
                              ["delivered", "ส่งแล้ว"],
                            ].map(([value, label]) => (
                              <label key={value} className="flex cursor-pointer items-center justify-between rounded-lg border border-[#ECECEC] p-2 text-[10px] font-black lg:rounded-2xl lg:p-4 lg:text-base">
                                <span>{label}</span>
                                <input name={`edit-delivery-${viewingOrder.orderId}`} type="radio" defaultChecked={viewingOrder.deliveryStatus === value} value={value} />
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 sm:space-y-3">
                        <textarea
                          id={`edit-delivery-address-${viewingOrder.orderId}`}
                          defaultValue={viewingOrder.deliveryAddress || ""}
                          placeholder="ที่อยู่จัดส่ง / หมายเหตุการส่ง"
                          className="min-h-[58px] w-full rounded-lg border border-[#DDD] p-2 text-xs outline-none focus:ring-2 focus:ring-[#96342F] lg:min-h-[90px] lg:rounded-2xl lg:p-4 lg:text-base"
                        />
                        <textarea
                          id={`edit-order-note-${viewingOrder.orderId}`}
                          defaultValue={viewingOrder.note || ""}
                          placeholder="หมายเหตุในบิล"
                          className="min-h-[58px] w-full rounded-lg border border-[#DDD] p-2 text-xs outline-none focus:ring-2 focus:ring-[#96342F] lg:min-h-[90px] lg:rounded-2xl lg:p-4 lg:text-base"
                        />
                      </div>
                    </div>

                    <aside className="rounded-xl bg-[#F7F7F7] p-3 lg:rounded-3xl lg:p-5">
                      <h4 className="text-sm font-black sm:text-xl">สรุปบิลเดิม</h4>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:mt-4 sm:block sm:space-y-3">
                        <InfoBox label="ลูกค้า" value={viewingOrder.customerName} compact />
                        <InfoBox label="ที่อยู่จัดส่ง" value={viewingOrder.deliveryAddress || "-"} compact />
                        <div className="rounded-lg bg-white p-2 sm:rounded-2xl sm:p-4">
                          <p className="text-[9px] text-[#777] sm:text-sm">ยอดรวมเดิม</p>
                          <p className="text-lg font-black text-[#96342F] sm:mt-1 sm:text-3xl">฿{viewingOrder.total.toLocaleString()}</p>
                        </div>
                        <div className="rounded-lg bg-white p-2 sm:rounded-2xl sm:p-4">
                          <p className="text-[9px] text-[#777] sm:text-sm">ยอดรวมจากรายการปัจจุบัน</p>
                          <p className="text-base font-black sm:mt-1 sm:text-2xl">฿{modalTotal.toLocaleString()}</p>
                          {modalRoundingAmount > 0 && (
                            <p className="mt-1 text-xs font-bold text-[#96342F]">
                              ปัดเศษลง -฿{modalRoundingAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-[#777]">ยอดที่บันทึกจะปัดจุดทศนิยมลง</p>
                        </div>
                        <div className="col-span-2 flex flex-wrap gap-1.5 sm:gap-2"><StatusBadge value={viewingOrder.paymentStatus} compact /><StatusBadge value={viewingOrder.deliveryStatus} compact /></div>
                      </div>
                      {!viewingOrderSynced && (
                        <p className="mt-3 rounded-xl bg-[#EFF6FF] px-3 py-2 text-xs font-bold text-[#2563EB]">
                          บิลนี้ยังไม่ซิงก์สำเร็จ แก้ไขสถานะ/รายการได้หลังบันทึกลง Google Sheets แล้ว
                        </p>
                      )}

                      <div className="mt-3 grid gap-2 sm:mt-6 sm:gap-3">
                        {viewingOrder.sheetSyncStatus === "failed" && (
                          <Button
                            onClick={() => retrySyncOrder(viewingOrder.orderId)}
                            className="h-9 rounded-lg bg-[#96342F] text-xs font-black hover:bg-[#742622] lg:h-12 lg:rounded-2xl lg:text-sm"
                          >
                            ลองบันทึกลงชีทอีกครั้ง
                          </Button>
                        )}
                        <Button
                          onClick={() => updateSavedOrder(viewingOrder.orderId)}
                          disabled={updatingOrderId === viewingOrder.orderId || !viewingOrderSynced}
                          className="h-9 rounded-lg bg-[#96342F] text-xs font-black hover:bg-[#742622] disabled:opacity-60 lg:h-12 lg:rounded-2xl lg:text-sm"
                        >
                          {updatingOrderId === viewingOrder.orderId ? "กำลังบันทึกลงชีท..." : "บันทึกแก้ไขบิล"}
                        </Button>
                        {syncStatus.error && (
                          <p className="rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-sm font-bold text-[#B94A43]">
                            บันทึกไม่สำเร็จ: {syncStatus.error}
                          </p>
                        )}
                        <div className="grid grid-cols-2 gap-2 sm:gap-3">
                          <Button onClick={() => printSavedReceipt(viewingOrder)} variant="outline" className="h-9 rounded-lg px-2 text-xs font-black lg:h-12 lg:rounded-2xl lg:text-sm">
                            <Printer size={17} className="mr-2" />
                            พิมพ์ซ้ำ
                          </Button>
                          <Button onClick={() => exportSavedReceiptPdf(viewingOrder)} disabled={receiptBusy} variant="outline" className="h-9 rounded-lg px-2 text-xs font-black disabled:opacity-50 lg:h-12 lg:rounded-2xl lg:text-sm">
                            <FileText size={17} className="mr-2" />
                            ดาวน์โหลด
                          </Button>
                        </div>
                        {receiptError && (
                          <p className="rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-xs font-bold text-[#B94A43]">
                            PDF: {receiptError}
                          </p>
                        )}
                        <Button onClick={closeSavedOrder} variant="outline" className="h-9 rounded-lg text-xs font-black lg:h-12 lg:rounded-2xl lg:text-sm">
                          ปิด
                        </Button>
                      </div>
                    </aside>
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })()}
      </AppShell>
    );
  }

  if (page === "prices") {
    if (!canManagePrices) return null;
    return (
      <PricesPage
        appShellProps={appShellProps}
        categories={priceCategories}
        products={products}
        selectedCategory={selectedPriceCategory}
        onCategoryChange={setSelectedPriceCategory}
        search={priceSearch}
        onSearchChange={setPriceSearch}
        draftPrices={draftPrices}
        onDraftPriceChange={(productId, value) => {
          setDraftPrices((current) => ({ ...current, [productId]: value }));
        }}
        onCopyPreviousPrices={copyLastWeekPrices}
        onSaveAllPrices={saveAllDraftPrices}
        onSaveProductPrice={updateProductPrice}
        renderProductImage={(product) => <ProductImage type={product.imageKey} label={product.name} />}
      />
    );
  }

  if (page === "dashboard") {
    return (
      <DashboardPage
        appShellProps={appShellProps}
        dashboard={dashboard}
        averageBill={averageBill}
        totalKg={totalKg}
        dashboardRange={dashboardRange}
        onDashboardRangeChange={setDashboardRange}
        salesTrendData={salesTrendData}
        salesHeatmapData={salesHeatmapData}
        onSelectOrderDate={(dateKey) => {
          setSelectedOrderDate(dateKey);
          setPage("orders");
        }}
        topCustomerData={topCustomerData}
        productSalesData={productSalesData}
        unpaidOrders={unpaidOrders}
        todayDeliveryChartData={todayDeliveryChartData}
        pendingDeliveryOrders={pendingDeliveryOrders}
        sellerSalesData={sellerSalesData}
        paymentChartData={paymentChartData}
        deliveryChartData={deliveryChartData}
        hourlySalesData={hourlySalesData}
        orders={orders}
        renderStatusBadge={(value) => <StatusBadge key={value} value={value} />}
      />
    );
  }

  return null;
}




