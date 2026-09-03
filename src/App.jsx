import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ClipboardList,
  BarChart3,
  Settings,
  ShoppingBasket,
  UsersRound,
  PackagePlus,
} from "lucide-react";
import DashboardPage from "@/features/dashboard/DashboardPage";
import useDashboardData from "@/features/dashboard/hooks/useDashboardData";
import useReceivingDashboard from "@/features/dashboard/hooks/useReceivingDashboard";
import useReceivingWeightBreakdown from "@/features/dashboard/hooks/useReceivingWeightBreakdown";
import LoginPage from "@/features/auth/LoginPage";
import AuthBootstrapScreen from "@/features/auth/AuthBootstrapScreen";
import useAuthSession from "@/features/auth/hooks/useAuthSession";
import CheckoutPage from "@/features/checkout/CheckoutPage";
import PricesPage from "@/features/prices/PricesPage";
import useSaleDraft from "@/features/sales/hooks/useSaleDraft";
import useCustomerProfileSync from "@/features/customers/hooks/useCustomerProfileSync";
import SellPage from "@/features/sales/SellPage";
import useOrderSync from "@/features/orders/hooks/useOrderSync";
import useOrderSave from "@/features/orders/hooks/useOrderSave";
import OrdersPage from "@/features/orders/OrdersPage";
import {
  buildOrderCategorySummary,
  filterOrdersForList,
  orderCategoryFilterIsAvailable,
} from "@/features/orders/orderCategory";
import usePorkReceiving from "@/features/receiving/hooks/usePorkReceiving";
import { isOrderSynced, OrderSyncBadge, StatusBadge } from "@/features/orders/OrderBadges";
import ReceiptSurface from "@/features/receipts/ReceiptSurface";
import useReceiptManager from "@/features/receipts/hooks/useReceiptManager";
import { calculatePaymentSummary } from "@/features/payments/orderPayments";
import MergedBillReceiptSurface from "@/features/merged-bills/MergedBillReceiptSurface";
import useMergedBillReceiptManager from "@/features/merged-bills/hooks/useMergedBillReceiptManager";
import {
  activeMergedBillBySourceOrderId,
  makeMergedBillRequestId,
  normalizeMergedBills,
} from "@/features/merged-bills/mergedBills";
import AppHeader from "@/components/layout/AppHeader";
import {
  HERO_SLIDES,
  RETIRED_PRODUCT_IDS,
  defaultProducts,
  getProductImageKey,
  getProductImageUrl,
  priceCategories,
} from "@/features/products/catalog";
import ProductImage from "@/features/products/ProductImage";
import {
  buildCalendarDays,
  buildDraftPrices,
  calculateOrderLine,
  countCustomerCategories,
  customerMatchesCategoryFilter,
  formatDateKey,
  getBillTotals,
  getCustomerCategoryFilterValue,
  getCustomerCategoryValidationError,
  getNextEntityId,
  getNextOrderId,
  getOrderDateKey,
  getOrdersKg,
  makeDateWithCurrentTime,
  normalizeCustomers,
  normalizeCustomerCategory,
  normalizeOrders,
  normalizeProfileName,
  roundOrderLineAmount,
  normalizeSellers,
  parseSavedCustomProducts,
  parseSavedProductIds,
  serializeProfileCustomPrices,
  serializeSavedCustomProducts,
  serializeSavedProductIds,
  uniqueById,
} from "@/domain/pos";
import {
  createProduct as createSheetProduct,
  cancelMergedBill as cancelSheetMergedBill,
  deleteCustomer as deleteSheetCustomer,
  deleteOrder as deleteSheetOrder,
  deleteProduct as deleteSheetProduct,
  getInitialData,
  getProducts as getSheetProducts,
  isBackendConfigured,
  mergeCustomerBills as mergeSheetCustomerBills,
  recordOrderPayment as recordSheetOrderPayment,
  updateOrder as updateSheetOrder,
  updateOrderStatus as updateSheetOrderStatus,
  updateMergedBillStatus as updateSheetMergedBillStatus,
  updateProductPrice as updateSheetProductPrice,
  updateProductPrices as updateSheetProductPrices,
  upsertCustomer as upsertSheetCustomer,
} from "@/services/posApi";

const SellersPage = lazy(() => import("@/features/sellers/SellersPage"));
const PorkReceivingPage = lazy(() => import("@/features/receiving/PorkReceivingPage"));

function shouldRefreshMergedBillData(error) {
  return new Set([
    "CUSTOMER_NOT_FOUND",
    "ORDER_NOT_FOUND",
    "ORDER_CONFLICT",
    "MERGE_CUSTOMER_MISMATCH",
    "MERGE_ORDER_NOT_UNPAID",
    "ORDER_LOCKED_BY_MERGE",
    "MERGE_SOURCE_CHANGED",
    "MERGED_BILL_PAID_LOCKED",
    "MERGED_BILL_PAYMENT_CONTROLLED",
    "MERGED_BILL_DATA_CONFLICT",
  ]).has(String(error?.code || ""));
}

export default function PorkPOSFrontend() {
  const GENERAL_CUSTOMER_ID = "GENERAL_CUSTOMER";
  const generalCustomer = {
    id: GENERAL_CUSTOMER_ID,
    name: "ลูกค้าทั่วไป",
    address: "",
    note: "ใช้ราคากลาง และเริ่มบิลว่าง",
    category: "",
    customPrices: {},
    savedProductIds: [],
    savedCustomProducts: [],
    systemProfile: true,
  };

  const defaultCustomers = [
    {
      id: "C001",
      name: "คุณแดง",
      address: "ตลาดเช้า ซอย 4",
      customPrices: {},
      savedProductIds: [],
      savedCustomProducts: [],
      note: "ส่งช่วงเย็น",
    },
    {
      id: "C002",
      name: "ร้านป้าอร",
      address: "ร้านอาหารปากซอย",
      customPrices: {},
      savedProductIds: [],
      savedCustomProducts: [],
      note: "รับทุกวันจันทร์",
    },
    {
      id: "C003",
      name: "คุณบอย",
      address: "หมู่บ้านสวนดี",
      customPrices: {},
      savedProductIds: [],
      savedCustomProducts: [],
      note: "ชอบหมูบด",
    },
  ];

  const productCatalogById = new Map(defaultProducts.map((product) => [product.id, product]));
  const productCategoryByName = defaultProducts.reduce((record, product) => {
    record[product.name] = product.category;
    return record;
  }, {});

  const [sellers, setSellers] = useState([]);
  const [page, setPage] = useState("login");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState("");
  const [pin, setPin] = useState("");
  const [customers, setCustomers] = useState(defaultCustomers);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [showEditCustomerModal, setShowEditCustomerModal] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerNote, setNewCustomerNote] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(GENERAL_CUSTOMER_ID);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerCategoryFilter, setCustomerCategoryFilter] = useState("all");
  const [products, setProducts] = useState(defaultProducts);
  const [priceCatalogProducts, setPriceCatalogProducts] = useState([]);
  const [priceCatalogLoaded, setPriceCatalogLoaded] = useState(false);
  const [priceCatalogLoading, setPriceCatalogLoading] = useState(false);
  const [priceCatalogError, setPriceCatalogError] = useState("");
  const [priceSaveBusy, setPriceSaveBusy] = useState(false);
  const [selectedSellCategory, setSelectedSellCategory] = useState("primary");
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [customProductName, setCustomProductName] = useState("");
  const [customProductError, setCustomProductError] = useState("");
  const [selectedPriceCategory, setSelectedPriceCategory] = useState(null);
  const [priceSearch, setPriceSearch] = useState("");
  const [draftPrices, setDraftPrices] = useState(() => {
    const initial = {};
    defaultProducts.forEach((product) => {
      initial[product.id] = String(product.price);
    });
    return initial;
  });
  const [checkoutCashReceived, setCheckoutCashReceived] = useState("");
  const [deliveryStatus, setDeliveryStatus] = useState("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [checkoutDate, setCheckoutDate] = useState(() => formatDateKey(new Date()));
  const [orders, setOrders] = useState([]);
  const [mergedBills, setMergedBills] = useState([]);
  const [mergedBillsMigrationRequired, setMergedBillsMigrationRequired] = useState(false);
  const [mergedBillsBackendUnsupported, setMergedBillsBackendUnsupported] = useState(false);
  const [mergedBillBusy, setMergedBillBusy] = useState(false);
  const [mergedBillError, setMergedBillError] = useState("");
  const [selectedViewOrderId, setSelectedViewOrderId] = useState(null);
  const [orderFilter, setOrderFilter] = useState("all");
  const [orderCategoryFilter, setOrderCategoryFilter] = useState("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [selectedOrderDate, setSelectedOrderDate] = useState(() => formatDateKey(new Date()));
  const [dashboardRange, setDashboardRange] = useState("daily");
  const [receivingDashboardRange, setReceivingDashboardRange] = useState("daily");
  const [receivingWeightRange, setReceivingWeightRange] = useState("monthly");
  const [receivingWeightMonth, setReceivingWeightMonth] = useState(() => formatDateKey(new Date()).slice(0, 7));
  const [receivingDashboardRevision, setReceivingDashboardRevision] = useState(0);
  const sheetsEnabled = isBackendConfigured();
  const customerProfileChangeHandlerRef = useRef(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [syncStatus, setSyncStatus] = useState({
    enabled: sheetsEnabled,
    loading: false,
    error: "",
    lastSyncedAt: "",
  });

  const allCustomers = useMemo(
    () => [
      generalCustomer,
      ...customers.filter((customer) => customer.id !== GENERAL_CUSTOMER_ID),
    ],
    [customers]
  );
  const activeSeller = sellers.find((seller) => seller.id === selectedSeller) || sellers[0] || { id: "", name: "", role: "Seller" };
  const activeCustomer = allCustomers.find((customer) => customer.id === selectedCustomer) || generalCustomer;

  const {
    session: authSession,
    status: authStatus,
    bootstrapError: authBootstrapError,
    loginError,
    setLoginError,
    loginBusy,
    login: loginSellerSession,
    logout: handleSellerLogout,
    expireStaleSession,
    retry: retryAuthBootstrap,
  } = useAuthSession({
    sheetsEnabled,
    setSyncStatus,
    onSynced: markSynced,
    onSyncError: markSyncError,
    onApplyLoginSellers: applyLoginSellers,
    onApplyInitialData: applyInitialData,
    onResetSale: () => resetSaleCustomerToGeneral({ clearOrderLines: true }),
    onResetStore: () => {
      setCustomers(defaultCustomers);
      setProducts(defaultProducts);
      setDraftPrices(buildDraftPrices(defaultProducts));
      setOrders([]);
      setMergedBills([]);
      setMergedBillsMigrationRequired(false);
      setMergedBillsBackendUnsupported(false);
    },
    onNavigate: setPage,
    onSelectSeller: setSelectedSeller,
    onClearPin: () => setPin(""),
    onCloseMobileNav: () => setMobileNavOpen(false),
  });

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

  const selectedCustomerCanSaveProfile =
    Boolean(activeCustomer?.id) &&
    activeCustomer.id !== GENERAL_CUSTOMER_ID &&
    !activeCustomer.systemProfile;

  const {
    orderLineItems,
    customOrderProducts,
    selectedOrderProducts,
    profileEligibleOrderProducts,
    selectedProducts,
    selectedProductIds,
    addProduct: addProductToOrder,
    addCustomProduct: addCustomOrderProductDraft,
    updateOrderLine,
    removeProduct: removeProductFromOrder,
    clearOrderLine,
    clearOrderLines,
    replaceOrderLines,
    replaceCustomOrderProducts,
    resetCustomOrderProducts: resetDraftCustomOrderProducts,
  } = useSaleDraft({
    products: effectiveProducts,
    onCatalogChange: markCustomerProfileNeedsSync,
    roundAmounts: true,
  });

  const {
    autoUpdateEnabled: autoUpdateCustomerProfile,
    setAutoUpdateEnabled: setAutoUpdateCustomerProfile,
    dirty: customerProfileDirty,
    canAutoUpdate: canAutoUpdateCustomerProfile,
    message: customerProfileSyncMessage,
    tone: customerProfileSyncTone,
    markNeedsSync: markCustomerProfileNeedsSyncFromHook,
    resetSyncState: resetCustomerProfileAutoSyncState,
    toggleAutoUpdate: toggleAutoUpdateCustomerProfile,
    clearTimer: clearCustomerProfileSyncTimer,
    persist: persistCustomerProfileFromLines,
  } = useCustomerProfileSync({
    customer: activeCustomer,
    products: selectedOrderProducts,
    orderLineItems,
    canSaveProfile: selectedCustomerCanSaveProfile,
    sheetsEnabled,
    setCustomers,
    onSynced: markSynced,
    onGlobalError: markSyncError,
  });

  useEffect(() => {
    customerProfileChangeHandlerRef.current = markCustomerProfileNeedsSyncFromHook;
  }, [markCustomerProfileNeedsSyncFromHook]);

  const normalizedProductSearch = productSearch.trim().toLowerCase();
  const visibleSellProducts = effectiveProducts.filter((product) => {
    if (normalizedProductSearch) {
      return String(product.name || "").toLowerCase().includes(normalizedProductSearch);
    }
    return product.category === selectedSellCategory;
  });

  const subtotal = selectedProducts.reduce((sum, product) => sum + product.amount, 0);
  const { total: netTotal } = getBillTotals(subtotal);
  const checkoutPaymentSummary = useMemo(
    () => calculatePaymentSummary(netTotal, checkoutCashReceived),
    [checkoutCashReceived, netTotal]
  );

  const {
    syncOrder: syncOrderToSheet,
    retryOrderSync: retrySyncOrder,
  } = useOrderSync({
    orders,
    sheetsEnabled,
    sellerId: authSession?.sellerId || activeSeller.id,
    generalCustomerId: GENERAL_CUSTOMER_ID,
    setOrders,
    setSelectedViewOrderId,
    setSyncStatus,
    onSynced: markSynced,
    onError: markSyncError,
    persistCustomerProfile: persistCustomerProfileFromLines,
  });

  const { saveOrder, saving: saveOrderBusy } = useOrderSave({
    orders,
    checkoutDate,
    seller: activeSeller,
    sellerId: authSession?.sellerId || activeSeller.id,
    customer: activeCustomer,
    products: selectedProducts,
    netTotal,
    paymentStatus: checkoutPaymentSummary.paymentStatus,
    paymentSummary: checkoutPaymentSummary,
    deliveryStatus,
    sheetsEnabled,
    orderLineItems,
    shouldSyncCustomerProfile: customerProfileDirty && canAutoUpdateCustomerProfile,
    getCheckoutMemo: syncCheckoutMemoFromInputs,
    clearCustomerProfileTimer: clearCustomerProfileSyncTimer,
    syncOrder: syncOrderToSheet,
    setOrders,
    setSyncStatus,
    setSelectedOrderDate,
    onNavigateToOrders: () => setPage("orders"),
  });

  const {
    rootRef: receiptRef,
    snapshot: receiptSnapshot,
    busy: receiptBusy,
    error: receiptError,
    buildCheckoutReceipt,
    printCheckout: printReceipt,
    printSaved: printSavedReceipt,
    exportCheckout: exportReceiptPdf,
    exportSaved: exportSavedReceiptPdf,
  } = useReceiptManager({
    selectedProducts,
    netTotal,
    customer: activeCustomer,
    seller: activeSeller,
    checkoutDate,
    paymentStatus: checkoutPaymentSummary.paymentStatus,
    paymentSummary: checkoutPaymentSummary,
    deliveryStatus,
    orderNote,
    deliveryAddress,
    syncCheckoutMemo: syncCheckoutMemoFromInputs,
  });

  const {
    rootRef: mergedBillReceiptRef,
    snapshot: mergedBillReceiptSnapshot,
    busy: mergedBillReceiptBusy,
    error: mergedBillReceiptError,
    printMerged: printMergedBill,
    exportMerged: exportMergedBillPdf,
  } = useMergedBillReceiptManager();

  const appTheme = {
    primary: "#96342F",
    primaryDark: "#742622",
    soft: "#F8ECEB",
    softer: "#EFD4D1",
    text: "#742622",
    label: "ขาประจำ / Regular",
  };

  const canManagePrices = ["Manager", "Admin"].includes(authSession?.role);
  const canManageReceiving = ["Manager", "Admin"].includes(authSession?.role);
  const canManageMergedBills = ["Manager", "Admin"].includes(authSession?.role);
  const activeMergedBillsByOrderId = useMemo(
    () => activeMergedBillBySourceOrderId(mergedBills),
    [mergedBills]
  );
  const canDeleteCustomers = ["Manager", "Admin"].includes(authSession?.role);
  const canManageSellers = authSession?.role === "Admin";
  const porkReceiving = usePorkReceiving({
    enabled: canManageReceiving && page === "receiving",
    historyLoadMonth: "",
    products,
    receiver: {
      id: authSession?.sellerId || activeSeller.id,
      name: authSession?.name || activeSeller.name,
    },
    sheetsEnabled,
    onSynced: markSynced,
    onMutationSynced: () => setReceivingDashboardRevision((revision) => revision + 1),
    onError: markSyncError,
  });
  const receivingDashboard = useReceivingDashboard({
    enabled: page === "dashboard" && canManageReceiving,
    range: receivingDashboardRange,
    refreshKey: receivingDashboardRevision,
  });
  const receivingWeightBreakdown = useReceivingWeightBreakdown({
    enabled: page === "dashboard" && canManageReceiving,
    range: receivingWeightRange,
    periodKey: receivingWeightMonth,
    refreshKey: receivingDashboardRevision,
  });
  const navItems = [
    { id: "sell", label: "ขายใหม่", icon: ShoppingBasket },
    { id: "orders", label: "ติดตามบิล", icon: ClipboardList },
    ...(canManageReceiving ? [{ id: "receiving", label: "รับหมู", icon: PackagePlus }] : []),
    ...(canManagePrices ? [{ id: "prices", label: "ตั้งราคา", icon: Settings }] : []),
    ...(canManageSellers ? [{ id: "sellers", label: "ผู้ขาย", icon: UsersRound }] : []),
    { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  ];

  useEffect(() => {
    if (page === "prices" && authSession && !canManagePrices) setPage("sell");
    if (page === "receiving" && authSession && !canManageReceiving) setPage("sell");
    if (page === "sellers" && authSession && !canManageSellers) setPage("sell");
  }, [page, authSession, canManagePrices, canManageReceiving, canManageSellers]);

  useEffect(() => {
    if (page !== "prices" || !canManagePrices || priceCatalogLoaded || priceCatalogLoading) return;
    loadPriceCatalog();
  }, [page, canManagePrices, priceCatalogLoaded, priceCatalogLoading]);

  const customerCategorySummary = useMemo(
    () => countCustomerCategories(
      customers.filter((customer) => customer.id !== GENERAL_CUSTOMER_ID)
    ),
    [customers]
  );
  const filteredCustomers = useMemo(() => {
    const query = customerSearch.trim().toLocaleLowerCase("th-TH");
    const regularCustomers = customers.filter((customer) => {
      if (customer.id === GENERAL_CUSTOMER_ID) return false;
      const matchesSearch = !query || [
        customer.name,
        customer.category,
        customer.address,
        customer.note,
      ].some((value) => String(value || "").toLocaleLowerCase("th-TH").includes(query));
      return matchesSearch && customerMatchesCategoryFilter(customer, customerCategoryFilter);
    });
    return [generalCustomer, ...regularCustomers];
  }, [customerCategoryFilter, customerSearch, customers]);

  useEffect(() => {
    if (customerCategoryFilter === "all") return;
    if (customerCategoryFilter === "unassigned") {
      if (customerCategorySummary.unassignedCount === 0) setCustomerCategoryFilter("all");
      return;
    }
    const filterExists = customerCategorySummary.categories.some(
      (category) => `category:${category.key}` === customerCategoryFilter
    );
    if (!filterExists) setCustomerCategoryFilter("all");
  }, [customerCategoryFilter, customerCategorySummary]);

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
  const selectedDayOrders = useMemo(
    () => orders.filter((order) => getOrderDateKey(order) === selectedOrderDate),
    [orders, selectedOrderDate]
  );
  const selectedDaySummary = orderDateSummary[selectedOrderDate] || {
    count: 0,
    total: 0,
    unpaid: 0,
    pending: 0,
  };

  const orderCategorySummary = useMemo(
    () => buildOrderCategorySummary(selectedDayOrders, customers, GENERAL_CUSTOMER_ID),
    [customers, selectedDayOrders]
  );

  useEffect(() => {
    if (!orderCategoryFilterIsAvailable(orderCategoryFilter, orderCategorySummary)) {
      setOrderCategoryFilter("all");
    }
  }, [orderCategoryFilter, orderCategorySummary]);

  const filteredOrders = useMemo(
    () => filterOrdersForList({
      orders: selectedDayOrders,
      search: orderSearch,
      statusFilter: orderFilter,
      categoryFilter: orderCategoryFilter,
      customers,
      generalCustomerId: GENERAL_CUSTOMER_ID,
    }),
    [customers, orderCategoryFilter, orderFilter, orderSearch, selectedDayOrders]
  );

  const {
    dashboard,
    sellerSalesData,
    paymentChartData,
    deliveryChartData,
    productSalesData,
    totalKg,
    averageBill,
    todayDeliveryChartData,
    unpaidOrders,
    pendingDeliveryOrders,
    salesTrendData,
    salesHeatmapData,
  } = useDashboardData({ orders, products, sellers, range: dashboardRange });

  function readCustomerPriceInputs(prefix, productRows = products) {
    return productRows.reduce((prices, product) => {
      const input = document.getElementById(`${prefix}-${product.id}`);
      const rawValue = String(input ? input.value : product.price).replace(/[^0-9.]/g, "");
      const price = Number(rawValue || product.price || 0);
      prices[product.id] = price;
      return prices;
    }, {});
  }

  function markCustomerProfileNeedsSync() {
    customerProfileChangeHandlerRef.current?.();
  }

  function resetCustomOrderProducts() {
    resetDraftCustomOrderProducts();
    setCustomProductName("");
    setCustomProductError("");
  }

  function resetSaleCustomerToGeneral({ clearOrderLines: shouldClearOrderLines = false } = {}) {
    resetCustomerProfileAutoSyncState();
    setAutoUpdateCustomerProfile(false);
    setSelectedCustomer(GENERAL_CUSTOMER_ID);
    setCustomerSearch("");
    setCustomerCategoryFilter("all");

    if (shouldClearOrderLines) {
      clearOrderLines();
      resetCustomOrderProducts();
      setSelectedSellCategory("primary");
      setProductSearch("");
      setShowProductPicker(false);
    }
  }

  function addCustomProductToOrder() {
    const result = addCustomOrderProductDraft(customProductName);
    if (!result.ok) {
      setCustomProductError(result.error);
      return;
    }
    setCustomProductName("");
    setCustomProductError("");
  }

  function normalizeProducts(rows = [], includeMissingDefaults = true) {
    const sheetProducts = uniqueById(rows)
      .filter((product) => !RETIRED_PRODUCT_IDS.has(String(product.id || "")))
      .map((product) => {
        const id = String(product.id || "");
        const catalogProduct = productCatalogById.get(id);
        const price = Number(product.price || catalogProduct?.price || 0);

        const active = product.active !== false && String(product.active).toLowerCase() !== "false";
        return catalogProduct
          ? {
              ...product,
              ...catalogProduct,
              price,
              active,
            }
          : {
              ...product,
              id,
              name: String(product.name || ""),
              price,
              active,
              category: String(product.category || productCategoryByName[product.name] || "primary"),
              imageKey: getProductImageKey(product.name, product.category || productCategoryByName[product.name], product.imageKey || "belly"),
              imageUrl: getProductImageUrl(
                product.name,
                product.category || productCategoryByName[product.name]
              ),
            };
      });

    const sheetProductIds = new Set(sheetProducts.map((product) => product.id));
    const missingProducts = includeMissingDefaults
      ? defaultProducts.filter((product) => !sheetProductIds.has(product.id)).map((product) => ({ ...product, active: true }))
      : [];
    return [...sheetProducts, ...missingProducts];
  }

  async function loadPriceCatalog(force = false) {
    if (!canManagePrices || priceCatalogLoading || (priceCatalogLoaded && !force)) return;
    setPriceCatalogLoading(true);
    setPriceCatalogError("");
    try {
      const result = await getSheetProducts(true);
      // Price management must operate on rows that actually exist in Products.
      // The sales catalog intentionally supplements missing defaults, but sending
      // those synthetic rows to the bulk price endpoint makes the whole save fail.
      const nextProducts = normalizeProducts(result.products || [], false);
      setPriceCatalogProducts(nextProducts);
      setPriceCatalogLoaded(true);
      setDraftPrices((current) => ({ ...buildDraftPrices(nextProducts), ...current }));
    } catch (error) {
      setPriceCatalogError(error?.message || "โหลดรายการสินค้าไม่สำเร็จ");
    } finally {
      setPriceCatalogLoading(false);
    }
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
        current === GENERAL_CUSTOMER_ID ||
        nextCustomers.some((customer) => customer.id === current)
          ? current
          : GENERAL_CUSTOMER_ID
      );
    }

    if (nextProducts.length > 0) {
      setProducts(nextProducts);
      setDraftPrices(buildDraftPrices(nextProducts));
      if (!priceCatalogLoaded) setPriceCatalogProducts(nextProducts);
    }

    if (Array.isArray(data.orders)) {
      setOrders(nextOrders);
    }
    const mergedBillsSupported = Object.prototype.hasOwnProperty.call(data || {}, "mergedBills");
    if (Array.isArray(data.mergedBills)) {
      setMergedBills(normalizeMergedBills(data.mergedBills));
    }
    setMergedBillsMigrationRequired(data.mergedBillsMigrationRequired === true);
    setMergedBillsBackendUnsupported(!mergedBillsSupported);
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

  function getOrderStatus(payment, delivery) {
    if (payment === "paid" && (delivery === "pickup" || delivery === "delivered")) return "completed";
    return "active";
  }

  function reconcileMergedBillFromMutation(result) {
    const updated = normalizeMergedBills(result?.mergedBill ? [result.mergedBill] : [])[0];
    if (!updated) return;
    setMergedBills((current) => normalizeMergedBills(current.map((bill) =>
      bill.mergedBillId === updated.mergedBillId ? updated : bill
    )));
  }

  async function markDelivered(orderId) {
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

    if (nextOrder) {
      const result = await runSheetSync(() =>
        updateSheetOrderStatus({
          orderId: nextOrder.orderId,
          paymentStatus: nextOrder.paymentStatus,
          deliveryStatus: nextOrder.deliveryStatus,
          orderStatus: nextOrder.orderStatus,
          expectedUpdatedAt: nextOrder.updatedAt,
        })
      );
      if (!result?.updatedAt) return;
      setOrders((current) => current.map((item) =>
        item.orderId === nextOrder.orderId ? { ...nextOrder, updatedAt: result.updatedAt } : item
      ));
      reconcileMergedBillFromMutation(result);
    }
  }

  async function recordOrderPayment(order, receivedAmount, clientRequestId) {
    if (!order || !isOrderSynced(order)) {
      throw new Error("รอให้บิลซิงก์กับ Google Sheets สำเร็จก่อนรับชำระ");
    }
    try {
      const result = await recordSheetOrderPayment({
        orderId: order.orderId,
        receivedAmount,
        clientRequestId,
        expectedUpdatedAt: order.updatedAt || "",
      });
      const canonicalOrder = normalizeOrders(result?.order ? [result.order] : [])[0];
      if (!canonicalOrder) throw new Error("Backend ไม่ได้ส่งข้อมูลบิลที่อัปเดตกลับมา");
      setOrders((current) => current.map((item) => (
        String(item.orderId) === String(canonicalOrder.orderId)
          ? { ...item, ...canonicalOrder, sheetSyncStatus: "synced", sheetSyncError: "" }
          : item
      )));
      markSynced();
      return { ...result, order: canonicalOrder };
    } catch (error) {
      if (error?.code === "SESSION_STALE") await expireStaleSession();
      if (["ORDER_CONFLICT", "PAYMENT_VERSION_REQUIRED"].includes(error?.code)) {
        try { applyInitialData(await getInitialData()); } catch (refreshError) { markSyncError(refreshError); }
      }
      markSyncError(error);
      throw error;
    }
  }

  async function mergeCustomerBills(customer, selectedOrders) {
    if (!canManageMergedBills || !customer || selectedOrders.length < 2) return false;
    setMergedBillBusy(true);
    setMergedBillError("");
    try {
      const result = await mergeSheetCustomerBills({
        customerId: customer.id,
        clientRequestId: makeMergedBillRequestId(),
        sourceOrders: selectedOrders.map((order) => ({
          orderId: order.orderId,
          expectedUpdatedAt: order.updatedAt || "",
        })),
      });
      const persisted = normalizeMergedBills([result.mergedBill])[0];
      if (!persisted) throw new Error("ข้อมูลบิลรวมที่บันทึกกลับมาไม่ครบ");
      setMergedBills((current) => normalizeMergedBills([...current.filter((bill) => bill.mergedBillId !== persisted.mergedBillId), persisted]));
      markSynced();
      return true;
    } catch (error) {
      if (error?.code === "SESSION_STALE") {
        await expireStaleSession();
        return false;
      }
      if (shouldRefreshMergedBillData(error)) {
        try {
          applyInitialData(await getInitialData());
          setMergedBillError("ข้อมูลบิลเปลี่ยนไปจากที่แสดง ระบบโหลดรายการล่าสุดแล้ว กรุณาเลือกบิลเพื่อรวมใหม่");
        } catch (refreshError) {
          setMergedBillError(refreshError?.message || "โหลดข้อมูลบิลล่าสุดไม่สำเร็จ");
          markSyncError(refreshError);
        }
      } else {
        setMergedBillError(error?.message || "สร้างบิลรวมไม่สำเร็จ");
      }
      markSyncError(error);
      return false;
    } finally {
      setMergedBillBusy(false);
    }
  }

  async function setMergedBillPaymentStatus(mergedBill, paymentStatus) {
    if (!canManageMergedBills || !mergedBill) return false;
    setMergedBillBusy(true);
    setMergedBillError("");
    try {
      const result = await updateSheetMergedBillStatus({
        mergedBillId: mergedBill.mergedBillId,
        paymentStatus,
        expectedUpdatedAt: mergedBill.updatedAt || "",
      });
      const updated = normalizeMergedBills([result.mergedBill])[0];
      if (!updated) throw new Error("ข้อมูลสถานะบิลรวมที่บันทึกกลับมาไม่ครบ");
      setMergedBills((current) => normalizeMergedBills(current.map((bill) => bill.mergedBillId === updated.mergedBillId ? updated : bill)));
      const sourceOrdersById = new Map((result.sourceOrders || []).map((order) => [String(order.orderId || ""), order]));
      const affectedOrderIds = new Set(result.affectedOrderIds || result.paidOrderIds || []);
      setOrders((current) => current.map((order) => {
        const source = sourceOrdersById.get(String(order.orderId || ""));
        if (source) return { ...order, ...source };
        if (!affectedOrderIds.has(order.orderId)) return order;
        return {
          ...order,
          paymentStatus,
          orderStatus: getOrderStatus(paymentStatus, order.deliveryStatus),
          updatedAt: updated.updatedAt,
        };
      }));
      markSynced();
      return true;
    } catch (error) {
      if (shouldRefreshMergedBillData(error)) {
        try {
          applyInitialData(await getInitialData());
        } catch (refreshError) {
          markSyncError(refreshError);
        }
      }
      setMergedBillError(error?.message || (paymentStatus === "paid" ? "ชำระบิลรวมไม่สำเร็จ" : "ยกเลิกการชำระบิลรวมไม่สำเร็จ"));
      markSyncError(error);
      return false;
    } finally {
      setMergedBillBusy(false);
    }
  }

  function markMergedBillPaid(mergedBill) {
    return setMergedBillPaymentStatus(mergedBill, "paid");
  }

  function reverseMergedBillPayment(mergedBill) {
    return setMergedBillPaymentStatus(mergedBill, "unpaid");
  }

  async function cancelMergedBill(mergedBill) {
    if (!canManageMergedBills || !mergedBill) return;
    setMergedBillBusy(true);
    setMergedBillError("");
    try {
      const result = await cancelSheetMergedBill({
        mergedBillId: mergedBill.mergedBillId,
        expectedUpdatedAt: mergedBill.updatedAt || "",
      });
      setMergedBills((current) => normalizeMergedBills(current.map((bill) => bill.mergedBillId === mergedBill.mergedBillId
        ? { ...bill, status: result.status || "cancelled", updatedAt: result.updatedAt || bill.updatedAt }
        : bill)));
      markSynced();
    } catch (error) {
      setMergedBillError(error?.message || "ยกเลิกบิลรวมไม่สำเร็จ");
      markSyncError(error);
    } finally {
      setMergedBillBusy(false);
    }
  }

  function openSavedOrder(orderId) {
    setSelectedViewOrderId(orderId);
  }

  function closeSavedOrder() {
    setSelectedViewOrderId(null);
  }

  async function updateSavedOrder(orderId, committedItems) {
    const currentOrder = orders.find((order) => order.orderId === orderId);
    if (!currentOrder) return;
    const mergedBill = activeMergedBillsByOrderId.get(String(orderId));
    if (mergedBill?.paymentStatus === "paid") {
      setSyncStatus((current) => ({
        ...current,
        error: `ไม่สามารถแก้ไขได้ เพราะบิลนี้อยู่ใน ${mergedBill.mergedBillId} ที่ชำระแล้ว`,
      }));
      return;
    }
    if (mergedBill && !canManageMergedBills) {
      setSyncStatus((current) => ({
        ...current,
        error: "บิลนี้อยู่ในบิลรวม ต้องใช้สิทธิ์ Manager หรือ Admin เพื่อแก้ไข",
      }));
      return;
    }
    if (!isOrderSynced(currentOrder)) {
      setSyncStatus((current) => ({ ...current, error: "รอให้บิลซิงก์กับ Google Sheets สำเร็จก่อนบันทึกแก้ไข" }));
      return;
    }

    const paymentInput = document.querySelector(`input[name="edit-payment-${orderId}"]:checked`);
    const deliveryInput = document.querySelector(`input[name="edit-delivery-${orderId}"]:checked`);
    const addressInput = document.getElementById(`edit-delivery-address-${orderId}`);
    const noteInput = document.getElementById(`edit-order-note-${orderId}`);

    const nextItems = (Array.isArray(committedItems) ? committedItems : currentOrder.items || [])
      .map((item) => {
        if (Array.isArray(committedItems)) {
          const amount = roundOrderLineAmount(item.amount);
          const price = Number(item.price || 0);
          const weight = Math.round((Number(item.weight || 0) + Number.EPSILON) * 1_000) / 1_000;
          return { ...item, amount, price, weight };
        }
        const amountInput = document.getElementById(`edit-order-item-${orderId}-${item.productId}`);
        const cleanAmount = amountInput ? amountInput.value.replace(/[^0-9.]/g, "") : String(item.amount || 0);
        const amount = roundOrderLineAmount(cleanAmount);
        const price = Number(item.price || 0);
        return {
          ...item,
          amount,
          weight: price > 0 ? amount / price : 0,
        };
      })
      .filter((item) => Array.isArray(committedItems)
        ? item.amount > 0 && item.price > 0 && item.weight > 0
        : item.amount > 0);

    if (nextItems.length === 0) {
      setSyncStatus((current) => ({ ...current, error: "บิลต้องมีสินค้าอย่างน้อย 1 รายการ" }));
      return;
    }

    const nextPaymentStatus = paymentInput ? paymentInput.value : currentOrder.paymentStatus;
    const nextDeliveryStatus = deliveryInput ? deliveryInput.value : currentOrder.deliveryStatus;
    const nextOrder = {
      ...currentOrder,
      total: getBillTotals(nextItems.reduce((sum, item) => sum + Number(item.amount || 0), 0)).total,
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
        const canonicalOrder = normalizeOrders(result?.order ? [result.order] : [])[0];
        persistedOrder = canonicalOrder
          ? { ...nextOrder, ...canonicalOrder }
          : { ...nextOrder, updatedAt: result.updatedAt || nextOrder.updatedAt };
        reconcileMergedBillFromMutation(result);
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

  async function deleteSavedOrder(orderId) {
    const currentOrder = orders.find((order) => String(order.orderId) === String(orderId));
    if (!currentOrder) return;
    if (currentOrder.sheetSyncStatus === "pending") {
      const error = new Error("รอให้บิลซิงก์กับ Google Sheets เสร็จก่อนลบ");
      error.code = "ORDER_SYNC_PENDING";
      throw error;
    }

    const removeFromView = () => {
      setOrders((current) => current.filter((order) => String(order.orderId) !== String(orderId)));
      setSelectedViewOrderId((current) => String(current || "") === String(orderId) ? null : current);
    };

    if (currentOrder.sheetSyncStatus === "failed") {
      removeFromView();
      return;
    }

    try {
      await deleteSheetOrder({
        orderId: currentOrder.orderId,
        expectedUpdatedAt: currentOrder.updatedAt || currentOrder.createdAt,
      });
      removeFromView();
      markSynced();
    } catch (error) {
      if (error?.code === "ORDER_NOT_FOUND") {
        removeFromView();
        markSynced();
        return;
      }
      throw error;
    }
  }

  function selectCustomerProfile(customer) {
    resetCustomerProfileAutoSyncState();
    setAutoUpdateCustomerProfile(!customer.systemProfile && customer.id !== GENERAL_CUSTOMER_ID);
    setSelectedCustomer(customer.id);
    if (customer.systemProfile || customer.id === GENERAL_CUSTOMER_ID) {
      resetCustomOrderProducts();
      clearOrderLines();
      setProductSearch("");
      setShowProductPicker(false);
      return;
    }

    const savedProductIds = parseSavedProductIds(customer.savedProductIds);
    const savedCustomProducts = parseSavedCustomProducts(customer.savedCustomProducts);
    replaceCustomOrderProducts(savedCustomProducts);
    if (savedProductIds.length === 0) {
      clearOrderLines();
      return;
    }

    const nextLines = savedProductIds.reduce((lines, productId) => {
      const product = products.find((item) => item.id === productId)
        || savedCustomProducts.find((item) => item.id === productId);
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

    replaceOrderLines(nextLines);
  }

  async function persistCustomerProfile(customer) {
    if (!sheetsEnabled) return;
    setSyncStatus((current) => ({ ...current, loading: true, error: "" }));
    try {
      await upsertSheetCustomer({
        ...customer,
        customPrices: serializeProfileCustomPrices(customer.customPrices, customer.savedProductIds),
        savedProducts: serializeSavedProductIds(customer.savedProductIds),
        savedCustomProducts: serializeSavedCustomProducts(customer.savedCustomProducts),
        active: true,
      });
      markSynced();
    } catch (error) {
      markSyncError(error);
      throw error;
    }
  }

  async function saveCustomerProfile() {
    if (profileSaving) return;
    const nameInput = document.getElementById("new-customer-name");
    const noteInput = document.getElementById("new-customer-note");
    const categoryInput = document.getElementById("new-customer-category");

    const customerNameValue = nameInput ? nameInput.value.trim() : newCustomerName.trim();
    const customerNoteValue = noteInput ? noteInput.value.trim() : newCustomerNote.trim();
    const customerCategoryValue = normalizeCustomerCategory(categoryInput?.value);
    const savedProductIds = profileEligibleOrderProducts.map((product) => product.id);
    const savedCustomProducts = profileEligibleOrderProducts
      .filter((product) => product.isCustomItem)
      .map(({ id, name }) => ({ id, name }));
    const customPrices = profileEligibleOrderProducts.reduce((prices, product) => {
      const calculated = calculateOrderLine(orderLineItems[product.id]);
      const price = calculated.price > 0 ? calculated.price : Number(product.price || 0);
      if (price > 0) prices[product.id] = Number(price.toFixed(2));
      return prices;
    }, {});

    if (!customerNameValue) {
      setProfileError("กรุณาตั้งชื่อ Profile");
      return;
    }

    const categoryError = getCustomerCategoryValidationError(categoryInput?.value);
    if (categoryError) {
      setProfileError(categoryError);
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
      category: customerCategoryValue,
      customPrices,
      savedProductIds,
      savedCustomProducts,
    };

    setProfileSaving(true);
    setProfileError("");
    try {
      await persistCustomerProfile(newCustomer);
      setCustomers((current) => [...current, newCustomer]);
      setSelectedCustomer(newCustomer.id);
      setCustomerCategoryFilter(getCustomerCategoryFilterValue(newCustomer.category));
      setAutoUpdateCustomerProfile(true);
      resetCustomerProfileAutoSyncState();
      setNewCustomerName("");
      setNewCustomerNote("");
      setShowAddCustomerModal(false);
    } catch (error) {
      setProfileError(error?.message || "บันทึกโปรไฟล์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setProfileSaving(false);
    }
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
      clearOrderLines();
    }

    if (deletedCustomer) {
      runSheetSync(() => deleteSheetCustomer(deletedCustomer.id));
    }
  }

  async function updateRegularCustomer() {
    if (profileSaving) return;
    const nameInput = document.getElementById("edit-customer-name");
    const noteInput = document.getElementById("edit-customer-note");
    const categoryInput = document.getElementById("edit-customer-category");

    const nextName = nameInput ? nameInput.value.trim() : "";
    const nextNote = noteInput ? noteInput.value.trim() : "";
    const nextCategory = normalizeCustomerCategory(categoryInput?.value);
    if (!nextName || !editingCustomerId) {
      setProfileError("กรุณากรอกชื่อลูกค้า");
      return;
    }

    const categoryError = getCustomerCategoryValidationError(categoryInput?.value);
    if (categoryError) {
      setProfileError(categoryError);
      return;
    }

    const currentCustomer = customers.find((customer) => customer.id === editingCustomerId);
    const editProducts = [
      ...products,
      ...parseSavedCustomProducts(currentCustomer?.savedCustomProducts),
    ];
    const nextCustomPrices = readCustomerPriceInputs("edit-customer-price", editProducts);
    const nextCustomer = currentCustomer
      ? {
          ...currentCustomer,
          name: nextName,
          note: nextNote,
          category: nextCategory,
          customPrices: nextCustomPrices,
        }
      : null;

    if (!nextCustomer) return;

    setProfileSaving(true);
    setProfileError("");
    try {
      await persistCustomerProfile(nextCustomer);
      setCustomers((current) =>
        current.map((customer) => customer.id === editingCustomerId ? nextCustomer : customer)
      );
      setCustomerCategoryFilter(getCustomerCategoryFilterValue(nextCustomer.category));
      setShowEditCustomerModal(false);
      setEditingCustomerId(null);
    } catch (error) {
      setProfileError(error?.message || "บันทึกการแก้ไขไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setProfileSaving(false);
    }
  }

  function goToFreshSale() {
    resetSaleCustomerToGeneral({ clearOrderLines: true });
    setCheckoutCashReceived("");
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

  function updateProductPrice(productId) {
    const currentProduct = priceCatalogProducts.find((product) => product.id === productId)
      || products.find((product) => product.id === productId);
    const rawValue = readDraftPrice(productId);
    const nextPrice = Number(rawValue || 0);
    setDraftPrices((current) => ({
      ...current,
      [productId]: rawValue,
    }));
    setProducts((current) => current.map((product) => (product.id === productId ? { ...product, price: nextPrice } : product)));
    setPriceCatalogProducts((current) => current.map((product) => (product.id === productId ? { ...product, price: nextPrice } : product)));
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

  async function createOtherCatalogProduct({ name, price }) {
    setPriceCatalogError("");
    setSyncStatus((current) => ({ ...current, loading: true, error: "" }));
    try {
      const result = await createSheetProduct({ name, price, category: "other" });
      const product = normalizeProducts([result.product], false)[0];
      if (!product) throw new Error("Backend did not return the created product.");
      setPriceCatalogProducts((current) => uniqueById([...current, product]));
      setProducts((current) => uniqueById([...current, product]));
      setDraftPrices((current) => ({ ...current, [product.id]: String(product.price) }));
      markSynced();
      return product;
    } catch (error) {
      markSyncError(error);
      throw error;
    }
  }

  async function deleteOtherCatalogProduct(productId) {
    setPriceCatalogError("");
    setSyncStatus((current) => ({ ...current, loading: true, error: "" }));
    try {
      await deleteSheetProduct(productId);
      setPriceCatalogProducts((current) => current.filter((item) => item.id !== productId));
      setProducts((current) => current.filter((item) => item.id !== productId));
      setDraftPrices((current) => {
        const next = { ...current };
        delete next[productId];
        return next;
      });
      markSynced();
    } catch (error) {
      markSyncError(error);
      throw error;
    }
  }

  async function saveAllDraftPrices() {
    if (priceSaveBusy) return;

    const catalogProducts = priceCatalogProducts.length > 0 ? priceCatalogProducts : products;
    const nextDraftPrices = catalogProducts.reduce((draft, product) => {
      draft[product.id] = readDraftPrice(product.id);
      return draft;
    }, {});

    const nextProducts = catalogProducts.map((product) => ({
      ...product,
      price: Number(nextDraftPrices[product.id] || product.price || 0),
    }));

    setDraftPrices(nextDraftPrices);
    setPriceCatalogError("");
    setPriceSaveBusy(true);
    const priceUpdates = nextProducts.map((product) => ({
      productId: product.id,
      newPrice: product.price,
    }));

    try {
      const result = await runSheetSync(async () => {
        try {
          return await updateSheetProductPrices(priceUpdates);
        } catch (error) {
          if (error?.code !== "UNKNOWN_ACTION") throw error;
          return Promise.all(
            nextProducts.map((product) => updateSheetProductPrice({
              productId: product.id,
              name: product.name,
              imageKey: product.imageKey,
              newPrice: product.price,
              changedBy: activeSeller.name,
            }))
          );
        }
      });

      if (!result) {
        setPriceCatalogError("บันทึกราคาไม่สำเร็จ กรุณาลองใหม่");
        return;
      }

      const priceById = new Map(nextProducts.map((product) => [product.id, product.price]));
      setProducts((current) => current.map((product) => (
        priceById.has(product.id) ? { ...product, price: priceById.get(product.id) } : product
      )));
      setPriceCatalogProducts((current) => current.map((product) => (
        priceById.has(product.id) ? { ...product, price: priceById.get(product.id) } : product
      )));
    } finally {
      setPriceSaveBusy(false);
    }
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

  if (authStatus === "checking" || authStatus === "error") {
    return (
      <AuthBootstrapScreen
        error={authStatus === "error" ? authBootstrapError : ""}
        message={authSession ? "กำลังโหลดข้อมูลร้าน..." : "กำลังตรวจสอบ Session..."}
        onRetry={retryAuthBootstrap}
      />
    );
  }

  const appShellProps = {
    header: (
      <AppHeader
        authenticated={Boolean(authSession) && page !== "login"}
        page={page}
        navItems={navItems}
        sellerName={activeSeller.name}
        syncStatus={syncStatus}
        onNavigate={setPage}
        onLogout={handleSellerLogout}
        onOpenMobileNav={() => setMobileNavOpen(true)}
      />
    ),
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
        heroSlides={HERO_SLIDES}
        sellers={sellers}
        selectedSeller={selectedSeller}
        onSellerSelect={(sellerId) => {
          setSelectedSeller(sellerId);
          setLoginError("");
        }}
        pin={pin}
        onPinChange={(value) => {
          setPin(value);
          setLoginError("");
        }}
        loginError={loginError}
        onLogin={() => loginSellerSession(activeSeller.id, pin)}
        loginBusy={loginBusy}
        activeSeller={activeSeller}
        syncStatus={syncStatus}
      />
    );
  }

  if (page === "sell") {
    return (
      <SellPage
        appShellProps={appShellProps}
        seller={activeSeller}
        customer={activeCustomer}
        themePrimary={appTheme.primary}
        profile={{
          customers: filteredCustomers,
          selectedCustomerId: selectedCustomer,
          search: customerSearch,
          categoryFilter: customerCategoryFilter,
          categoryOptions: customerCategorySummary.categories,
          unassignedCount: customerCategorySummary.unassignedCount,
          canSaveSelectedProfile: selectedCustomerCanSaveProfile,
          autoUpdateEnabled: autoUpdateCustomerProfile,
          syncMessage: customerProfileSyncMessage,
          syncTone: customerProfileSyncTone,
          saveableProductCount: profileEligibleOrderProducts.length,
          canDeleteCustomers,
          onSearchChange: setCustomerSearch,
          onCategoryFilterChange: setCustomerCategoryFilter,
          onSelectCustomer: selectCustomerProfile,
          onEditCustomer: (customerId) => {
            setProfileError("");
            setEditingCustomerId(customerId);
            setShowEditCustomerModal(true);
          },
          onDeleteCustomer: deleteRegularCustomer,
          onAutoUpdateChange: toggleAutoUpdateCustomerProfile,
          onOpenSaveProfile: () => {
            setProfileError("");
            setShowAddCustomerModal(true);
          },
        }}
        saveProfileModal={{
          open: showAddCustomerModal,
          products: profileEligibleOrderProducts,
          orderLineItems,
          defaultName: newCustomerName,
          defaultNote: newCustomerNote,
          categorySuggestions: customerCategorySummary.categories.map((category) => category.label),
          error: profileError,
          pending: profileSaving,
          onClose: () => {
            setShowAddCustomerModal(false);
            setNewCustomerName("");
            setNewCustomerNote("");
            setProfileError("");
          },
          onSave: saveCustomerProfile,
        }}
        editProfileModal={{
          open: showEditCustomerModal,
          customer: customers.find((item) => item.id === editingCustomerId),
          products: [
            ...products,
            ...parseSavedCustomProducts(
              customers.find((item) => item.id === editingCustomerId)?.savedCustomProducts
            ),
          ],
          categorySuggestions: customerCategorySummary.categories.map((category) => category.label),
          error: profileError,
          pending: profileSaving,
          onClose: () => {
            setShowEditCustomerModal(false);
            setEditingCustomerId(null);
            setProfileError("");
          },
          onSave: updateRegularCustomer,
        }}
        picker={{
          open: showProductPicker,
          categories: priceCategories,
          selectedCategory: selectedSellCategory,
          productSearch,
          visibleProducts: visibleSellProducts,
          selectedProductIds,
          customProductName,
          customProductError,
          customProducts: customOrderProducts,
          onCategoryChange: (categoryId) => {
            setSelectedSellCategory(categoryId);
            setProductSearch("");
            setCustomProductError("");
          },
          onProductSearchChange: setProductSearch,
          onCustomProductNameChange: (name) => {
            setCustomProductName(name);
            setCustomProductError("");
          },
          onAddCustomProduct: addCustomProductToOrder,
          onAddProduct: addProductToOrder,
          onClose: () => setShowProductPicker(false),
        }}
        draft={{
          selectedOrderProducts,
          selectedProducts,
          orderLineItems,
          onOpenPicker: () => setShowProductPicker(true),
          onUpdateLine: updateOrderLine,
          onRemoveProduct: removeProductFromOrder,
          onClearLine: clearOrderLine,
        }}
        totals={{ subtotal, netTotal }}
        renderProductImage={(product) => (
          <ProductImage
            type={product.imageKey}
            label={product.name}
            category={product.category}
            imageUrl={product.imageUrl}
          />
        )}
        onCheckout={() => setPage("checkout")}
      />
    );
  }

  if (page === "receiving") {
    if (!canManageReceiving) return null;
    return (
      <Suspense fallback={<AuthBootstrapScreen message="กำลังเปิดหน้ารับหมู..." />}>
        <PorkReceivingPage
          appShellProps={appShellProps}
          products={products}
          categories={priceCategories}
          controller={porkReceiving}
        />
      </Suspense>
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
        renderProductImage={(product) => (
          <ProductImage
            type={product.imageKey}
            label={product.name}
            category={product.category}
            imageUrl={product.imageUrl}
          />
        )}
        paymentStatus={checkoutPaymentSummary.paymentStatus}
        cashReceived={checkoutCashReceived}
        onCashReceivedChange={setCheckoutCashReceived}
        paymentSummary={checkoutPaymentSummary}
        deliveryStatus={deliveryStatus}
        onDeliveryStatusChange={setDeliveryStatus}
        deliveryAddress={deliveryAddress}
        onDeliveryAddressChange={setDeliveryAddress}
        orderNote={orderNote}
        onOrderNoteChange={setOrderNote}
        receiptSurface={<ReceiptSurface ref={receiptRef} receipt={receiptSnapshot || buildCheckoutReceipt(orderId)} />}
        netTotal={netTotal}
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
    return (
      <OrdersPage
        appShellProps={appShellProps}
        calendar={{
          selectedDate: selectedOrderDate,
          days: calendarDays,
          summary: selectedDaySummary,
          onDateChange: setSelectedOrderDate,
        }}
        list={{
          orders,
          filteredOrders,
          filter: orderFilter,
          onFilterChange: setOrderFilter,
          categoryFilter: orderCategoryFilter,
          categorySummary: orderCategorySummary,
          onCategoryFilterChange: setOrderCategoryFilter,
          search: orderSearch,
          onSearchChange: setOrderSearch,
          selectedViewOrderId,
          updatingOrderId,
          syncError: syncStatus.error,
          activeMergedBillsByOrderId,
          canManageMergedBills,
        }}
        receipt={{
          surface: <ReceiptSurface ref={receiptRef} receipt={receiptSnapshot} />,
          busy: receiptBusy,
          error: receiptError,
          print: printSavedReceipt,
          exportPdf: exportSavedReceiptPdf,
        }}
        actions={{
          goToFreshSale,
          retrySync: retrySyncOrder,
          recordPayment: recordOrderPayment,
          markDelivered,
          openOrder: openSavedOrder,
          closeOrder: closeSavedOrder,
          updateOrder: updateSavedOrder,
          deleteOrder: deleteSavedOrder,
        }}
        renderStatusBadge={(value, compact = false) => <StatusBadge value={value} compact={compact} />}
        renderSyncBadge={(order) => <OrderSyncBadge order={order} />}
        isOrderSynced={isOrderSynced}
      />
    );
  }
  if (page === "prices") {
    if (!canManagePrices) return null;
    return (
      <PricesPage
        appShellProps={appShellProps}
        categories={priceCategories}
        products={priceCatalogLoaded ? priceCatalogProducts : products}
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
        priceSaveBusy={priceSaveBusy}
        catalogLoading={priceCatalogLoading}
        catalogError={priceCatalogError}
        onRetryCatalog={() => loadPriceCatalog(true)}
        onCreateOtherProduct={createOtherCatalogProduct}
        onDeleteOtherProduct={deleteOtherCatalogProduct}
        renderProductImage={(product) => (
          <ProductImage
            type={product.imageKey}
            label={product.name}
            category={product.category}
            imageUrl={product.imageUrl}
          />
        )}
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
        customers={customers}
        mergedBills={mergedBills}
        mergedBillsMigrationRequired={mergedBillsMigrationRequired}
        mergedBillsBackendUnsupported={mergedBillsBackendUnsupported}
        generalCustomerId={GENERAL_CUSTOMER_ID}
        onOpenCustomerOrder={(order) => {
          setSelectedOrderDate(getOrderDateKey(order));
          setSelectedViewOrderId(order.orderId);
          setPage("orders");
        }}
        productSalesData={productSalesData}
        unpaidOrders={unpaidOrders}
        todayDeliveryChartData={todayDeliveryChartData}
        pendingDeliveryOrders={pendingDeliveryOrders}
        sellerSalesData={sellerSalesData}
        paymentChartData={paymentChartData}
        deliveryChartData={deliveryChartData}
        canManageReceiving={canManageReceiving}
        receivingWeightRange={receivingWeightRange}
        onReceivingWeightRangeChange={setReceivingWeightRange}
        receivingWeightMonth={receivingWeightMonth}
        onReceivingWeightMonthChange={setReceivingWeightMonth}
        receivingWeightBreakdown={receivingWeightBreakdown}
        receivingDashboardRange={receivingDashboardRange}
        onReceivingDashboardRangeChange={setReceivingDashboardRange}
        receivingDashboard={receivingDashboard}
        onOpenReceiving={() => {
          porkReceiving.setTab("history");
          setPage("receiving");
        }}
        orders={orders}
        canManageMergedBills={canManageMergedBills}
        onMergeBills={mergeCustomerBills}
        onMarkMergedBillPaid={markMergedBillPaid}
        onReverseMergedBillPayment={reverseMergedBillPayment}
        onCancelMergedBill={cancelMergedBill}
        onPrintMergedBill={printMergedBill}
        onExportMergedBillPdf={exportMergedBillPdf}
        mergedBillBusy={mergedBillBusy || mergedBillReceiptBusy}
        mergedBillError={mergedBillError || mergedBillReceiptError}
        mergedBillReceiptSurface={<MergedBillReceiptSurface ref={mergedBillReceiptRef} mergedBill={mergedBillReceiptSnapshot} />}
        renderStatusBadge={(value) => <StatusBadge key={value} value={value} />}
      />
    );
  }

  if (page === "sellers") {
    if (!canManageSellers) return null;
    return (
      <Suspense fallback={<AuthBootstrapScreen message="กำลังเปิดหน้าจัดการผู้ขาย..." />}>
        <SellersPage
          appShellProps={appShellProps}
          currentSellerId={authSession?.sellerId || activeSeller.id}
          onSellerListChange={(sellerRows) => {
            const activeSellers = normalizeSellers(sellerRows).filter((seller) => seller.active !== false);
            setSellers(activeSellers);
            setSelectedSeller((current) =>
              activeSellers.some((seller) => seller.id === current)
                ? current
                : (activeSellers[0]?.id || "")
            );
          }}
        />
      </Suspense>
    );
  }

  return null;
}

