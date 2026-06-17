import React, { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  Store,
  UserRound,
  LockKeyhole,
  ArrowLeft,
  ArrowRight,
  Search,
  Plus,
  ReceiptText,
  Scale,
  Trash2,
  Pencil,
  Calculator,
  BadgeDollarSign,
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
  createOrder as createSheetOrder,
  deleteCustomer as deleteSheetCustomer,
  deleteSeller as deleteSheetSeller,
  getInitialData,
  isGoogleSheetsConfigured,
  updateOrderStatus as updateSheetOrderStatus,
  updateProductPrice as updateSheetProductPrice,
  upsertCustomer as upsertSheetCustomer,
  upsertSeller as upsertSheetSeller,
} from "@/services/googleSheetsApi";

const SHEETS_CACHE_KEY = "pork-pos-google-sheets-cache-v5";
const HERO_SLIDES = [
  { src: "/hero-pork-belly-new.jpg", alt: "หมูสามชั้นสด", position: "center 52%" },
  { src: "/hero-pork-loin-new.webp", alt: "สันนอกหมูสด", position: "center 50%" },
  { src: "/hero-pork-cuts-new.jpg", alt: "เนื้อหมูตัดชิ้นสด", position: "center 48%" },
  { src: "/hero-pork-ribs-new.jpg", alt: "ซี่โครงหมูสด", position: "center 52%" },
];

function AppShell({ header, mobileNavOpen, navItems, onNavigate, onCloseMobileNav, children }) {
  return (
    <main className="min-h-screen bg-[#F8F8F8] text-[#222]">
      {header}

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 md:hidden">
          <div className="ml-auto h-full w-[82%] max-w-sm rounded-l-3xl bg-white p-5 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-lg font-bold">เมนู</p>
              <button onClick={onCloseMobileNav} className="rounded-full bg-gray-100 p-2">
                <X size={20} />
              </button>
            </div>
            <div className="grid gap-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.id} onClick={() => onNavigate(item.id)} className="flex items-center gap-3 rounded-2xl bg-[#F7F7F7] p-4 text-left font-bold">
                    <Icon size={20} />
                    {item.label}
                  </button>
                );
              })}
              <button onClick={() => onNavigate("login")} className="flex items-center gap-3 rounded-2xl bg-[#F8ECEB] p-4 text-left font-bold text-[#96342F]">
                <UserRound size={20} />
                เปลี่ยนผู้ขาย
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">{children}</div>
    </main>
  );
}

export default function PorkPOSFrontend() {
  const defaultSellers = [
    { id: "S003", name: "Admin", role: "Admin", todayOrders: 31, pin: "0000" },
  ];

  const defaultCustomers = [
    {
      id: "C001",
      name: "คุณแดง",
      address: "ตลาดเช้า ซอย 4",
      customPrices: {},
      note: "ส่งช่วงเย็น",
    },
    {
      id: "C002",
      name: "ร้านป้าอร",
      address: "ร้านอาหารปากซอย",
      customPrices: {},
      note: "รับทุกวันจันทร์",
    },
    {
      id: "C003",
      name: "คุณบอย",
      address: "หมู่บ้านสวนดี",
      customPrices: {},
      note: "ชอบหมูบด",
    },
  ];

  const priceCategories = [
    { id: "primary", label: "ชิ้นส่วนหลัก", imageKey: "loin", description: "เนื้อหลัก ยอดขายประจำ", items: ["อะไหล่", "เล้ง", "ซี่โครง", "ซี่โครงอ่อน", "สันนอก", "สันใน", "สันคอ", "สามชั้น", "สะโพกชายสัน", "คอหมู"] },
    { id: "bone-skin", label: "ขา/กระดูก/หนัง", imageKey: "leg", description: "ขา หนัง มัน กระดูก", items: ["กระดูกอ่อน/แก้ว", "มัน", "ขาเลาะ", "ขาหน้า", "ขาหลัง", "คากิ", "คาจัก", "หนังสด", "หนังเผา", "น้ำมันแห"] },
    { id: "cut-minced", label: "บด/หั่น", imageKey: "minced", description: "บด หั่น และแต่งชิ้น", items: ["บดหยาบ", "บดละเอียด", "หั่นหน้า", "หั่นสะโพก", "บะแซะ"] },
    { id: "trim", label: "ลูก/เศษแต่ง", imageKey: "belly", description: "ลูกสินค้าและเศษแต่ง", items: ["ลูกๆสามชั้น", "ลูกๆเนื้อขา", "ลูกสันใน"] },
    { id: "offal", label: "เครื่องใน", imageKey: "ribs", description: "เครื่องในสดและลวก", items: ["ไส้อ่อน", "ตับ", "แก้ม", "ลิ้น", "หัวใจ", "กะเพาะสด", "กะเพาะลวก", "เซี่ยงจี๊", "หัวไส้"] },
    { id: "processed", label: "แปรรูป", imageKey: "minced", description: "พร้อมปรุงและแปรรูป", items: ["หมูหมัก", "หมูเด้ง", "ลูกชิ้น", "กุนเชียง"] },
    { id: "shabu-grill", label: "ชาบู/ปิ้งย่าง", imageKey: "neck", description: "ถาด ชาบู ปิ้งย่าง", items: ["สันคอชาบูถาดใหญ่", "สามชั้นชาบูถาดใหญ่", "สันนอกชาบูถาดใหญ่", "สามชั้นปิ้งย่าง", "สันคอปิ้งย่าง", "สันคอชาบูถาดเล็ก", "สามชั้นชาบูถาดเล็ก"] },
    { id: "addon", label: "ของเสริม", imageKey: "belly", description: "สินค้าเสริมในออเดอร์", items: ["นารูโตะ", "เบค่อน", "เต้าหู้ชีส"] },
  ];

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
        imageKey: category.imageKey,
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
  const [showAddSellerModal, setShowAddSellerModal] = useState(false);
  const [showEditSellerModal, setShowEditSellerModal] = useState(false);
  const [editingSellerId, setEditingSellerId] = useState(null);
  const [newSellerName, setNewSellerName] = useState("");
  const [newSellerPin, setNewSellerPin] = useState("");
  const [customers, setCustomers] = useState(defaultCustomers);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showEditCustomerModal, setShowEditCustomerModal] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerAddress, setNewCustomerAddress] = useState("");
  const [newCustomerNote, setNewCustomerNote] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState("C001");
  const [customerSearch, setCustomerSearch] = useState("");
  const [products, setProducts] = useState(defaultProducts);
  const [selectedSellCategory, setSelectedSellCategory] = useState("primary");
  const [selectedPriceCategory, setSelectedPriceCategory] = useState(null);
  const [draftPrices, setDraftPrices] = useState(() => {
    const initial = {};
    defaultProducts.forEach((product) => {
      initial[product.id] = String(product.price);
    });
    return initial;
  });
  const [orderItems, setOrderItems] = useState(() => buildEmptyProductAmounts(defaultProducts));
  const [draftOrderItems, setDraftOrderItems] = useState(() => buildEmptyProductAmounts(defaultProducts));
  const [paymentStatus, setPaymentStatus] = useState("paid");
  const [deliveryStatus, setDeliveryStatus] = useState("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderNote, setOrderNote] = useState("");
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
  const [syncStatus, setSyncStatus] = useState({
    enabled: sheetsEnabled,
    loading: false,
    error: "",
    lastSyncedAt: "",
  });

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

    const cachedData = readSheetsCache();
    if (cachedData) {
      applyInitialData(cachedData);
      setSyncStatus((current) => ({
        ...current,
        lastSyncedAt: cachedData.cachedAtLabel || "cached",
      }));
    }

    setSyncStatus((current) => ({ ...current, loading: true, error: "" }));

    getInitialData()
      .then((data) => {
        applyInitialData(data);
        writeSheetsCache(data);
        markSynced();
      })
      .catch((error) => markSyncError(error))
      .finally(() => {
        setSyncStatus((current) => ({ ...current, loading: false }));
      });
  }, [sheetsEnabled]);

  const activeSeller = sellers.find((seller) => seller.id === selectedSeller) || sellers[0];
  const activeCustomer = customers.find((customer) => customer.id === selectedCustomer) || customers[0];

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

  const selectedProducts = effectiveProducts
    .map((product) => {
      const amount = Number(orderItems[product.id] || 0);
      const weight = amount > 0 && product.price > 0 ? amount / product.price : 0;
      return { ...product, amount, weight };
    })
    .filter((product) => product.amount > 0);
  const visibleSellProducts = effectiveProducts.filter((product) => product.category === selectedSellCategory);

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

  const navItems = [
    { id: "sell", label: "ขายใหม่", icon: ShoppingBasket },
    { id: "orders", label: "ติดตามบิล", icon: ClipboardList },
    { id: "prices", label: "ตั้งราคา", icon: Settings },
    { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  ];

  const filteredCustomers = customers.filter((customer) => {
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
  const salesHeatmapData = Array.from({ length: 30 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (29 - index));
    const key = formatDateKey(date);
    const dateSummary = orderDateSummary[key] || { count: 0, total: 0 };
    return {
      key,
      day: date.getDate(),
      label: date.toLocaleDateString("th-TH", { day: "numeric", month: "short" }),
      total: dateSummary.total,
      count: dateSummary.count,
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

  function buildDraftPrices(productRows) {
    return productRows.reduce((draft, product) => {
      draft[product.id] = String(product.price || 0);
      return draft;
    }, {});
  }

  function buildEmptyProductAmounts(productRows) {
    return productRows.reduce((items, product) => {
      items[product.id] = "";
      return items;
    }, {});
  }

  function buildDefaultCustomPrices(productRows = products) {
    return productRows.reduce((prices, product) => {
      prices[product.id] = Number(product.price || 0);
      return prices;
    }, {});
  }

  function parseCustomPrices(value) {
    if (!value) return {};
    const rawPrices = typeof value === "string" ? safeJsonParse(value, {}) : value;
    if (!rawPrices || typeof rawPrices !== "object") return {};

    return Object.keys(rawPrices).reduce((prices, productId) => {
      const price = Number(rawPrices[productId] || 0);
      if (price > 0) prices[productId] = price;
      return prices;
    }, {});
  }

  function safeJsonParse(value, fallback) {
    try {
      return JSON.parse(value);
    } catch (error) {
      return fallback;
    }
  }

  function readCustomerPriceInputs(prefix) {
    return products.reduce((prices, product) => {
      const input = document.getElementById(`${prefix}-${product.id}`);
      const rawValue = String(input ? input.value : product.price).replace(/[^0-9.]/g, "");
      const price = Number(rawValue || product.price || 0);
      prices[product.id] = price;
      return prices;
    }, {});
  }

  function serializeCustomPrices(prices) {
    return JSON.stringify(prices || {});
  }

  function parseAmountExpression(value) {
    return String(value || "")
      .split("+")
      .map((part) => Number(part.replace(/[^0-9.]/g, "")))
      .filter((amount) => Number.isFinite(amount) && amount > 0)
      .reduce((sum, amount) => sum + amount, 0);
  }

  function normalizeSellers(rows = []) {
    return uniqueById(rows).map((seller) => ({
      ...seller,
      id: String(seller.id || ""),
      name: String(seller.name || ""),
      role: String(seller.role || "Seller"),
      todayOrders: Number(seller.todayOrders || 0),
      pin: String(seller.pin || ""),
    }));
  }

  function normalizeCustomers(rows = []) {
    return uniqueById(rows).map((customer) => ({
      ...customer,
      id: String(customer.id || ""),
      name: String(customer.name || ""),
      address: String(customer.address || ""),
      note: String(customer.note || ""),
      customPrices: parseCustomPrices(customer.customPrices),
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
            imageKey: String(product.imageKey || "belly"),
            category: String(product.category || productCategoryByName[product.name] || "primary"),
          };
    });

    const sheetProductIds = new Set(sheetProducts.map((product) => product.id));
    const missingProducts = defaultProducts.filter((product) => !sheetProductIds.has(product.id));
    return [...sheetProducts, ...missingProducts];
  }

  function uniqueById(rows = []) {
    const byId = new Map();
    rows.forEach((row) => {
      if (!row?.id) return;
      byId.set(String(row.id), row);
    });
    return Array.from(byId.values());
  }

  function getNextEntityId(rows, prefix) {
    const maxNumber = rows.reduce((max, row) => {
      const id = String(row?.id || "");
      if (!id.startsWith(prefix)) return max;

      const numericPart = Number(id.slice(prefix.length));
      return Number.isFinite(numericPart) ? Math.max(max, numericPart) : max;
    }, 0);

    return `${prefix}${String(maxNumber + 1).padStart(3, "0")}`;
  }

  function normalizeOrders(rows = []) {
    return rows.map((order) => ({
      ...order,
      orderId: String(order.orderId || ""),
      time: String(order.time || ""),
      seller: String(order.seller || ""),
      customerName: String(order.customerName || ""),
      paymentStatus: String(order.paymentStatus || ""),
      deliveryStatus: String(order.deliveryStatus || ""),
      orderStatus: String(order.orderStatus || ""),
      deliveryAddress: String(order.deliveryAddress || ""),
      note: String(order.note || ""),
      total: Number(order.total || 0),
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

  function formatDateKey(dateInput) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(date.getTime())) return formatDateKey(new Date());

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function getOrderDateKey(order) {
    const dateSource = order.createdAt || order.updatedAt;
    if (dateSource) {
      const date = new Date(dateSource);
      if (!Number.isNaN(date.getTime())) return formatDateKey(date);
    }

    const idDate = String(order.orderId || "").match(/(\d{4})(\d{2})(\d{2})/);
    if (idDate) return `${idDate[1]}-${idDate[2]}-${idDate[3]}`;

    return formatDateKey(new Date());
  }

  function formatOrderDatePart(dateInput = new Date()) {
    return formatDateKey(dateInput).replace(/-/g, "");
  }

  function getNextOrderId(dateInput = new Date()) {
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

  function formatThaiDate(dateKey) {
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

  function formatThaiMonth(dateKey) {
    const [year, month] = String(dateKey).split("-").map(Number);
    const date = new Date(year, month - 1, 1);
    if (Number.isNaN(date.getTime())) return dateKey;

    return date.toLocaleDateString("th-TH", {
      month: "long",
      year: "numeric",
    });
  }

  function shiftMonth(dateKey, delta) {
    const [year, month] = String(dateKey).split("-").map(Number);
    return formatDateKey(new Date(year, month - 1 + delta, 1));
  }

  function buildCalendarDays(dateKey, summary) {
    const [year, month] = String(dateKey).split("-").map(Number);
    const firstDay = new Date(year, month - 1, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const days = [];

    for (let index = 0; index < startOffset; index += 1) {
      days.push(null);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const currentDate = new Date(year, month - 1, day);
      const currentKey = formatDateKey(currentDate);
      days.push({
        key: currentKey,
        day,
        isToday: currentKey === formatDateKey(new Date()),
        summary: summary[currentKey] || null,
      });
    }

    return days;
  }

  function buildDashboardTrendData(range, orderRows) {
    if (range === "monthly") {
      return Array.from({ length: 12 }, (_, index) => {
        const date = new Date();
        date.setMonth(date.getMonth() - (11 - index), 1);
        const year = date.getFullYear();
        const month = date.getMonth();
        const matchingOrders = orderRows.filter((order) => {
          const orderDate = getOrderDate(order);
          return orderDate.getFullYear() === year && orderDate.getMonth() === month;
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
      const currentYear = new Date().getFullYear();
      return Array.from({ length: 5 }, (_, index) => {
        const year = currentYear - (4 - index);
        const matchingOrders = orderRows.filter((order) => getOrderDate(order).getFullYear() === year);

        return {
          label: String(year + 543),
          value: matchingOrders.reduce((sum, order) => sum + Number(order.total || 0), 0),
          count: matchingOrders.length,
          kg: getOrdersKg(matchingOrders),
        };
      });
    }

    return Array.from({ length: 14 }, (_, index) => {
      const date = new Date();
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

  function getOrderDate(order) {
    return new Date(getOrderDateKey(order));
  }

  function getOrdersKg(orderRows) {
    return orderRows.flatMap((order) => order.items || []).reduce((sum, item) => sum + Number(item.weight || 0), 0);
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

  function readSheetsCache() {
    try {
      const rawCache = window.localStorage.getItem(SHEETS_CACHE_KEY);
      if (!rawCache) return null;
      return JSON.parse(rawCache);
    } catch (error) {
      return null;
    }
  }

  function writeSheetsCache(data) {
    try {
      const cachedAt = new Date();
      window.localStorage.setItem(
        SHEETS_CACHE_KEY,
        JSON.stringify({
          ...data,
          cachedAt: cachedAt.toISOString(),
          cachedAtLabel: cachedAt.toLocaleTimeString("th-TH", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        })
      );
    } catch (error) {
      // Cache failures should not block POS work.
    }
  }

  function markSynced() {
    setSyncStatus((current) => ({
      ...current,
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
      error: error?.message || "Google Sheets sync failed",
    }));
  }

  async function runSheetSync(syncAction) {
    if (!sheetsEnabled) return;

    try {
      setSyncStatus((current) => ({ ...current, error: "" }));
      await syncAction();
      markSynced();
    } catch (error) {
      markSyncError(error);
    }
  }

  function getOrderStatus(payment, delivery) {
    if (payment === "paid" && (delivery === "pickup" || delivery === "delivered")) return "completed";
    return "active";
  }

  function markPaid(orderId) {
    const order = orders.find((item) => item.orderId === orderId);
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
        })
      );
    }
  }

  function markDelivered(orderId) {
    const order = orders.find((item) => item.orderId === orderId);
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
        })
      );
    }
  }

  function openSavedOrder(orderId) {
    setSelectedViewOrderId(orderId);
  }

  function closeSavedOrder() {
    setSelectedViewOrderId(null);
  }

  function updateSavedOrder(orderId) {
    const paymentInput = document.querySelector(`input[name="edit-payment-${orderId}"]:checked`);
    const deliveryInput = document.querySelector(`input[name="edit-delivery-${orderId}"]:checked`);
    const addressInput = document.getElementById(`edit-delivery-address-${orderId}`);
    const noteInput = document.getElementById(`edit-order-note-${orderId}`);

    setOrders((current) =>
      current.map((order) => {
        if (order.orderId !== orderId) return order;

        const nextItems = (order.items || []).map((item) => {
          const amountInput = document.getElementById(`edit-order-item-${orderId}-${item.productId}`);
          const cleanAmount = amountInput ? amountInput.value.replace(/[^0-9.]/g, "") : String(item.amount || 0);
          const amount = Number(cleanAmount || 0);
          const price = Number(item.price || 0);
          return {
            ...item,
            amount,
            weight: price > 0 ? amount / price : 0,
          };
        });

        const nextPaymentStatus = paymentInput ? paymentInput.value : order.paymentStatus;
        const nextDeliveryStatus = deliveryInput ? deliveryInput.value : order.deliveryStatus;
        const nextTotal = Math.floor(nextItems.reduce((sum, item) => sum + Number(item.amount || 0), 0));

        return {
          ...order,
          total: nextTotal,
          paymentStatus: nextPaymentStatus,
          deliveryStatus: nextDeliveryStatus,
          orderStatus: getOrderStatus(nextPaymentStatus, nextDeliveryStatus),
          deliveryAddress: addressInput ? addressInput.value.trim() : order.deliveryAddress,
          note: noteInput ? noteInput.value.trim() : order.note,
          items: nextItems,
        };
      })
    );

    setSelectedViewOrderId(null);
  }

  function handleSellerLogin() {
    if (!pin.trim()) {
      setLoginError("กรุณาใส่รหัส PIN ก่อนเข้าใช้งาน");
      return;
    }

    if (pin !== activeSeller.pin) {
      setLoginError("รหัส PIN ไม่ถูกต้อง");
      return;
    }

    setLoginError("");
    setPin("");
    setPage("sell");
  }

  function addSeller() {
    if (!newSellerName.trim() || !newSellerPin.trim()) {
      setLoginError("กรุณากรอกชื่อและรหัสของผู้ขายใหม่ให้ครบ");
      return;
    }

    const newSeller = {
      id: getNextEntityId(sellers, "S"),
      name: newSellerName.trim(),
      role: "Seller",
      todayOrders: 0,
      pin: newSellerPin.trim(),
    };

    setSellers((current) => [...current, newSeller]);
    setSelectedSeller(newSeller.id);
    setNewSellerName("");
    setNewSellerPin("");
    setShowAddSellerModal(false);
    setLoginError("");
    runSheetSync(() => upsertSheetSeller({ ...newSeller, active: true }));
  }

  function deleteSeller(sellerId) {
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
    const nameInput = document.getElementById("edit-seller-name");
    const pinInput = document.getElementById("edit-seller-pin");

    const nextName = nameInput ? nameInput.value.trim() : "";
    const nextPin = pinInput ? pinInput.value.trim() : "";

    if (!nextName || !nextPin || !editingSellerId) {
      setLoginError("กรุณากรอกชื่อและรหัสให้ครบก่อนบันทึก");
      return;
    }

    const updatedSeller = sellers.find((seller) => seller.id === editingSellerId);
    const nextSeller = updatedSeller ? { ...updatedSeller, name: nextName, pin: nextPin } : null;

    setSellers((current) =>
      current.map((seller) =>
        seller.id === editingSellerId
          ? { ...seller, name: nextName, pin: nextPin }
          : seller
      )
    );

    setShowEditSellerModal(false);
    setEditingSellerId(null);
    setPin("");
    setLoginError("");

    if (nextSeller) {
      runSheetSync(() => upsertSheetSeller({ ...nextSeller, active: true }));
    }
  }

  function addRegularCustomer() {
    const nameInput = document.getElementById("new-customer-name");
    const addressInput = document.getElementById("new-customer-address");
    const noteInput = document.getElementById("new-customer-note");

    const customerNameValue = nameInput ? nameInput.value.trim() : newCustomerName.trim();
    const customerAddressValue = addressInput ? addressInput.value.trim() : newCustomerAddress.trim();
    const customerNoteValue = noteInput ? noteInput.value.trim() : newCustomerNote.trim();
    const customPrices = readCustomerPriceInputs("new-customer-price");

    if (!customerNameValue) {
      return;
    }

    const newCustomer = {
      id: getNextEntityId(customers, "C"),
      name: customerNameValue,
      address: customerAddressValue,
      note: customerNoteValue,
      customPrices,
    };

    setCustomers((current) => [...current, newCustomer]);
    setSelectedCustomer(newCustomer.id);
    setNewCustomerName("");
    setNewCustomerAddress("");
    setNewCustomerNote("");
    setShowAddCustomerModal(false);
    runSheetSync(() => upsertSheetCustomer({ ...newCustomer, customPrices: serializeCustomPrices(customPrices), active: true }));
  }

  function deleteRegularCustomer(customerId) {
    if (customers.length <= 1) {
      return;
    }

    const deletedCustomer = customers.find((customer) => customer.id === customerId);
    setCustomers((current) => current.filter((customer) => customer.id !== customerId));

    if (selectedCustomer === customerId) {
      const nextCustomer = customers.find((customer) => customer.id !== customerId);
      if (nextCustomer) setSelectedCustomer(nextCustomer.id);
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
    const addressInput = document.getElementById("edit-customer-address");
    const noteInput = document.getElementById("edit-customer-note");

    const nextName = nameInput ? nameInput.value.trim() : "";
    const nextAddress = addressInput ? addressInput.value.trim() : "";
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
          address: nextAddress,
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
              address: nextAddress,
              note: nextNote,
              customPrices: nextCustomPrices,
            }
          : customer
      )
    );

    setShowEditCustomerModal(false);
    setEditingCustomerId(null);

    if (nextCustomer) {
      runSheetSync(() => upsertSheetCustomer({ ...nextCustomer, customPrices: serializeCustomPrices(nextCustomPrices), active: true }));
    }
  }

  function saveOrder() {
    const { deliveryAddress: finalDeliveryAddress, note: finalOrderNote } = syncCheckoutMemoFromInputs();
    const nowDate = new Date();
    const now = nowDate.toISOString();
    const nextOrderId = getNextOrderId(nowDate);

    const newOrder = {
      orderId: nextOrderId,
      time: "ตอนนี้",
      seller: activeSeller.name,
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
    setOrders((current) => [newOrder, ...current]);
    runSheetSync(() => createSheetOrder(newOrder));
    setPage("orders");
  }

  function goToFreshSale() {
    const emptyItems = buildEmptyProductAmounts(products);
    setOrderItems(emptyItems);
    setDraftOrderItems(emptyItems);
    setPaymentStatus("paid");
    setDeliveryStatus("pickup");
    setDeliveryAddress("");
    setOrderNote("");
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

  function formatReceiptDate(value) {
    const date = value ? new Date(value) : new Date();
    const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
    return safeDate.toLocaleDateString("th-TH", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    });
  }

  function getReceiptTotals(items, savedTotal) {
    const subtotalValue = items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const totalValue = savedTotal === undefined || savedTotal === null || savedTotal === "" ? Math.floor(subtotalValue) : Number(savedTotal || 0);
    return {
      subtotal: subtotalValue,
      total: totalValue,
      roundingAmount: Math.max(0, subtotalValue - totalValue),
    };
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
      date: formatReceiptDate(),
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
    showReceiptSnapshot(buildCheckoutReceipt(orderId, memo));
    window.setTimeout(() => window.print(), 0);
  }

  function printSavedReceipt(order) {
    showReceiptSnapshot(buildSavedOrderReceipt(order));
    window.setTimeout(() => window.print(), 0);
  }

  async function exportReceiptPdfFromSnapshot(receipt) {
    showReceiptSnapshot(receipt);
    await new Promise((resolve) => window.setTimeout(resolve, 50));

    const receiptElement = receiptRef.current;
    if (!receiptElement || receiptBusy) return;

    setReceiptBusy(true);

    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);

      await new Promise((resolve) => window.setTimeout(resolve, 50));

      const canvas = await html2canvas(receiptElement, {
        backgroundColor: "#ffffff",
        scale: 2,
        useCORS: true,
      });
      const imageData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      pdf.addImage(imageData, "PNG", 0, 0, pageWidth, pageHeight);

      pdf.save(`${receipt.orderId}.pdf`);
    } finally {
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
      <div ref={receiptRef} className="receipt-print-surface" aria-hidden="true">
        <PrintableReceipt receipt={receipt} />
      </div>
    );
  }

  function StatusBadge({ value }) {
    return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-extrabold ${statusStyle[value] || "bg-gray-100 text-gray-600"}`}>{statusLabel[value] || value}</span>;
  }

  function MeatImage({ type = "belly", label = "PORK", className = "" }) {
    const themeMap = {
      belly: { text: "PORK BELLY", bg1: "#fff6ef", bg2: "#ffe1d6", main: "#96342F", light: "#fff1e8" },
      neck: { text: "PORK NECK", bg1: "#f7f7f7", bg2: "#ffe8e1", main: "#742622", light: "#ffe9df" },
      minced: { text: "MINCED PORK", bg1: "#fff8f0", bg2: "#ffd8d0", main: "#96342F", light: "#ffb0a8" },
      ribs: { text: "PORK RIBS", bg1: "#fafafa", bg2: "#ffe5dd", main: "#96342F", light: "#fff0e8" },
      loin: { text: "PORK LOIN", bg1: "#ffffff", bg2: "#ffe5df", main: "#96342F", light: "#ffcabf" },
      leg: { text: "PORK LEG", bg1: "#f9f9f9", bg2: "#ffded8", main: "#96342F", light: "#fff1e8" },
    };
    const t = themeMap[type] || themeMap.belly;

    return (
      <svg viewBox="0 0 900 600" className={`h-full w-full ${className}`} role="img" aria-label={label}>
        <defs>
          <linearGradient id={`bg-${type}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={t.bg1} />
            <stop offset="1" stopColor={t.bg2} />
          </linearGradient>
          <linearGradient id={`meat-${type}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffaaa3" />
            <stop offset="1" stopColor={t.main} />
          </linearGradient>
        </defs>
        <rect width="900" height="600" fill={`url(#bg-${type})`} />
        <circle cx="735" cy="105" r="130" fill="#ffd0c2" opacity="0.45" />
        <circle cx="125" cy="485" r="150" fill="#ffffff" opacity="0.65" />
        {type === "minced" ? (
          <g>
            <ellipse cx="455" cy="330" rx="285" ry="150" fill="#ffffff" opacity="0.8" />
            {[335, 405, 470, 545, 575, 495, 420, 345, 285, 635].map((cx, index) => (
              <circle key={cx} cx={cx} cy={[260, 225, 265, 235, 315, 350, 330, 345, 310, 280][index]} r={[42, 35, 45, 38, 46, 39, 44, 34, 33, 30][index]} fill={t.main} opacity="0.92" />
            ))}
            {[360, 446, 540, 520].map((cx, index) => (
              <circle key={cx} cx={cx} cy={[245, 286, 249, 340][index]} r={[16, 14, 15, 13][index]} fill={t.light} opacity="0.95" />
            ))}
          </g>
        ) : type === "ribs" ? (
          <g transform="translate(180 140)">
            <path d="M70 90 C185 25 350 20 500 88 C548 110 552 180 505 207 C350 296 175 285 70 210 C25 178 25 115 70 90Z" fill={`url(#meat-${type})`} />
            <g stroke={t.light} strokeWidth="30" strokeLinecap="round" opacity="0.93" fill="none">
              <path d="M140 105 C165 145 166 194 137 226" />
              <path d="M230 76 C260 130 258 213 216 250" />
              <path d="M330 72 C365 132 354 220 303 260" />
              <path d="M430 100 C454 150 445 205 405 235" />
            </g>
          </g>
        ) : type === "loin" ? (
          <g transform="translate(160 155)">
            <ellipse cx="300" cy="150" rx="290" ry="128" fill={`url(#meat-${type})`} />
            <ellipse cx="300" cy="150" rx="210" ry="82" fill={t.light} opacity="0.88" />
            <ellipse cx="300" cy="150" rx="130" ry="48" fill={t.main} opacity="0.45" />
            <path d="M80 128 C210 65 390 65 520 126" fill="none" stroke="#fff3ec" strokeWidth="22" strokeLinecap="round" opacity="0.9" />
          </g>
        ) : type === "leg" ? (
          <g transform="translate(210 130) rotate(-10 230 175)">
            <path d="M80 170 C60 80 135 35 235 58 C315 76 355 135 410 150 C482 170 515 234 476 292 C420 376 282 374 178 328 C110 298 92 235 80 170Z" fill={`url(#meat-${type})`} />
            <path d="M365 147 C445 98 525 102 548 154 C570 205 522 255 452 252" fill="none" stroke={t.light} strokeWidth="45" strokeLinecap="round" />
            <circle cx="250" cy="195" r="75" fill="#ffcabf" opacity="0.8" />
          </g>
        ) : (
          <g transform="translate(145 115) rotate(-7 305 180)">
            <rect x="0" y="55" width="610" height="305" rx="72" fill="#f6b6a8" />
            <path d="M45 125 C140 65 250 145 350 92 C455 37 540 82 600 130 L600 265 C510 315 415 235 318 292 C218 350 114 275 45 325 Z" fill={`url(#meat-${type})`} />
            <path d="M35 205 C135 138 230 230 342 166 C455 101 535 165 606 205" fill="none" stroke={t.light} strokeWidth="34" strokeLinecap="round" opacity="0.9" />
            <path d="M62 288 C164 225 260 315 365 250 C470 185 535 245 592 286" fill="none" stroke={t.light} strokeWidth="26" strokeLinecap="round" opacity="0.85" />
          </g>
        )}
        <text x="64" y="86" fontFamily="Arial, sans-serif" fontSize="34" fontWeight="800" fill="#96342F">
          {t.text}
        </text>
      </svg>
    );
  }

  function AppHeader() {
    const showAuthenticatedNav = page !== "login";

    return (
      <>
        <header className="sticky top-0 z-40 border-b border-[#ECECEC] bg-white/95 shadow-sm backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
            <button onClick={() => setPage(showAuthenticatedNav ? "sell" : "login")} className="flex items-center gap-3 text-left">
              <img
                src="/chanchai-pork-logo.png"
                alt="โลโก้ร้านหมูชาญชัย"
                className="h-12 w-12 rounded-full border-2 border-black object-cover shadow-sm"
              />
              <div>
                <h1 className="text-lg font-black leading-tight text-[#96342F]">ร้านหมูชาญชัย</h1>
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#777]">Porkky Store POS</p>
              </div>
            </button>

            {showAuthenticatedNav && (
              <>
                <nav className="hidden items-center gap-7 text-xs font-black uppercase tracking-wide md:flex">
                  {navItems.map((item) => {
                    const active = page === item.id || (item.id === "sell" && ["sell", "checkout"].includes(page));
                    return (
                      <button key={item.id} onClick={() => setPage(item.id)} className={active ? "text-[#96342F]" : "text-[#555] hover:text-[#96342F]"}>
                        {item.label}
                      </button>
                    );
                  })}
                </nav>

                <div className="hidden items-center gap-3 md:flex">
                  <div className="rounded-full bg-[#F7F7F7] px-4 py-2 text-xs font-bold text-[#777]">
                    Seller: <span className="text-[#222]">{activeSeller.name}</span>
                  </div>
                  {syncStatus.enabled && (
                    <div
                      className={`max-w-[240px] truncate rounded-full px-4 py-2 text-xs font-bold ${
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
                  <button onClick={() => setPage("login")} className="rounded-full border border-[#E5E5E5] px-4 py-2 text-xs font-black uppercase text-[#555] hover:border-[#96342F] hover:text-[#96342F]">
                    Switch
                  </button>
                </div>
              </>
            )}

            {showAuthenticatedNav && (
              <button onClick={() => setMobileNavOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] md:hidden">
                <Menu size={22} />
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
      <main className="min-h-screen bg-white text-[#222]">
        <AppHeader />
        <section className="relative h-[520px] overflow-hidden rounded-b-[2rem]">
          {HERO_SLIDES.map((slide, index) => (
            <img
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                index === heroSlideIndex ? "opacity-100" : "opacity-0"
              }`}
              style={{ objectPosition: slide.position }}
            />
          ))}
          <div className="absolute inset-0 bg-[#96342F]/70" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-black/10" />
          <div className="absolute inset-0 z-10 mx-auto flex max-w-7xl items-center px-4 md:px-8">
            <div className="max-w-2xl text-white">
              <img
                src="/chanchai-pork-logo.png"
                alt="โลโก้ร้านหมูชาญชัย"
                className="mb-5 h-28 w-28 rounded-full border-4 border-white object-cover shadow-2xl md:h-32 md:w-32"
              />
              <p className="mb-3 text-sm font-black uppercase tracking-[0.25em] text-[#DCA8A4]">Porkky Store</p>
              <h2 className="text-5xl font-black leading-tight md:text-7xl">ร้านหมูชาญชัย</h2>
              <p className="mt-5 max-w-xl text-lg leading-8 text-white/85">ระบบขายหมูหน้าร้าน กรอกจำนวนเงินแล้วคำนวณกิโลอัตโนมัติ พร้อมติดตามบิล จ่ายเงิน และจัดส่ง</p>
            </div>
          </div>
          <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
            {HERO_SLIDES.map((slide, index) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => setHeroSlideIndex(index)}
                className={`h-2.5 rounded-full border border-white/80 transition-all ${
                  index === heroSlideIndex ? "w-8 bg-white" : "w-2.5 bg-white/35 hover:bg-white/70"
                }`}
                aria-label={`แสดงภาพที่ ${index + 1}`}
                aria-current={index === heroSlideIndex ? "true" : undefined}
              />
            ))}
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:px-8 lg:grid-cols-[1fr_420px]">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.25em] text-[#96342F]">ระบบหน้าร้านหมูชาญชัย</p>
            <h1 className="mt-3 text-4xl font-black leading-tight md:text-5xl">ขายง่าย คิดน้ำหนักไว ติดตามทุกบิล</h1>
            <p className="mt-4 max-w-2xl leading-7 text-[#666]">ระบบ POS สำหรับงานขายประจำวัน ตั้งราคาสินค้าเฉพาะลูกค้า ออกใบเสร็จ และติดตามสถานะจัดส่งได้ในที่เดียว</p>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border bg-white p-5"><Scale className="mb-3 text-[#96342F]" /><b>Auto Kg</b><p className="mt-2 text-sm text-[#666]">กรอกเงินแล้วคำนวณกิโล</p></div>
              <div className="rounded-2xl border bg-white p-5"><Printer className="mb-3 text-[#96342F]" /><b>Print Bill</b><p className="mt-2 text-sm text-[#666]">ออก PDF และพิมพ์บิล</p></div>
              <div className="rounded-2xl border bg-white p-5"><Truck className="mb-3 text-[#96342F]" /><b>Delivery</b><p className="mt-2 text-sm text-[#666]">ติดตาม pickup/pending/delivered</p></div>
            </div>
          </div>

          <Card className="rounded-3xl border shadow-xl">
            <CardContent className="p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-2xl font-black uppercase">Seller Login</h3>
                  <p className="mt-1 text-sm text-[#777]">เลือกผู้ขายแล้วใส่ PIN</p>
                </div>
                <button
                  onClick={() => {
                    setShowAddSellerModal(true);
                    setLoginError("");
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#ECECEC] bg-white text-[#96342F] shadow-sm transition hover:border-[#96342F] hover:bg-[#F8ECEB]"
                  aria-label="Add seller"
                >
                  <Plus size={22} />
                </button>
              </div>
              <div className="mt-6 space-y-3">
                {sellers.map((seller) => {
                  const active = selectedSeller === seller.id;
                  return (
                    <button
                      key={seller.id}
                      onClick={() => {
                        setSelectedSeller(seller.id);
                        setLoginError("");
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left ${active ? "border-[#96342F] bg-[#F8ECEB]" : "border-[#ECECEC] bg-white"}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`flex h-11 w-11 items-center justify-center rounded-full ${active ? "bg-[#96342F] text-white" : "bg-[#F3F3F3] text-[#777]"}`}>
                          <UserRound size={21} />
                        </div>
                        <div>
                          <p className="font-black">{seller.name}</p>
                          <p className="text-xs text-[#777]">{seller.role} · {seller.todayOrders} บิลวันนี้</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            openEditSeller(seller);
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F7F7F7] text-[#666] transition hover:bg-[#EFEFEF]"
                          aria-label={`Edit ${seller.name}`}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            deleteSeller(seller.id);
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F8ECEB] text-[#B94A43] transition hover:bg-[#EFD4D1]"
                          aria-label={`Delete ${seller.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                        <div className={`h-4 w-4 rounded-full border-2 ${active ? "border-[#96342F] bg-[#96342F]" : "border-gray-300"}`} />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 space-y-2">
                <label className="text-sm font-black uppercase">PIN</label>
                <div className="relative">
                  <LockKeyhole className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777]" size={18} />
                  <Input
                    value={pin}
                    onChange={(event) => {
                      setPin(event.target.value);
                      setLoginError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") handleSellerLogin();
                    }}
                    type="password"
                    placeholder="ใส่รหัสผู้ขาย"
                    className="h-12 rounded-2xl border-[#DDD] pl-11 focus-visible:ring-[#96342F]"
                  />
                </div>
              </div>

              {loginError && (
                <div className="mt-4 rounded-2xl border border-[#D9AAA6] bg-[#F8ECEB] px-4 py-3 text-sm font-bold text-[#B94A43]">
                  {loginError}
                </div>
              )}

              <Button onClick={handleSellerLogin} className="mt-6 h-12 w-full rounded-2xl bg-[#96342F] font-black uppercase hover:bg-[#742622]">
                Enter as {activeSeller.name} <ArrowRight className="ml-2" size={18} />
              </Button>
            </CardContent>
          </Card>
        </section>

        {showAddSellerModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
            <Card className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border bg-white shadow-2xl">
              <CardContent className="p-6">
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-2xl font-black uppercase">Add Seller</h3>
                    <p className="mt-1 text-sm text-[#777]">กรอกชื่อและรหัส PIN ของผู้ขายใหม่</p>
                  </div>
                  <button
                    onClick={() => {
                      setShowAddSellerModal(false);
                      setNewSellerName("");
                      setNewSellerPin("");
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777]"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-black uppercase">ชื่อผู้ขาย</label>
                    <Input
                      value={newSellerName}
                      onChange={(event) => setNewSellerName(event.target.value)}
                      placeholder="เช่น พี่ C"
                      className="mt-2 h-12 rounded-2xl border-[#DDD] focus-visible:ring-[#96342F]"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-black uppercase">รหัส PIN</label>
                    <Input
                      value={newSellerPin}
                      onChange={(event) => setNewSellerPin(event.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="เช่น 2468"
                      type="password"
                      className="mt-2 h-12 rounded-2xl border-[#DDD] focus-visible:ring-[#96342F]"
                    />
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowAddSellerModal(false);
                      setNewSellerName("");
                      setNewSellerPin("");
                    }}
                    className="h-12 rounded-2xl font-black"
                  >
                    ยกเลิก
                  </Button>
                  <Button onClick={addSeller} className="h-12 rounded-2xl bg-[#96342F] font-black hover:bg-[#742622]">
                    เพิ่มผู้ขาย
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {showEditSellerModal && (() => {
          const editingSeller = sellers.find((seller) => seller.id === editingSellerId);
          if (!editingSeller) return null;

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
              <Card className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border bg-white shadow-2xl">
                <CardContent className="p-6">
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-2xl font-black uppercase">Edit Seller</h3>
                      <p className="mt-1 text-sm text-[#777]">แก้ชื่อและรหัส PIN ของผู้ขาย</p>
                    </div>
                    <button
                      onClick={() => {
                        setShowEditSellerModal(false);
                        setEditingSellerId(null);
                      }}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777]"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-black uppercase">ชื่อผู้ขาย</label>
                      <Input
                        id="edit-seller-name"
                        defaultValue={editingSeller.name}
                        placeholder="เช่น พี่ A"
                        className="mt-2 h-12 rounded-2xl border-[#DDD] focus-visible:ring-[#96342F]"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-black uppercase">รหัส PIN</label>
                      <Input
                        id="edit-seller-pin"
                        defaultValue={editingSeller.pin}
                        placeholder="เช่น 1234"
                        type="password"
                        className="mt-2 h-12 rounded-2xl border-[#DDD] focus-visible:ring-[#96342F]"
                      />
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowEditSellerModal(false);
                        setEditingSellerId(null);
                      }}
                      className="h-12 rounded-2xl font-black"
                    >
                      ยกเลิก
                    </Button>
                    <Button onClick={updateSeller} className="h-12 rounded-2xl bg-[#96342F] font-black hover:bg-[#742622]">
                      บันทึกแก้ไข
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })()}
      </main>
    );
  }

  if (page === "sell") {
    return (
      <AppShell {...appShellProps}>
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <PageTitle title="เลือกสินค้า / เปิดบิล" subtitle={`ผู้ขาย: ${activeSeller.name} · ลูกค้า: ${activeCustomer.name}`} compact />
          <div className="rounded-2xl bg-white px-4 py-2 text-sm font-bold text-[#777] shadow-sm"><Scale size={16} className="mr-2 inline" />กรอกให้เสร็จ แล้วกดบันทึกรายการ</div>
        </div>

        <Card className="sell-customer-card mb-6 rounded-3xl border bg-white shadow-sm">
          <CardContent className="p-5">
            <div className="flex h-full flex-col">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-sm font-black uppercase tracking-[0.18em] text-[#777]">Regular Customer</p>
                <button
                  onClick={() => setShowAddCustomerModal(true)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F8ECEB] text-[#96342F] transition hover:bg-[#EFD4D1]"
                  aria-label="Add regular customer"
                >
                  <Plus size={19} />
                </button>
              </div>
              <div className="sell-customer-panel flex min-h-[172px] flex-1 flex-col justify-start rounded-2xl bg-[#F7F7F7] p-4">
                <div className="relative mb-3">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777]" size={18} />
                  <Input value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} placeholder="ค้นหาลูกค้าขาประจำ" className="h-12 rounded-2xl border-[#DDD] bg-white pl-11 focus-visible:ring-[#96342F]" />
                </div>
                <div className="grid max-h-[230px] gap-2 overflow-y-auto overscroll-contain pr-1 [scrollbar-gutter:stable] sm:grid-cols-2 xl:grid-cols-3">
                  {filteredCustomers.map((customer) => {
                    const active = selectedCustomer === customer.id;
                    return (
                      <button key={customer.id} onClick={() => setSelectedCustomer(customer.id)} className={`rounded-2xl border p-3 text-left ${active ? "border-[#96342F] bg-white text-[#742622]" : "border-transparent bg-white text-[#555]"}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-black">{customer.name}</p>
                            {customer.address && <p className="mt-1 line-clamp-2 text-xs text-[#777]">{customer.address}</p>}
                            {customer.note && <p className="mt-1 line-clamp-2 text-xs text-[#999]">{customer.note}</p>}
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                openEditRegularCustomer(customer);
                              }}
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F7F7F7] text-[#666] transition hover:bg-[#EFEFEF]"
                              aria-label={`Edit ${customer.name}`}
                            >
                              <Pencil size={13} />
                            </button>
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
                    <h3 className="text-2xl font-black uppercase">Add Regular Customer</h3>
                    <p className="mt-1 text-sm text-[#777]">กรอกข้อมูลลูกค้าและราคาหมูเฉพาะโปรไฟล์นี้</p>
                  </div>
                  <button
                    onClick={() => {
                      setShowAddCustomerModal(false);
                      setNewCustomerName("");
                      setNewCustomerAddress("");
                      setNewCustomerNote("");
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
                      id="new-customer-name"
                      defaultValue={newCustomerName}
                      placeholder="เช่น คุณสมชาย"
                      className="mt-2 h-12 rounded-2xl border-[#DDD] focus-visible:ring-[#96342F]"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-black uppercase">ที่อยู่</label>
                    <textarea
                      id="new-customer-address"
                      defaultValue={newCustomerAddress}
                      placeholder="เช่น บ้านเลขที่ / ตลาด / จุดส่งสินค้า"
                      className="mt-2 min-h-[88px] w-full rounded-2xl border border-[#DDD] p-4 outline-none focus:ring-2 focus:ring-[#96342F]"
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
                    <label className="text-sm font-black uppercase">ราคาหมูเฉพาะลูกค้า</label>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      {products.map((product) => (
                        <div key={product.id} className="rounded-2xl border border-[#ECECEC] bg-[#F7F7F7] p-3">
                          <label className="text-xs font-black text-[#555]">{product.name}</label>
                          <Input
                            id={`new-customer-price-${product.id}`}
                            defaultValue={product.price}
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
                      setShowAddCustomerModal(false);
                      setNewCustomerName("");
                      setNewCustomerAddress("");
                      setNewCustomerNote("");
                    }}
                    className="h-12 rounded-2xl font-black"
                  >
                    ยกเลิก
                  </Button>
                  <Button onClick={addRegularCustomer} className="h-12 rounded-2xl bg-[#96342F] font-black hover:bg-[#742622]">
                    เพิ่มขาประจำ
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
                      <h3 className="text-2xl font-black uppercase">Edit Regular Customer</h3>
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
                    <label className="text-sm font-black uppercase">ที่อยู่</label>
                    <textarea
                      id="edit-customer-address"
                      defaultValue={editingCustomer.address || ""}
                      placeholder="เช่น บ้านเลขที่ / ตลาด / จุดส่งสินค้า"
                      className="mt-2 min-h-[88px] w-full rounded-2xl border border-[#DDD] p-4 outline-none focus:ring-2 focus:ring-[#96342F]"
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

        <section className="mb-6">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.18em] text-[#777]">หมวดสินค้า</p>
              <h2 className="mt-1 text-2xl font-black">เลือกประเภทหมู</h2>
            </div>
            <p className="text-sm font-bold text-[#777]">
              {visibleSellProducts.length} รายการ
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8" role="tablist" aria-label="หมวดสินค้า">
            {priceCategories.map((category) => {
              const active = selectedSellCategory === category.id;
              const selectedCount = selectedProducts.filter((product) => product.category === category.id).length;

              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSellCategory(category.id)}
                  className={`flex min-h-[82px] flex-col justify-between rounded-2xl border p-3 text-left transition ${
                    active
                      ? "border-[#96342F] bg-[#F8ECEB] text-[#96342F] shadow-sm"
                      : "border-[#E5E5E5] bg-white text-[#96342F] hover:border-[#96342F] hover:bg-[#FCF8F7]"
                  }`}
                >
                  <span className="text-base font-black leading-tight">{category.label}</span>
                  <span className="mt-2 flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="text-[#777]">{products.filter((product) => product.category === category.id).length} รายการ</span>
                    {selectedCount > 0 && (
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#96342F] px-1.5 text-white">
                        {selectedCount}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="sell-main-grid grid gap-6 pb-32 lg:grid-cols-[1fr_390px] lg:pb-0">
          <section className="sell-product-grid grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
            {visibleSellProducts.map((product) => {
              const amount = Number(orderItems[product.id] || 0);
              const weight = amount > 0 && product.price > 0 ? amount / product.price : 0;
              return (
                <Card
                  key={product.id}
                  className="sell-product-card overflow-hidden rounded-3xl border bg-white shadow-sm"
                  style={{ borderColor: amount > 0 ? appTheme.primary : "#ECECEC" }}
                >
                  <div className="sell-product-image relative h-28 overflow-hidden sm:h-36"><MeatImage type={product.imageKey} label={product.name} /><div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" /><div className="absolute bottom-3 left-3 right-3 text-white sm:bottom-4 sm:left-4 sm:right-4"><h3 className="sell-product-title text-base font-black uppercase leading-tight sm:text-xl">{product.name}</h3><p className="sell-product-price text-xs text-white/80 sm:text-sm">{product.price} บาท/กก.{product.hasCustomPrice ? " · ราคาลูกค้า" : ""}</p></div></div>
                  <CardContent className="sell-product-body space-y-3 p-3 sm:p-4"><label className="sell-amount-label text-xs font-black uppercase sm:text-sm">จำนวนเงินที่ซื้อ</label><div className="relative"><BadgeDollarSign className="sell-amount-icon absolute left-3 top-1/2 -translate-y-1/2 text-[#777] sm:left-4" size={18} /><Input
                    id={`amount-input-${product.id}`}
                    defaultValue={draftOrderItems[product.id]}
                    placeholder="0"
                    inputMode="text"
                    disabled={product.price <= 0}
                    className="sell-amount-input h-11 rounded-2xl border-[#DDD] pl-10 text-base font-black focus-visible:ring-[#2563EB] disabled:bg-[#F3F3F3] disabled:text-[#999] sm:h-12 sm:pl-11 sm:text-lg"
                  /></div><div className="sell-product-stats rounded-2xl bg-[#F7F7F7] p-3"><div className="grid gap-1 text-xs sm:flex sm:justify-between sm:text-sm"><span className="text-[#777]">น้ำหนักที่บันทึกแล้ว</span><b>{weight.toFixed(3)} กก.</b></div><div className="mt-2 grid gap-1 text-xs sm:flex sm:justify-between sm:text-sm"><span className="text-[#777]">บันทึกแล้ว</span><b style={{ color: appTheme.primary }}>฿{amount.toLocaleString()}</b></div></div><Button onClick={() => {
                      const input = document.getElementById(`amount-input-${product.id}`);
                      const addedAmount = parseAmountExpression(input ? input.value : "");
                      if (addedAmount <= 0) return;
                      const nextAmount = Number(orderItems[product.id] || 0) + addedAmount;
                      if (input) input.value = "";
                      setDraftOrderItems((current) => ({ ...current, [product.id]: "" }));
                      setOrderItems((current) => ({ ...current, [product.id]: String(nextAmount) }));
                    }} disabled={product.price <= 0} className="sell-save-button h-11 w-full rounded-2xl text-xs font-black uppercase text-white disabled:bg-[#BDBDBD] sm:text-sm" style={{ backgroundColor: product.price > 0 ? appTheme.primary : "#BDBDBD" }}>{product.price > 0 ? "บันทึกรายการ" : "กรุณาตั้งราคาก่อน"}</Button></CardContent>
                </Card>
              );
            })}
          </section>

          <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
            <Card className="rounded-3xl border bg-white shadow-lg">
              <CardContent className="p-5">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-black uppercase">Order Summary</h3>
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
                            <button onClick={() => setOrderItems((current) => ({ ...current, [product.id]: "" }))} className="mt-2 text-xs font-bold text-[#B94A43]">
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

        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#ECECEC] bg-white/95 px-3 py-3 shadow-[0_-12px_30px_rgba(0,0,0,0.12)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-black uppercase text-[#777]">
                <ReceiptText size={15} style={{ color: appTheme.primary }} />
                <span>Order Summary</span>
                <span className="rounded-full bg-[#F3F3F3] px-2 py-0.5">{selectedProducts.length} รายการ</span>
              </div>
              <div className="mt-1 flex items-end justify-between gap-3">
                <span className="text-sm font-bold text-[#555]">{activeCustomer.name}</span>
                <div className="shrink-0 text-right">
                  <b className="block text-2xl leading-none" style={{ color: appTheme.primary }}>฿{netTotal.toLocaleString()}</b>
                  <span className="mt-1 block text-[10px] font-bold text-[#777]">ปัดเศษลงแล้ว</span>
                </div>
              </div>
            </div>
            <Button
              onClick={() => setPage("checkout")}
              disabled={selectedProducts.length === 0}
              className="h-12 shrink-0 rounded-2xl px-4 text-sm font-black uppercase text-white disabled:opacity-50"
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
    const orderId = getNextOrderId();
    return (
      <AppShell {...appShellProps}>
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"><PageTitle title="สรุปบิล / Checkout" subtitle="ตรวจรายการ เลือกสถานะ แล้วบันทึกบิล" compact /><div className="rounded-2xl bg-white px-4 py-2 text-sm font-bold text-[#777] shadow-sm">เลขที่บิล: <span className="text-[#222]">{orderId}</span></div></div>
        <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
          <section className="space-y-6">
            <CardBlock title="ข้อมูลบิล">
              <div className="grid gap-4 md:grid-cols-3">
                <InfoBox label="ผู้ขาย" value={activeSeller.name} />
                <InfoBox label="ลูกค้า" value={activeCustomer.name} />
                <InfoBox label="ที่อยู่" value={activeCustomer.address || "-"} />
              </div>
            </CardBlock>
            <CardBlock title="รายการสินค้า">
              <div className="space-y-3">
                {selectedProducts.map((product, index) => (
                  <div key={product.id} className="grid grid-cols-[88px_1fr] gap-3 rounded-2xl border border-[#ECECEC] p-4 md:grid-cols-[104px_1fr_auto] md:items-center">
                    <div className="relative h-20 overflow-hidden rounded-2xl bg-[#F7F7F7] md:h-24">
                      <MeatImage type={product.imageKey} label={product.name} />
                      <span className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#96342F] text-xs font-black text-white shadow">{index + 1}</span>
                    </div>
                    <div>
                      <b>{product.name}</b>
                      <p className="text-sm text-[#777]">{product.weight.toFixed(3)} กก. x {product.price} บาท/กก.</p>
                    </div>
                    <b className="col-span-2 text-right text-lg md:col-span-1">฿{product.amount.toLocaleString()}</b>
                  </div>
                ))}
              </div>
            </CardBlock>
            <CardBlock title="สถานะบิล">
              <div className="space-y-6">
                <div>
                  <p className="mb-3 font-black uppercase">สถานะชำระเงิน</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <StatusButton active={paymentStatus === "paid"} color="green" onClick={() => setPaymentStatus("paid")}>จ่ายแล้ว</StatusButton>
                    <StatusButton active={paymentStatus === "unpaid"} color="red" onClick={() => setPaymentStatus("unpaid")}>ยังไม่จ่าย</StatusButton>
                  </div>
                </div>
                <div>
                  <p className="mb-3 font-black uppercase">สถานะจัดส่ง</p>
                  <div className="grid gap-3 md:grid-cols-3">
                    <StatusButton active={deliveryStatus === "pickup"} color="blue" onClick={() => setDeliveryStatus("pickup")}>รับเอง</StatusButton>
                    <StatusButton active={deliveryStatus === "pending"} color="orange" onClick={() => setDeliveryStatus("pending")}>รอจัดส่ง</StatusButton>
                    <StatusButton active={deliveryStatus === "delivered"} color="green" onClick={() => setDeliveryStatus("delivered")}>ส่งแล้ว</StatusButton>
                  </div>
                </div>
                {(deliveryStatus === "pending" || deliveryStatus === "delivered") && (
                  <textarea
                    id="checkout-delivery-address"
                    defaultValue={deliveryAddress}
                    onChange={(event) => setDeliveryAddress(event.target.value)}
                    placeholder="ที่อยู่จัดส่ง / หมายเหตุการส่ง"
                    className="min-h-[90px] w-full rounded-2xl border border-[#DDD] p-4 outline-none focus:ring-2 focus:ring-[#96342F]"
                  />
                )}
                <textarea
                  id="checkout-order-note"
                  defaultValue={orderNote}
                  onChange={(event) => setOrderNote(event.target.value)}
                  placeholder="หมายเหตุในบิล เช่น หั่นบาง / ฝากส่งเย็นนี้"
                  className="min-h-[90px] w-full rounded-2xl border border-[#DDD] p-4 outline-none focus:ring-2 focus:ring-[#96342F]"
                />
              </div>
            </CardBlock>
          </section>
          <ReceiptSurface receipt={receiptSnapshot || buildCheckoutReceipt(orderId)} />
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card className="overflow-hidden rounded-3xl border bg-white shadow-lg">
              <div className="bg-[#96342F] p-6 text-white">
                <p className="text-sm text-white/75">ยอดรวมสุทธิ (ปัดเศษลงแล้ว)</p>
                <p className="mt-2 text-5xl font-black">฿{netTotal.toLocaleString()}</p>
                <p className="mt-3 text-sm text-white/80">{orderId}</p>
              </div>
              <CardContent className="p-6">
                <div className="rounded-2xl bg-[#F7F7F7] p-4">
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
                  <div className="mt-3 flex justify-between border-t pt-3">
                    <div>
                      <b>รวมสุทธิ</b>
                      <p className="text-xs text-[#777]">บันทึกยอดนี้ลงบิล</p>
                    </div>
                    <b className="text-[#96342F]">฿{netTotal.toLocaleString()}</b>
                  </div>
                </div>
                <div className="mt-5 grid gap-3">
                  <div className="rounded-2xl border p-4">
                    <p className="text-sm text-[#777]">สถานะชำระเงิน</p>
                    <div className="mt-2"><StatusBadge value={paymentStatus} /></div>
                  </div>
                  <div className="rounded-2xl border p-4">
                    <p className="text-sm text-[#777]">สถานะจัดส่ง</p>
                    <div className="mt-2"><StatusBadge value={deliveryStatus} /></div>
                  </div>
                </div>
                <Button onClick={saveOrder} className="mt-5 h-12 w-full rounded-2xl bg-[#96342F] text-base font-black uppercase hover:bg-[#742622]">บันทึกบิล</Button>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Button onClick={() => exportReceiptPdf(orderId)} disabled={receiptBusy || selectedProducts.length === 0} variant="outline" className="h-12 rounded-2xl font-bold disabled:opacity-50"><FileText size={17} className="mr-2" />{receiptBusy ? "กำลังทำ PDF" : "ออก PDF"}</Button>
                  <Button onClick={() => printReceipt(orderId)} disabled={selectedProducts.length === 0} variant="outline" className="h-12 rounded-2xl font-bold disabled:opacity-50"><Printer size={17} className="mr-2" />พิมพ์</Button>
                </div>
                <p className="mt-4 rounded-2xl bg-[#F7F7F7] p-4 text-xs leading-6 text-[#777]">PDF/Print และ Google Sheets จะใช้ยอดสุทธิหลังปัดจุดทศนิยมลง</p>
              </CardContent>
            </Card>
          </aside>
        </div>
      </AppShell>
    );
  }

  if (page === "orders") {
    const filters = [["all", "ทั้งหมด"], ["needs_action", "ต้องดำเนินการ"], ["completed", "สำเร็จแล้ว"], ["unpaid", "ยังไม่จ่าย"], ["pending", "รอจัดส่ง"], ["pickup", "รับเอง"], ["delivered", "ส่งแล้ว"], ["cancelled", "ยกเลิก"]];
    const weekDays = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

    return (
      <AppShell {...appShellProps}>
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <PageTitle title="รายการติดตามบิล" subtitle={`ดูรายการของ ${formatThaiDate(selectedOrderDate)}`} compact />
          <Button onClick={goToFreshSale} variant="outline" className="h-12 rounded-2xl border-[#96342F] px-5 font-black text-[#96342F] hover:bg-[#F8ECEB]">
            <ArrowLeft size={18} className="mr-2" />
            กลับไปเลือกรายการ
          </Button>
        </div>
        <ReceiptSurface receipt={receiptSnapshot} />

        <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
          <Card className="rounded-3xl border bg-white shadow-sm">
            <CardContent className="p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <button
                  onClick={() => setSelectedOrderDate(shiftMonth(selectedOrderDate, -1))}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] hover:bg-[#F8ECEB] hover:text-[#96342F]"
                  aria-label="Previous month"
                >
                  <ArrowLeft size={18} />
                </button>
                <div className="text-center">
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-[#96342F]">Calendar</p>
                  <h3 className="text-2xl font-black">{formatThaiMonth(selectedOrderDate)}</h3>
                </div>
                <button
                  onClick={() => setSelectedOrderDate(shiftMonth(selectedOrderDate, 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] hover:bg-[#F8ECEB] hover:text-[#96342F]"
                  aria-label="Next month"
                >
                  <ArrowRight size={18} />
                </button>
              </div>

              <Button
                onClick={() => setSelectedOrderDate(formatDateKey(new Date()))}
                variant="outline"
                className="mb-4 h-11 w-full rounded-2xl border-[#96342F] font-black text-[#96342F] hover:bg-[#F8ECEB]"
              >
                <CalendarDays size={17} className="mr-2" />
                วันนี้
              </Button>

              <div className="grid grid-cols-7 gap-2 text-center text-xs font-black text-[#777]">
                {weekDays.map((day) => (
                  <div key={day} className="py-2">{day}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {calendarDays.map((day, index) =>
                  day ? (
                    <button
                      key={day.key}
                      onClick={() => setSelectedOrderDate(day.key)}
                      className={`relative min-h-[58px] rounded-2xl border p-2 text-left transition ${
                        day.key === selectedOrderDate
                          ? "border-[#96342F] bg-[#F8ECEB] text-[#742622]"
                          : day.summary
                            ? "border-[#D9AAA6] bg-white text-[#222] hover:bg-[#FCF8F7]"
                            : "border-[#ECECEC] bg-white text-[#999] hover:bg-[#F7F7F7]"
                      }`}
                    >
                      <span className="text-sm font-black">{day.day}</span>
                      {day.isToday && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#2563EB]" />}
                      {day.summary && (
                        <span className="mt-2 block rounded-full bg-[#96342F] px-2 py-0.5 text-center text-[10px] font-black text-white">
                          {day.summary.count} บิล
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

          <div className="space-y-5">
            <div className="grid gap-3 md:grid-cols-4">
              <InfoBox label="จำนวนบิล" value={`${selectedDaySummary.count} บิล`} />
              <InfoBox label="ยอดรวม" value={`฿${selectedDaySummary.total.toLocaleString()}`} />
              <InfoBox label="ยังไม่จ่าย" value={`${selectedDaySummary.unpaid} บิล`} />
              <InfoBox label="รอจัดส่ง" value={`${selectedDaySummary.pending} บิล`} />
            </div>

            <Card className="rounded-3xl border bg-white shadow-sm">
              <CardContent className="space-y-4 p-5">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777]" size={19} />
                  <Input value={orderSearch} onChange={(event) => setOrderSearch(event.target.value)} placeholder="ค้นหาเลขบิล ลูกค้า หรือผู้ขาย" className="h-12 rounded-2xl border-[#DDD] pl-12 focus-visible:ring-[#96342F]" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {filters.map(([id, label]) => (
                    <button key={id} onClick={() => setOrderFilter(id)} className={`rounded-full px-4 py-2 text-sm font-bold ${orderFilter === id ? "bg-[#96342F] text-white" : "bg-[#F3F3F3] text-[#777]"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {filteredOrders.length === 0 ? (
              <Card className="rounded-3xl border border-dashed bg-white shadow-sm">
                <CardContent className="p-10 text-center">
                  <CalendarDays className="mx-auto mb-3 text-[#96342F]" size={34} />
                  <h3 className="text-xl font-black">ไม่มีบิลในวันที่เลือก</h3>
                  <p className="mt-2 text-sm text-[#777]">ลองเลือกวันอื่น หรือปรับ filter/search ด้านบน</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {filteredOrders.map((order) => (
                  <Card key={order.orderId} className="rounded-3xl border bg-white shadow-sm">
                    <CardContent className="p-5">
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-xl font-black">{order.orderId}</h3>
                          <p className="mt-1 text-sm text-[#777]">{order.customerName} · {order.time} · {order.seller}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-black text-[#96342F]">฿{order.total.toLocaleString()}</p>
                          <StatusBadge value={order.orderStatus} />
                        </div>
                      </div>
                      <div className="mb-4 flex flex-wrap gap-2"><StatusBadge value={order.paymentStatus} /><StatusBadge value={order.deliveryStatus} /></div>
                      {(order.paymentStatus === "unpaid" || order.deliveryStatus === "pending") && (
                        <div className="mb-2 flex flex-wrap gap-2">
                          {order.paymentStatus === "unpaid" && <Button onClick={() => markPaid(order.orderId)} className="h-10 rounded-xl bg-[#22C55E] px-3 text-sm font-bold hover:bg-[#16A34A]"><CheckCircle2 size={15} className="mr-1.5" />ติ๊กจ่ายแล้ว</Button>}
                          {order.deliveryStatus === "pending" && <Button onClick={() => markDelivered(order.orderId)} className="h-10 rounded-xl bg-[#F59E0B] px-3 text-sm font-bold hover:bg-[#D97706]"><Truck size={15} className="mr-1.5" />ติ๊กส่งแล้ว</Button>}
                        </div>
                      )}
                      <div className="grid gap-2 min-[420px]:grid-cols-3">
                        <Button onClick={() => openSavedOrder(order.orderId)} variant="outline" className="h-10 rounded-xl px-3 text-sm font-black"><FileText size={15} className="mr-1.5 shrink-0" />ดูบิล</Button>
                        <Button onClick={() => printSavedReceipt(order)} variant="outline" className="h-10 rounded-xl px-3 text-sm font-black"><Printer size={15} className="mr-1.5 shrink-0" />พิมพ์ซ้ำ</Button>
                        <Button onClick={() => exportSavedReceiptPdf(order)} disabled={receiptBusy} variant="outline" className="h-10 rounded-xl px-3 text-sm font-black disabled:opacity-50"><FileText size={15} className="mr-1.5 shrink-0" />ดาวน์โหลด</Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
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

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6">
              <Card className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border bg-white shadow-2xl">
                <CardContent className="p-6">
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.25em] text-[#96342F]">Saved Order</p>
                      <h3 className="mt-1 text-3xl font-black">{viewingOrder.orderId}</h3>
                      <p className="mt-1 text-sm text-[#777]">{viewingOrder.customerName} · {viewingOrder.time} · ผู้ขาย {viewingOrder.seller}</p>
                    </div>
                    <button onClick={closeSavedOrder} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777]">
                      <X size={20} />
                    </button>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                    <div className="space-y-5">
                      <div>
                        <h4 className="mb-3 text-xl font-black">แก้ไขรายการสินค้า</h4>
                        <div className="space-y-3">
                          {modalItems.map((item) => (
                            <div key={item.productId} className="grid gap-3 rounded-2xl border border-[#ECECEC] p-4 md:grid-cols-[1fr_180px] md:items-center">
                              <div>
                                <p className="font-black">{item.name}</p>
                                <p className="text-sm text-[#777]">ราคา {item.price} บาท/กก. · น้ำหนักเดิม {Number(item.weight || 0).toFixed(3)} กก.</p>
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-black uppercase text-[#777]">ยอดเงิน</label>
                                <Input
                                  id={`edit-order-item-${viewingOrder.orderId}-${item.productId}`}
                                  defaultValue={item.amount}
                                  inputMode="decimal"
                                  className="h-12 rounded-2xl border-[#DDD] text-lg font-black focus-visible:ring-[#96342F]"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid gap-5 md:grid-cols-2">
                        <div>
                          <h4 className="mb-3 text-lg font-black">สถานะชำระเงิน</h4>
                          <div className="grid gap-3">
                            {[
                              ["paid", "จ่ายแล้ว"],
                              ["unpaid", "ยังไม่จ่าย"],
                            ].map(([value, label]) => (
                              <label key={value} className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#ECECEC] p-4 font-black">
                                <span>{label}</span>
                                <input name={`edit-payment-${viewingOrder.orderId}`} type="radio" defaultChecked={viewingOrder.paymentStatus === value} value={value} />
                              </label>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h4 className="mb-3 text-lg font-black">สถานะจัดส่ง</h4>
                          <div className="grid gap-3">
                            {[
                              ["pickup", "รับเอง"],
                              ["pending", "รอจัดส่ง"],
                              ["delivered", "ส่งแล้ว"],
                            ].map(([value, label]) => (
                              <label key={value} className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#ECECEC] p-4 font-black">
                                <span>{label}</span>
                                <input name={`edit-delivery-${viewingOrder.orderId}`} type="radio" defaultChecked={viewingOrder.deliveryStatus === value} value={value} />
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <textarea
                          id={`edit-delivery-address-${viewingOrder.orderId}`}
                          defaultValue={viewingOrder.deliveryAddress || ""}
                          placeholder="ที่อยู่จัดส่ง / หมายเหตุการส่ง"
                          className="min-h-[90px] w-full rounded-2xl border border-[#DDD] p-4 outline-none focus:ring-2 focus:ring-[#96342F]"
                        />
                        <textarea
                          id={`edit-order-note-${viewingOrder.orderId}`}
                          defaultValue={viewingOrder.note || ""}
                          placeholder="หมายเหตุในบิล"
                          className="min-h-[90px] w-full rounded-2xl border border-[#DDD] p-4 outline-none focus:ring-2 focus:ring-[#96342F]"
                        />
                      </div>
                    </div>

                    <aside className="rounded-3xl bg-[#F7F7F7] p-5">
                      <h4 className="text-xl font-black">สรุปบิลเดิม</h4>
                      <div className="mt-4 space-y-3">
                        <InfoBox label="ลูกค้า" value={viewingOrder.customerName} />
                        <InfoBox label="ที่อยู่จัดส่ง" value={viewingOrder.deliveryAddress || "-"} />
                        <div className="rounded-2xl bg-white p-4">
                          <p className="text-sm text-[#777]">ยอดรวมเดิม</p>
                          <p className="mt-1 text-3xl font-black text-[#96342F]">฿{viewingOrder.total.toLocaleString()}</p>
                        </div>
                        <div className="rounded-2xl bg-white p-4">
                          <p className="text-sm text-[#777]">ยอดรวมจากรายการปัจจุบัน</p>
                          <p className="mt-1 text-2xl font-black">฿{modalTotal.toLocaleString()}</p>
                          {modalRoundingAmount > 0 && (
                            <p className="mt-1 text-xs font-bold text-[#96342F]">
                              ปัดเศษลง -฿{modalRoundingAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-[#777]">ยอดที่บันทึกจะปัดจุดทศนิยมลง</p>
                        </div>
                        <div className="flex flex-wrap gap-2"><StatusBadge value={viewingOrder.paymentStatus} /><StatusBadge value={viewingOrder.deliveryStatus} /></div>
                      </div>

                      <div className="mt-6 grid gap-3">
                        <Button onClick={() => updateSavedOrder(viewingOrder.orderId)} className="h-12 rounded-2xl bg-[#96342F] font-black hover:bg-[#742622]">
                          บันทึกแก้ไขบิล
                        </Button>
                        <div className="grid grid-cols-2 gap-3">
                          <Button onClick={() => printSavedReceipt(viewingOrder)} variant="outline" className="h-12 rounded-2xl font-black">
                            <Printer size={17} className="mr-2" />
                            พิมพ์ซ้ำ
                          </Button>
                          <Button onClick={() => exportSavedReceiptPdf(viewingOrder)} disabled={receiptBusy} variant="outline" className="h-12 rounded-2xl font-black disabled:opacity-50">
                            <FileText size={17} className="mr-2" />
                            ดาวน์โหลด
                          </Button>
                        </div>
                        <Button onClick={closeSavedOrder} variant="outline" className="h-12 rounded-2xl font-black">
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
    const activePriceCategory = priceCategories.find((category) => category.id === selectedPriceCategory);
    const activePriceProducts = activePriceCategory
      ? products.filter((product) => product.category === activePriceCategory.id)
      : [];

    return (
      <AppShell {...appShellProps}>
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <PageTitle
            title={activePriceCategory ? activePriceCategory.label : "ตั้งราคาหมูประจำสัปดาห์"}
            subtitle={activePriceCategory ? "แก้ราคากลางของสินค้าในหมวดนี้" : "เลือกหมวดสินค้าเพื่อเข้าไปตั้งราคา"}
            compact
          />
          <div className="flex flex-wrap gap-3">
            {activePriceCategory && (
              <Button
                onClick={() => setSelectedPriceCategory(null)}
                variant="outline"
                className="h-12 rounded-2xl border-[#96342F] px-5 font-black text-[#96342F] hover:bg-[#F8ECEB]"
              >
                <ArrowLeft size={18} className="mr-2" />
                กลับไปเลือกหมวด
              </Button>
            )}
            <div className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#777] shadow-sm">
              <CalendarDays size={16} className="mr-2 inline" />
              2026-W20
            </div>
          </div>
        </div>

        <Card className="rounded-3xl border bg-white shadow-sm">
          <CardContent className="p-6">
            {!activePriceCategory ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {priceCategories.map((category) => {
                  const categoryProducts = products.filter((product) => product.category === category.id);
                  const pricedCount = categoryProducts.filter((product) => Number(product.price || 0) > 0).length;

                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setSelectedPriceCategory(category.id)}
                      className="group overflow-hidden rounded-3xl border border-[#ECECEC] bg-white text-left shadow-sm transition hover:-translate-y-1 hover:border-[#96342F] hover:shadow-xl"
                    >
                      <div className="relative h-36 overflow-hidden">
                        <MeatImage type={category.imageKey} label={category.label} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4 text-white">
                          <p className="text-xs font-black uppercase tracking-[0.18em] text-white/70">Price Group</p>
                          <h3 className="mt-1 text-2xl font-black">{category.label}</h3>
                        </div>
                      </div>
                      <div className="p-4">
                        <p className="min-h-[40px] text-sm font-bold text-[#777]">{category.description}</p>
                        <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#F7F7F7] px-4 py-3">
                          <span className="text-sm font-black text-[#555]">{categoryProducts.length} รายการ</span>
                          <span className="rounded-full bg-[#F8ECEB] px-3 py-1 text-xs font-black text-[#96342F]">{pricedCount} มีราคา</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                <div className="mb-6 grid gap-3 md:grid-cols-2">
                  <Button
                    onClick={copyLastWeekPrices}
                    variant="outline"
                    className="h-12 rounded-2xl border-[#96342F] font-black uppercase text-[#96342F] hover:bg-[#F8ECEB]"
                  >
                    <Copy size={18} className="mr-2" />
                    คัดลอกราคาจากสัปดาห์ที่แล้ว
                  </Button>

                  <Button
                    onClick={saveAllDraftPrices}
                    className="h-12 rounded-2xl bg-[#96342F] font-black uppercase hover:bg-[#742622]"
                  >
                    <Save size={18} className="mr-2" />
                    บันทึกราคาสัปดาห์นี้
                  </Button>
                </div>

                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {activePriceProducts.map((product) => (
                    <Card
                      key={product.id}
                      className="overflow-hidden rounded-3xl border border-[#ECECEC] bg-white shadow-md transition hover:-translate-y-1 hover:border-[#96342F] hover:shadow-xl"
                    >
                      <div className="relative h-40 overflow-hidden">
                        <MeatImage type={product.imageKey} label={product.name} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4 text-white">
                          <h3 className="text-xl font-black uppercase">{product.name}</h3>
                          <div className="mt-2 inline-flex rounded-full bg-white/20 px-3 py-1 text-sm font-bold text-white backdrop-blur">
                            ราคาปัจจุบัน {product.price} บาท/กก.
                          </div>
                        </div>
                      </div>

                      <CardContent className="space-y-4 p-4">
                        <div>
                          <label className="mb-2 block text-sm font-black uppercase text-[#555]">
                            ตั้งราคาต่อกิโลใหม่
                          </label>
                          <Input
                            id={`price-input-${product.id}`}
                            defaultValue={draftPrices[product.id]}
                            onBlur={(event) => {
                              const cleanValue = event.target.value.replace(/[^0-9.]/g, "");
                              event.target.value = cleanValue;
                              setDraftPrices((current) => ({
                                ...current,
                                [product.id]: cleanValue,
                              }));
                            }}
                            placeholder="0"
                            inputMode="decimal"
                            className="h-12 rounded-2xl border-[#96342F] bg-white text-lg font-black focus-visible:ring-[#96342F]"
                          />
                        </div>

                        <div className="rounded-2xl bg-[#F8ECEB] p-4">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-[#777]">ราคาที่ใช้ตอนนี้</span>
                            <b className="text-[#96342F]">{product.price} บาท/กก.</b>
                          </div>
                        </div>

                        <Button
                          onClick={() => updateProductPrice(product.id)}
                          className="h-11 w-full rounded-2xl bg-[#96342F] font-black uppercase hover:bg-[#742622]"
                        >
                          บันทึกราคาสินค้านี้
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  if (page === "dashboard") {
    return (
      <AppShell {...appShellProps}>
        <PageTitle title="Dashboard" subtitle="สรุปยอดขาย ลูกค้า สินค้า เงินค้าง งานส่ง น้ำหนัก และผลกระทบราคา" />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
          <DashCard label="ยอดขายรวม" value={`฿${dashboard.totalSales.toLocaleString()}`} icon={BarChart3} color="#C98984" />
          <DashCard label="ยอดจ่ายแล้ว" value={`฿${dashboard.paidTotal.toLocaleString()}`} icon={CheckCircle2} color="#16A34A" />
          <DashCard label="ยอดยังไม่จ่าย" value={`฿${dashboard.unpaidTotal.toLocaleString()}`} icon={XCircle} color="#B94A43" />
          <DashCard label="รอจัดส่ง" value={dashboard.pendingCount} icon={Truck} color="#F59E0B" />
          <DashCard label="เฉลี่ยต่อบิล" value={`฿${averageBill.toLocaleString()}`} icon={ReceiptText} color="#8B5CF6" />
          <DashCard label="น้ำหนักรวม" value={`${totalKg.toFixed(2)} กก.`} icon={Scale} color="#2563EB" />
        </div>

        <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(400px,0.9fr)]">
          <CardBlock
            title={dashboardRange === "daily" ? "ยอดขายรายวัน" : dashboardRange === "monthly" ? "ยอดขายรายเดือน" : "ยอดขายรายปี"}
            action={
              <SegmentedControl
                value={dashboardRange}
                onChange={setDashboardRange}
                options={[
                  ["daily", "รายวัน"],
                  ["monthly", "รายเดือน"],
                  ["yearly", "รายปี"],
                ]}
              />
            }
          >
            <MiniLineChart data={salesTrendData} />
          </CardBlock>

          <CardBlock title="ยอดขาย 30 วัน">
            <CalendarHeatmap data={salesHeatmapData} />
          </CardBlock>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
          <CardBlock title="Top ลูกค้า">
            <RankingList data={topCustomerData} valuePrefix="฿" emptyText="ยังไม่มีข้อมูลลูกค้า" />
          </CardBlock>

          <CardBlock title="Top สินค้าขายดี">
            <BarChart data={productSalesData.slice(0, 8)} valuePrefix="฿" valueSuffix="" color="#742622" subLabel="ครั้ง" showKg />
          </CardBlock>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <CardBlock title="ยอดค้างชำระ">
            <OrderCompactList orders={unpaidOrders} emptyText="ไม่มีบิลค้างชำระ" tone="red" />
          </CardBlock>

          <CardBlock title="สถานะจัดส่งวันนี้">
            <div className="space-y-5">
              <HorizontalStatusChart data={todayDeliveryChartData} />
              <OrderCompactList orders={pendingDeliveryOrders} emptyText="วันนี้ไม่มีรายการรอจัดส่ง" tone="orange" />
            </div>
          </CardBlock>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <CardBlock title="ยอดขายแยกตามผู้ขาย">
            <BarChart data={sellerSalesData} valuePrefix="฿" valueSuffix="" color="#96342F" subLabel="บิล" />
          </CardBlock>

          <CardBlock title="จ่ายแล้ว / ยังไม่จ่าย">
            <DonutChart data={paymentChartData} centerLabel="ยอดรวม" centerValue={`฿${dashboard.totalSales.toLocaleString()}`} />
          </CardBlock>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
          <CardBlock title="สถานะจัดส่งทั้งหมด">
            <HorizontalStatusChart data={deliveryChartData} />
          </CardBlock>

          <CardBlock title="ยอดขายตามเวลา">
            <MiniLineChart data={hourlySalesData} />
          </CardBlock>
        </div>

        <div className="mt-6">
          <CardBlock title="บิลล่าสุด">
            <OrderCompactList orders={orders.slice(0, 6)} emptyText="ยังไม่มีบิลล่าสุด" />
          </CardBlock>
        </div>
      </AppShell>
    );
  }

  function PageTitle({ title, subtitle, compact = false }) {
    return <div className={compact ? "" : "mb-6"}><p className="mb-2 text-xs font-black uppercase tracking-[0.25em] text-[#96342F]">ร้านหมูชาญชัย</p><h2 className="text-3xl font-black uppercase leading-tight md:text-4xl">{title}</h2><p className="mt-1 text-[#777]">{subtitle}</p></div>;
  }

  function CardBlock({ title, action, children }) {
    return (
      <Card className="rounded-3xl border bg-white shadow-sm">
        <CardContent className="p-6">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <h3 className="text-2xl font-black uppercase">{title}</h3>
            {action}
          </div>
          {children}
        </CardContent>
      </Card>
    );
  }

  function SegmentedControl({ value, onChange, options }) {
    return (
      <div className="inline-flex rounded-2xl bg-[#F3F3F3] p-1">
        {options.map(([id, label]) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`rounded-xl px-4 py-2 text-sm font-black transition ${value === id ? "bg-[#96342F] text-white shadow-sm" : "text-[#777] hover:text-[#96342F]"}`}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }

  function InfoBox({ label, value }) {
    return <div className="rounded-2xl bg-[#F7F7F7] p-4"><p className="text-sm text-[#777]">{label}</p><b>{value}</b></div>;
  }

  function StatusButton({ active, color, onClick, children }) {
    const activeClass = { green: "border-[#22C55E] bg-[#ECFDF5] text-[#16A34A]", red: "border-[#B94A43] bg-[#F8ECEB] text-[#B94A43]", blue: "border-[#3B82F6] bg-[#EFF6FF] text-[#3B82F6]", orange: "border-[#F59E0B] bg-[#FFFBEB] text-[#F59E0B]" };
    return <button onClick={onClick} className={`rounded-2xl border p-4 text-left font-black ${active ? activeClass[color] : "border-[#ECECEC] bg-white text-[#222]"}`}>{children}</button>;
  }

  function DashCard({ label, value, icon: Icon, color }) {
    return <Card className="rounded-3xl border bg-white shadow-sm"><CardContent className="p-5"><div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl text-white" style={{ backgroundColor: color }}><Icon size={24} /></div><p className="text-sm text-[#777]">{label}</p><p className="mt-2 text-3xl font-black" style={{ color }}>{value}</p></CardContent></Card>;
  }

  function BarChart({ data, valuePrefix = "", valueSuffix = "", color = "#96342F", subLabel = "", showKg = false }) {
    const maxValue = Math.max(...data.map((item) => item.value), 1);
    return (
      <div className="space-y-4">
        {data.map((item) => {
          const width = Math.max(8, (item.value / maxValue) * 100);
          return (
            <div key={item.label}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <div>
                  <p className="font-black">{item.label}</p>
                  {showKg ? <p className="text-xs text-[#777]">{item.kg.toFixed(3)} กก.</p> : <p className="text-xs text-[#777]">{item.count || 0} {subLabel}</p>}
                </div>
                <b style={{ color }}>{valuePrefix}{item.value.toLocaleString()}{valueSuffix}</b>
              </div>
              <div className="h-4 overflow-hidden rounded-full bg-[#F1F1F1]">
                <div className="h-full rounded-full transition-all" style={{ width: `${width}%`, backgroundColor: color }} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  function DonutChart({ data, centerLabel, centerValue }) {
    const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
    let current = 0;
    const segments = data.map((item) => {
      const start = current;
      const end = current + (item.value / total) * 100;
      current = end;
      return `${item.color} ${start}% ${end}%`;
    }).join(", ");

    return (
      <div className="grid gap-5 md:grid-cols-[180px_1fr] md:items-center">
        <div className="relative mx-auto h-44 w-44 rounded-full" style={{ background: `conic-gradient(${segments})` }}>
          <div className="absolute inset-6 flex flex-col items-center justify-center rounded-full bg-white text-center shadow-inner">
            <p className="text-xs font-bold text-[#777]">{centerLabel}</p>
            <p className="mt-1 text-xl font-black text-[#96342F]">{centerValue}</p>
          </div>
        </div>
        <div className="space-y-3">
          {data.map((item) => {
            const percent = total ? Math.round((item.value / total) * 100) : 0;
            return (
              <div key={item.label} className="flex items-center justify-between rounded-2xl bg-[#F7F7F7] p-3">
                <div className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <b>{item.label}</b>
                </div>
                <div className="text-right">
                  <p className="font-black">฿{item.value.toLocaleString()}</p>
                  <p className="text-xs text-[#777]">{percent}%</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function HorizontalStatusChart({ data }) {
    const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
    return (
      <div className="space-y-4">
        {data.map((item) => {
          const width = Math.max(8, (item.value / total) * 100);
          return (
            <div key={item.label} className="rounded-2xl bg-[#F7F7F7] p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-3"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} /><b>{item.label}</b></div>
                <b>{item.value} บิล</b>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full" style={{ width: `${width}%`, backgroundColor: item.color }} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  function MiniLineChart({ data }) {
    const values = data.map((item) => Number(item.value || 0));
    const maxValue = Math.max(...values, 1);
    const roughStep = maxValue / 5;
    const magnitude = 10 ** Math.floor(Math.log10(roughStep || 1));
    const normalizedStep = roughStep / magnitude;
    const stepFactor = normalizedStep <= 1 ? 1 : normalizedStep <= 2 ? 2 : normalizedStep <= 5 ? 5 : 10;
    const yStep = stepFactor * magnitude;
    const yMax = yStep * 5;
    const chartWidth = 760;
    const chartHeight = 292;
    const plotLeft = 58;
    const plotRight = 18;
    const plotTop = 26;
    const plotBottom = 205;
    const plotWidth = chartWidth - plotLeft - plotRight;
    const plotHeight = plotBottom - plotTop;
    const yTicks = Array.from({ length: 6 }, (_, index) => index * yStep);
    const points = data.map((item, index) => {
      const x = data.length === 1
        ? plotLeft + plotWidth / 2
        : plotLeft + (index / (data.length - 1)) * plotWidth;
      const y = plotBottom - (Number(item.value || 0) / yMax) * plotHeight;
      return { ...item, x, y };
    });
    const polyline = points.map((point) => `${point.x},${point.y}`).join(" ");
    const total = values.reduce((sum, value) => sum + value, 0);
    const average = data.length ? total / data.length : 0;
    const averageY = plotBottom - (average / yMax) * plotHeight;
    const xLabelStep = Math.max(1, Math.ceil(data.length / 7));
    const best = data.reduce((bestItem, item) => (item.value > bestItem.value ? item : bestItem), data[0] || { label: "-", value: 0 });
    const formatAxisValue = (value) => {
      if (value >= 1000000) return `${(value / 1000000).toFixed(value % 1000000 === 0 ? 0 : 1)}M`;
      if (value >= 1000) return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
      return value.toLocaleString();
    };

    return (
      <div>
        <div className="rounded-2xl border border-[#ECECEC] bg-white p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-stretch lg:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-3">
              <InfoBox label="รวมช่วงนี้" value={`฿${total.toLocaleString()}`} />
              <InfoBox label="จุดสูงสุด" value={best.label} />
              <InfoBox label="ยอดสูงสุด" value={`฿${Number(best.value || 0).toLocaleString()}`} />
            </div>
            <div className="flex min-w-[160px] items-center justify-between rounded-2xl border border-[#EFD4D1] bg-[#F8ECEB] px-4 py-3 lg:flex-col lg:items-end lg:justify-center">
              <span className="text-xs font-black uppercase text-[#777]">ยอดเฉลี่ย</span>
              <b className="text-xl font-black text-[#96342F]">฿{Math.round(average).toLocaleString()}</b>
            </div>
          </div>
          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="h-auto max-h-[292px] w-full"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label="กราฟยอดขาย"
            >
              {yTicks.map((tick) => {
                const y = plotBottom - (tick / yMax) * plotHeight;
                return (
                  <g key={tick}>
                    <line x1={plotLeft} x2={chartWidth - plotRight} y1={y} y2={y} stroke="#E5E7EB" strokeWidth="1" />
                    <text x={plotLeft - 12} y={y + 4} textAnchor="end" fontSize="12" fontWeight="700" fill="#777">
                      {formatAxisValue(tick)}
                    </text>
                  </g>
                );
              })}

              <line x1={plotLeft} x2={plotLeft} y1={plotTop} y2={plotBottom} stroke="#C9C9C9" strokeWidth="1.2" />
              <line x1={plotLeft} x2={chartWidth - plotRight} y1={plotBottom} y2={plotBottom} stroke="#C9C9C9" strokeWidth="1.2" />

              <line
                x1={plotLeft}
                x2={chartWidth - plotRight}
                y1={averageY}
                y2={averageY}
                stroke="#DCA8A4"
                strokeWidth="2"
                strokeDasharray="7 7"
              />

              <polyline
                points={polyline}
                fill="none"
                stroke="#C98984"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {points.map((point, index) => {
                const showXAxisLabel = index === 0 || index === points.length - 1 || index % xLabelStep === 0;
                const showValueLabel = Number(point.value || 0) > 0;

                return (
                  <g key={`${point.label}-${index}`}>
                    <circle cx={point.x} cy={point.y} r="4.5" fill="#FFFFFF" stroke="#96342F" strokeWidth="2.5" />
                    {showValueLabel && (
                      <text x={point.x} y={Math.max(point.y - 11, 16)} textAnchor="middle" fontSize="10" fontWeight="900" fill="#742622">
                        {formatAxisValue(Number(point.value || 0))}
                      </text>
                    )}
                    {showXAxisLabel && (
                      <>
                        <line x1={point.x} x2={point.x} y1={plotBottom} y2={plotBottom + 5} stroke="#BDBDBD" strokeWidth="1" />
                        <text
                          x={point.x}
                          y={plotBottom + 22}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill="#666"
                        >
                          {point.label}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}

            </svg>
          </div>
        </div>
      </div>
    );
  }

  function CalendarHeatmap({ data }) {
    const maxValue = Math.max(...data.map((item) => item.total), 1);

    return (
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(54px, 1fr))" }}
      >
        {data.map((item) => {
          const intensity = item.total / maxValue;
          const background = item.total === 0
            ? "#F3F4F6"
            : intensity > 0.75
              ? "#742622"
              : intensity > 0.45
                ? "#96342F"
                : intensity > 0.2
                  ? "#DCA8A4"
                  : "#EFD4D1";
          const color = intensity > 0.45 ? "#FFFFFF" : "#742622";

          return (
            <button
              key={item.key}
              onClick={() => {
                setSelectedOrderDate(item.key);
                setPage("orders");
              }}
              className="flex min-h-[68px] min-w-0 flex-col items-center justify-center rounded-xl p-2 text-center transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ background, color }}
              title={`${item.label}: ฿${item.total.toLocaleString()} / ${item.count} บิล`}
            >
              <b className="block text-base leading-none">{item.day}</b>
              <span className="mt-2 flex min-h-4 items-center justify-center gap-1">
                {item.count > 0 && <span className="h-2 w-2 rounded-full bg-current" />}
                {item.count > 0 && <span className="text-[11px] font-black">{item.count}</span>}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  function RankingList({ data, valuePrefix = "", valueSuffix = "", emptyText = "ยังไม่มีข้อมูล" }) {
    const maxValue = Math.max(...data.map((item) => item.value), 1);
    if (data.length === 0) return <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-[#777]">{emptyText}</p>;

    return (
      <div className="space-y-3">
        {data.map((item, index) => {
          const width = Math.max(8, (item.value / maxValue) * 100);
          return (
            <div key={item.label} className="rounded-2xl border border-[#ECECEC] p-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F8ECEB] text-sm font-black text-[#96342F]">{index + 1}</span>
                  <div>
                    <b>{item.label}</b>
                    <p className="text-xs text-[#777]">{item.count} บิล · {item.kg.toFixed(3)} กก.</p>
                  </div>
                </div>
                <b className="text-[#96342F]">{valuePrefix}{item.value.toLocaleString()}{valueSuffix}</b>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-[#F3F3F3]">
                <div className="h-full rounded-full bg-[#96342F]" style={{ width: `${width}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  function OrderCompactList({ orders: list, emptyText, tone = "red" }) {
    const toneClass = tone === "orange" ? "text-[#F59E0B]" : tone === "red" ? "text-[#96342F]" : "text-[#96342F]";
    if (list.length === 0) return <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-[#777]">{emptyText}</p>;

    return (
      <div className="space-y-3">
        {list.map((order) => (
          <div key={order.orderId} className="rounded-2xl border border-[#ECECEC] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <b>{order.orderId}</b>
                <p className="mt-1 text-sm text-[#777]">{order.customerName} · {formatThaiDate(getOrderDateKey(order))}</p>
                <p className="mt-1 text-xs text-[#999]">{order.seller} · {order.time}</p>
              </div>
              <p className={`text-right text-xl font-black ${toneClass}`}>฿{Number(order.total || 0).toLocaleString()}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2"><StatusBadge value={order.paymentStatus} /><StatusBadge value={order.deliveryStatus} /></div>
          </div>
        ))}
      </div>
    );
  }

  return null;
}




