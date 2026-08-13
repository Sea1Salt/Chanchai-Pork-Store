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
import usePorkReceiving from "@/features/receiving/hooks/usePorkReceiving";
import { isOrderSynced, OrderSyncBadge, StatusBadge } from "@/features/orders/OrderBadges";
import ReceiptSurface from "@/features/receipts/ReceiptSurface";
import useReceiptManager from "@/features/receipts/hooks/useReceiptManager";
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
  formatDateKey,
  getNextEntityId,
  getNextOrderId,
  getOrderDateKey,
  getOrdersKg,
  makeDateWithCurrentTime,
  normalizeCustomers,
  normalizeOrders,
  normalizeProfileName,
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
  deleteCustomer as deleteSheetCustomer,
  deleteOrder as deleteSheetOrder,
  getProducts as getSheetProducts,
  isBackendConfigured,
  setProductActive as setSheetProductActive,
  updateOrder as updateSheetOrder,
  updateOrderStatus as updateSheetOrderStatus,
  updateProductPrice as updateSheetProductPrice,
  upsertCustomer as upsertSheetCustomer,
} from "@/services/posApi";

const SellersPage = lazy(() => import("@/features/sellers/SellersPage"));
const PorkReceivingPage = lazy(() => import("@/features/receiving/PorkReceivingPage"));

export default function PorkPOSFrontend() {
  const GENERAL_CUSTOMER_ID = "GENERAL_CUSTOMER";
  const generalCustomer = {
    id: GENERAL_CUSTOMER_ID,
    name: "à¸¥à¸¹à¸à¸„à¹‰à¸²à¸—à¸±à¹ˆà¸§à¹„à¸›",
    address: "",
    note: "à¹ƒà¸Šà¹‰à¸£à¸²à¸„à¸²à¸à¸¥à¸²à¸‡ à¹à¸¥à¸°à¹€à¸£à¸´à¹ˆà¸¡à¸šà¸´à¸¥à¸§à¹ˆà¸²à¸‡",
    customPrices: {},
    savedProductIds: [],
    savedCustomProducts: [],
    systemProfile: true,
  };

  const defaultCustomers = [
    {
      id: "C001",
      name: "à¸„à¸¸à¸“à¹à¸”à¸‡",
      address: "à¸•à¸¥à¸²à¸”à¹€à¸Šà¹‰à¸² à¸‹à¸­à¸¢ 4",
      customPrices: {},
      savedProductIds: [],
      savedCustomProducts: [],
      note: "à¸ªà¹ˆà¸‡à¸Šà¹ˆà¸§à¸‡à¹€à¸¢à¹‡à¸™",
    },
    {
      id: "C002",
      name: "à¸£à¹‰à¸²à¸™à¸›à¹‰à¸²à¸­à¸£",
      address: "à¸£à¹‰à¸²à¸™à¸­à¸²à¸«à¸²à¸£à¸›à¸²à¸à¸‹à¸­à¸¢",
      customPrices: {},
      savedProductIds: [],
      savedCustomProducts: [],
      note: "à¸£à¸±à¸šà¸—à¸¸à¸à¸§à¸±à¸™à¸ˆà¸±à¸™à¸—à¸£à¹Œ",
    },
    {
      id: "C003",
      name: "à¸„à¸¸à¸“à¸šà¸­à¸¢",
      address: "à¸«à¸¡à¸¹à¹ˆà¸šà¹‰à¸²à¸™à¸ªà¸§à¸™à¸”à¸µ",
      customPrices: {},
      savedProductIds: [],
      savedCustomProducts: [],
      note: "à¸Šà¸­à¸šà¸«à¸¡à¸¹à¸šà¸”",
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
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerNote, setNewCustomerNote] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(GENERAL_CUSTOMER_ID);
  const [customerSearch, setCustomerSearch] = useState("");
  const [products, setProducts] = useState(defaultProducts);
  const [priceCatalogProducts, setPriceCatalogProducts] = useState([]);
  const [priceCatalogLoaded, setPriceCatalogLoaded] = useState(false);
  const [priceCatalogLoading, setPriceCatalogLoading] = useState(false);
  const [priceCatalogError, setPriceCatalogError] = useState("");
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
  const netTotal = Math.floor(subtotal);
  const roundingAmount = subtotal - netTotal;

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
    paymentStatus,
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
    paymentStatus,
    deliveryStatus,
    orderNote,
    deliveryAddress,
    syncCheckoutMemo: syncCheckoutMemoFromInputs,
  });

  const appTheme = {
    primary: "#96342F",
    primaryDark: "#742622",
    soft: "#F8ECEB",
    softer: "#EFD4D1",
    text: "#742622",
    label: "à¸‚à¸²à¸›à¸£à¸°à¸ˆà¸³ / Regular",
  };

  const canManagePrices = ["Manager", "Admin"].includes(authSession?.role);
  const canManageReceiving = ["Manager", "Admin"].includes(authSession?.role);
  const canDeleteCustomers = ["Manager", "Admin"].includes(authSession?.role);
  const canManageSellers = authSession?.role === "Admin";
  const porkReceiving = usePorkReceiving({
    enabled: canManageReceiving,
    products,
    receiver: {
      id: authSession?.sellerId || activeSeller.id,
      name: authSession?.name || activeSeller.name,
    },
    sheetsEnabled,
    onSynced: markSynced,
    onError: markSyncError,
  });
  const navItems = [
    { id: "sell", label: "à¸‚à¸²à¸¢à¹ƒà¸«à¸¡à¹ˆ", icon: ShoppingBasket },
    { id: "orders", label: "à¸•à¸´à¸”à¸•à¸²à¸¡à¸šà¸´à¸¥", icon: ClipboardList },
    ...(canManageReceiving ? [{ id: "receiving", label: "à¸£à¸±à¸šà¸«à¸¡à¸¹", icon: PackagePlus }] : []),
    ...(canManagePrices ? [{ id: "prices", label: "à¸•à¸±à¹‰à¸‡à¸£à¸²à¸„à¸²", icon: Settings }] : []),
    ...(canManageSellers ? [{ id: "sellers", label: "à¸œà¸¹à¹‰à¸‚à¸²à¸¢", icon: UsersRound }] : []),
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

  const {
    dashboard,
    sellerSalesData,
    paymentChartData,
    deliveryChartData,
    hourlySalesData,
    productSalesData,
    totalKg,
    averageBill,
    todayDeliveryChartData,
    unpaidOrders,
    pendingDeliveryOrders,
    salesTrendData,
    salesHeatmapData,
    topCustomerData,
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
      const nextProducts = normalizeProducts(result.products || []);
      setPriceCatalogProducts(nextProducts);
      setPriceCatalogLoaded(true);
      setDraftPrices((current) => ({ ...buildDraftPrices(nextProducts), ...current }));
    } catch (error) {
      setPriceCatalogError(error?.message || "à¹‚à¸«à¸¥à¸”à¸£à¸²à¸¢à¸à¸²à¸£à¸ªà¸´à¸™à¸„à¹‰à¸²à¹„à¸¡à¹ˆà¸ªà¸³à¹€à¸£à¹‡à¸ˆ");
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

  function markPaid(orderId) {
    const order = orders.find((item) => item.orderId === orderId);
    if (order && !isOrderSynced(order)) {
      setSyncStatus((current) => ({ ...current, error: "à¸£à¸­à¹ƒà¸«à¹‰à¸šà¸´à¸¥à¸‹à¸´à¸‡à¸à¹Œà¸à¸±à¸š Google Sheets à¸ªà¸³à¹€à¸£à¹‡à¸ˆà¸à¹ˆà¸­à¸™à¹à¸à¹‰à¸ªà¸–à¸²à¸™à¸°" }));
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
      setSyncStatus((current) => ({ ...current, error: "à¸£à¸­à¹ƒà¸«à¹‰à¸šà¸´à¸¥à¸‹à¸´à¸‡à¸à¹Œà¸à¸±à¸š Google Sheets à¸ªà¸³à¹€à¸£à¹‡à¸ˆà¸à¹ˆà¸­à¸™à¹à¸à¹‰à¸ªà¸–à¸²à¸™à¸°" }));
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
      setSyncStatus((current) => ({ ...current, error: "à¸£à¸­à¹ƒà¸«à¹‰à¸šà¸´à¸¥à¸‹à¸´à¸‡à¸à¹Œà¸à¸±à¸š Google Sheets à¸ªà¸³à¹€à¸£à¹‡à¸ˆà¸à¹ˆà¸­à¸™à¸šà¸±à¸™à¸—à¸¶à¸à¹à¸à¹‰à¹„à¸‚" }));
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
      setSyncStatus((current) => ({ ...current, error: "à¸šà¸´à¸¥à¸•à¹‰à¸­à¸‡à¸¡à¸µà¸ªà¸´à¸™à¸„à¹‰à¸²à¸­à¸¢à¹ˆà¸²à¸‡à¸™à¹‰à¸­à¸¢ 1 à¸£à¸²à¸¢à¸à¸²à¸£" }));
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

  async function deleteSavedOrder(orderId) {
    const currentOrder = orders.find((order) => String(order.orderId) === String(orderId));
    if (!currentOrder) return;
    if (currentOrder.sheetSyncStatus === "pending") {
      const error = new Error("à¸£à¸­à¹ƒà¸«à¹‰à¸šà¸´à¸¥à¸‹à¸´à¸‡à¸à¹Œà¸à¸±à¸š Google Sheets à¹€à¸ªà¸£à¹‡à¸ˆà¸à¹ˆà¸­à¸™à¸¥à¸š");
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

  function saveCustomerProfile() {
    const nameInput = document.getElementById("new-customer-name");
    const noteInput = document.getElementById("new-customer-note");

    const customerNameValue = nameInput ? nameInput.value.trim() : newCustomerName.trim();
    const customerNoteValue = noteInput ? noteInput.value.trim() : newCustomerNote.trim();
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
      setProfileError("à¸à¸£à¸¸à¸“à¸²à¸•à¸±à¹‰à¸‡à¸Šà¸·à¹ˆà¸­ Profile");
      return;
    }

    if (allCustomers.some((customer) => normalizeProfileName(customer.name) === normalizeProfileName(customerNameValue))) {
      setProfileError("à¸Šà¸·à¹ˆà¸­ Profile à¸™à¸µà¹‰à¸¡à¸µà¸­à¸¢à¸¹à¹ˆà¹à¸¥à¹‰à¸§ à¸à¸£à¸¸à¸“à¸²à¹ƒà¸Šà¹‰à¸Šà¸·à¹ˆà¸­à¸­à¸·à¹ˆà¸™");
      return;
    }

    if (savedProductIds.length === 0) {
      setProfileError("à¸à¸£à¸¸à¸“à¸²à¹€à¸žà¸´à¹ˆà¸¡à¸ªà¸´à¸™à¸„à¹‰à¸²à¸­à¸¢à¹ˆà¸²à¸‡à¸™à¹‰à¸­à¸¢ 1 à¸£à¸²à¸¢à¸à¸²à¸£à¸à¹ˆà¸­à¸™à¸šà¸±à¸™à¸—à¸¶à¸ Profile");
      return;
    }

    if (savedProductIds.some((productId) => !customPrices[productId])) {
      setProfileError("à¸à¸£à¸¸à¸“à¸²à¸à¸³à¸«à¸™à¸”à¸£à¸²à¸„à¸²/à¸à¸. à¹ƒà¸«à¹‰à¸ªà¸´à¸™à¸„à¹‰à¸²à¸—à¸¸à¸à¸£à¸²à¸¢à¸à¸²à¸£");
      return;
    }

    const newCustomer = {
      id: getNextEntityId(customers, "C"),
      name: customerNameValue,
      address: "",
      note: customerNoteValue,
      customPrices,
      savedProductIds,
      savedCustomProducts,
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
      savedCustomProducts: serializeSavedCustomProducts(savedCustomProducts),
      active: true,
    }));
  }

  function deleteRegularCustomer(customerId) {
    if (!canDeleteCustomers) {
      setProfileError("à¹€à¸‰à¸žà¸²à¸° Manager à¸«à¸£à¸·à¸­ Admin à¹€à¸—à¹ˆà¸²à¸™à¸±à¹‰à¸™à¸—à¸µà¹ˆà¸¥à¸šà¸¥à¸¹à¸à¸„à¹‰à¸²à¹„à¸”à¹‰");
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

  function updateRegularCustomer() {
    const nameInput = document.getElementById("edit-customer-name");
    const noteInput = document.getElementById("edit-customer-note");

    const nextName = nameInput ? nameInput.value.trim() : "";
    const nextNote = noteInput ? noteInput.value.trim() : "";
    if (!nextName || !editingCustomerId) {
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
        savedCustomProducts: serializeSavedCustomProducts(nextCustomer.savedCustomProducts),
        active: true,
      }));
    }
  }

  function goToFreshSale() {
    resetSaleCustomerToGeneral({ clearOrderLines: true });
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

  async function toggleCatalogProductActive(productId, active) {
    setPriceCatalogError("");
    setSyncStatus((current) => ({ ...current, loading: true, error: "" }));
    try {
      const result = await setSheetProductActive(productId, active);
      const product = normalizeProducts([result.product], false)[0];
      setPriceCatalogProducts((current) => current.map((item) => item.id === productId ? product : item));
      setProducts((current) => active
        ? uniqueById([...current.filter((item) => item.id !== productId), product])
        : current.filter((item) => item.id !== productId));
      markSynced();
      return product;
    } catch (error) {
      markSyncError(error);
      throw error;
    }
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

  if (authStatus === "checking" || authStatus === "error") {
    return (
      <AuthBootstrapScreen
        error={authStatus === "error" ? authBootstrapError : ""}
        message={authSession ? "à¸à¸³à¸¥à¸±à¸‡à¹‚à¸«à¸¥à¸”à¸‚à¹‰à¸­à¸¡à¸¹à¸¥à¸£à¹‰à¸²à¸™..." : "à¸à¸³à¸¥à¸±à¸‡à¸•à¸£à¸§à¸ˆà¸ªà¸­à¸š Session..."}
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
          canSaveSelectedProfile: selectedCustomerCanSaveProfile,
          autoUpdateEnabled: autoUpdateCustomerProfile,
          syncMessage: customerProfileSyncMessage,
          syncTone: customerProfileSyncTone,
          saveableProductCount: profileEligibleOrderProducts.length,
          canDeleteCustomers,
          onSearchChange: setCustomerSearch,
          onSelectCustomer: selectCustomerProfile,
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
          error: profileError,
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
          onClose: () => {
            setShowEditCustomerModal(false);
            setEditingCustomerId(null);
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
        totals={{ subtotal, roundingAmount, netTotal }}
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
      <Suspense fallback={<AuthBootstrapScreen message="à¸à¸³à¸¥à¸±à¸‡à¹€à¸›à¸´à¸”à¸«à¸™à¹‰à¸²à¸£à¸±à¸šà¸«à¸¡à¸¹..." />}>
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
        paymentStatus={paymentStatus}
        onPaymentStatusChange={setPaymentStatus}
        deliveryStatus={deliveryStatus}
        onDeliveryStatusChange={setDeliveryStatus}
        deliveryAddress={deliveryAddress}
        onDeliveryAddressChange={setDeliveryAddress}
        orderNote={orderNote}
        onOrderNoteChange={setOrderNote}
        receiptSurface={<ReceiptSurface ref={receiptRef} receipt={receiptSnapshot || buildCheckoutReceipt(orderId)} />}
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
          search: orderSearch,
          onSearchChange: setOrderSearch,
          selectedViewOrderId,
          updatingOrderId,
          syncError: syncStatus.error,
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
          markPaid,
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
        catalogLoading={priceCatalogLoading}
        catalogError={priceCatalogError}
        onRetryCatalog={() => loadPriceCatalog(true)}
        onCreateOtherProduct={createOtherCatalogProduct}
        onSetProductActive={toggleCatalogProductActive}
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

  if (page === "sellers") {
    if (!canManageSellers) return null;
    return (
      <Suspense fallback={<AuthBootstrapScreen message="à¸à¸³à¸¥à¸±à¸‡à¹€à¸›à¸´à¸”à¸«à¸™à¹‰à¸²à¸ˆà¸±à¸”à¸à¸²à¸£à¸œà¸¹à¹‰à¸‚à¸²à¸¢..." />}>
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

