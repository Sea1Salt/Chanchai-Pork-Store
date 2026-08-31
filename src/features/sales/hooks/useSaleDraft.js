import { useMemo, useState } from "react";
import {
  calculateOrderLine,
  calculateSalesOrderLine,
  getOrderLineDrivers,
  normalizeProfileName,
} from "@/domain/pos";

function createCustomOrderProductId() {
  const randomPart = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID().replace(/-/g, "")
    : `${Date.now()}${Math.random().toString(16).slice(2)}`;
  return `CUSTOM_${randomPart}`.slice(0, 80);
}

function buildUpdatedOrderLine(currentLine, field, value) {
  const hasValue = String(value ?? "").trim() !== "";
  let drivers = getOrderLineDrivers(currentLine).filter((driver) => driver !== field);

  if (hasValue) drivers = [...drivers, field].slice(-2);

  return { ...currentLine, [field]: value, drivers };
}

export default function useSaleDraft({ products, onCatalogChange, roundAmounts = false }) {
  const [orderLineItems, setOrderLineItems] = useState({});
  const [customOrderProducts, setCustomOrderProducts] = useState([]);

  const orderProductOptions = useMemo(
    () => [...products, ...customOrderProducts],
    [products, customOrderProducts]
  );

  const selectedOrderProducts = useMemo(
    () => orderProductOptions.filter((product) => orderLineItems[product.id]),
    [orderLineItems, orderProductOptions]
  );

  const profileEligibleOrderProducts = useMemo(
    () => selectedOrderProducts,
    [selectedOrderProducts]
  );

  const selectedProducts = useMemo(
    () => selectedOrderProducts
      .map((product) => ({
        ...product,
        ...(roundAmounts
          ? calculateSalesOrderLine(orderLineItems[product.id])
          : calculateOrderLine(orderLineItems[product.id])),
      }))
      .filter((product) => product.amount > 0 && product.weight > 0 && product.price > 0),
    [orderLineItems, roundAmounts, selectedOrderProducts]
  );

  const selectedProductIds = useMemo(
    () => new Set(Object.keys(orderLineItems)),
    [orderLineItems]
  );

  function resetCustomOrderProducts() {
    setCustomOrderProducts([]);
  }

  function replaceCustomOrderProducts(productRows) {
    setCustomOrderProducts(Array.isArray(productRows) ? productRows : []);
  }

  function clearOrderLines() {
    setOrderLineItems({});
  }

  function resetDraft() {
    setOrderLineItems({});
    setCustomOrderProducts([]);
  }

  function replaceOrderLines(lines) {
    setOrderLineItems(lines || {});
  }

  function addProduct(product) {
    if (!orderLineItems[product.id]) onCatalogChange?.();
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

  function addCustomProduct(name) {
    const normalizedName = String(name || "").trim().replace(/\s+/g, " ");
    if (!normalizedName) return { ok: false, error: "กรุณาใส่ชื่อสินค้า" };
    if (normalizedName.length > 160) {
      return { ok: false, error: "ชื่อสินค้าต้องไม่เกิน 160 ตัวอักษร" };
    }
    if (/^[=+\-@]/.test(normalizedName)) {
      return { ok: false, error: "ชื่อสินค้าไม่สามารถขึ้นต้นด้วย = + - หรือ @" };
    }

    const duplicate = orderProductOptions.find(
      (product) => normalizeProfileName(product.name) === normalizeProfileName(normalizedName)
    );
    if (duplicate) {
      return {
        ok: false,
        error: orderLineItems[duplicate.id]
          ? "สินค้านี้อยู่ในบิลแล้ว"
          : "มีชื่อนี้ในรายการสินค้าแล้ว กรุณาเลือกจากหมวดสินค้า",
      };
    }

    const product = {
      id: createCustomOrderProductId(),
      name: normalizedName,
      price: 0,
      basePrice: 0,
      category: "other",
      imageKey: "processed",
      imageUrl: "",
      isCustomItem: true,
    };

    setCustomOrderProducts((current) => [...current, product]);
    setOrderLineItems((current) => ({
      ...current,
      [product.id]: {
        amount: "",
        weight: "",
        price: "",
        drivers: [],
      },
    }));
    onCatalogChange?.();

    return { ok: true, product };
  }

  function updateOrderLine(productId, field, value) {
    const currentLineSnapshot = orderLineItems[productId];
    if (currentLineSnapshot) {
      const nextLineSnapshot = buildUpdatedOrderLine(currentLineSnapshot, field, value);
      const currentPrice = calculateOrderLine(currentLineSnapshot).price;
      const nextPrice = calculateOrderLine(nextLineSnapshot).price;
      if (Math.abs(currentPrice - nextPrice) > 0.000001) onCatalogChange?.();
    }

    setOrderLineItems((current) => {
      const currentLine = current[productId];
      if (!currentLine) return current;
      return {
        ...current,
        [productId]: buildUpdatedOrderLine(currentLine, field, value),
      };
    });
  }

  function removeProduct(productId) {
    const isCustomItem = customOrderProducts.some((product) => product.id === productId);
    if (orderLineItems[productId]) onCatalogChange?.();

    setOrderLineItems((current) => {
      const next = { ...current };
      delete next[productId];
      return next;
    });

    if (isCustomItem) {
      setCustomOrderProducts((current) => current.filter((product) => product.id !== productId));
    }
  }

  function clearOrderLine(product) {
    if (orderLineItems[product.id]) onCatalogChange?.();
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

  return {
    orderLineItems,
    customOrderProducts,
    orderProductOptions,
    selectedOrderProducts,
    profileEligibleOrderProducts,
    selectedProducts,
    selectedProductIds,
    addProduct,
    addCustomProduct,
    updateOrderLine,
    removeProduct,
    clearOrderLine,
    clearOrderLines,
    replaceOrderLines,
    replaceCustomOrderProducts,
    resetCustomOrderProducts,
    resetDraft,
  };
}
