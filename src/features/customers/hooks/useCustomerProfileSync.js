import { useEffect, useRef, useState } from "react";
import {
  calculateOrderLine,
  serializeProfileCustomPrices,
  serializeSavedCustomProducts,
  serializeSavedProductIds,
} from "@/domain/pos";
import { upsertCustomer } from "@/services/posApi";

function buildCustomerProfileFromLines(customer, products, lines) {
  const productIds = Object.keys(lines || {}).filter((productId) =>
    products.some((product) => product.id === productId)
  );
  const invalidPriceProduct = productIds.find(
    (productId) => calculateOrderLine(lines[productId]).price <= 0
  );

  if (invalidPriceProduct) {
    const product = products.find((item) => item.id === invalidPriceProduct);
    return { error: `ใส่ราคา/กก. ของ ${product?.name || "สินค้า"} ก่อน` };
  }

  const customPrices = productIds.reduce((prices, productId) => {
    const price = calculateOrderLine(lines[productId]).price;
    if (price > 0) prices[productId] = Number(price.toFixed(2));
    return prices;
  }, {});
  const savedCustomProducts = productIds
    .map((productId) => products.find((product) => product.id === productId))
    .filter((product) => product?.isCustomItem)
    .map(({ id, name }) => ({ id, name }));

  return {
    customer: {
      ...customer,
      customPrices,
      savedProductIds: productIds,
      savedCustomProducts,
    },
  };
}

export default function useCustomerProfileSync({
  customer,
  products,
  orderLineItems,
  canSaveProfile,
  backendEnabled,
  setCustomers,
  onSynced,
  onGlobalError,
}) {
  const [autoUpdateEnabled, setAutoUpdateEnabled] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const timerRef = useRef(null);
  const syncSequenceRef = useRef(0);
  const userChangedLinesRef = useRef(false);

  const canAutoUpdate = canSaveProfile && autoUpdateEnabled;

  function clearTimer() {
    if (!timerRef.current) return;
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }

  function markNeedsSync() {
    if (!canSaveProfile) return;
    userChangedLinesRef.current = true;
    setDirty(true);
    setError("");
  }

  function resetSyncState() {
    clearTimer();
    userChangedLinesRef.current = false;
    setDirty(false);
    setSaving(false);
    setError("");
  }

  function toggleAutoUpdate(checked) {
    setAutoUpdateEnabled(checked);
    clearTimer();
    setError("");
    if (checked) {
      userChangedLinesRef.current = true;
      setDirty(true);
    } else {
      userChangedLinesRef.current = false;
      setDirty(false);
      setSaving(false);
    }
  }

  async function persist(
    lines = orderLineItems,
    { force = false, reportGlobalError = true } = {}
  ) {
    if (!canAutoUpdate && !force) return null;
    if (!canSaveProfile) return null;

    const builtProfile = buildCustomerProfileFromLines(customer, products, lines);
    if (builtProfile.error) {
      setError(builtProfile.error);
      return null;
    }

    const nextCustomer = builtProfile.customer;
    const syncSequence = syncSequenceRef.current + 1;
    syncSequenceRef.current = syncSequence;
    setSaving(true);
    setError("");
    setCustomers((current) =>
      current.map((item) => (item.id === nextCustomer.id ? nextCustomer : item))
    );

    try {
      if (backendEnabled) {
        await upsertCustomer({
          ...nextCustomer,
          customPrices: serializeProfileCustomPrices(
            nextCustomer.customPrices,
            nextCustomer.savedProductIds
          ),
          savedProducts: serializeSavedProductIds(nextCustomer.savedProductIds),
          savedCustomProducts: serializeSavedCustomProducts(nextCustomer.savedCustomProducts),
          active: true,
        });
        onSynced?.();
      }

      if (syncSequenceRef.current === syncSequence) {
        userChangedLinesRef.current = false;
        setDirty(false);
        setSaving(false);
      }
      return nextCustomer;
    } catch (syncError) {
      if (syncSequenceRef.current === syncSequence) {
        setError(syncError?.message || "บันทึกโปรไฟล์ไม่สำเร็จ");
        setSaving(false);
      }
      if (reportGlobalError) onGlobalError?.(syncError);
      return null;
    }
  }

  useEffect(() => {
    if (!canAutoUpdate || !dirty || !userChangedLinesRef.current) return undefined;

    clearTimer();
    const linesSnapshot = orderLineItems;
    timerRef.current = window.setTimeout(() => {
      persist(linesSnapshot);
    }, 1200);

    return clearTimer;
  }, [canAutoUpdate, dirty, orderLineItems, customer?.id]);

  const message = !canSaveProfile
    ? "เลือกโปรไฟล์ลูกค้าเพื่อจำรายการ"
    : !autoUpdateEnabled
      ? "ปิดการจำรายการ"
      : saving
        ? "กำลังบันทึก..."
        : error
          ? error
          : dirty
            ? "มีการเปลี่ยนแปลง"
            : "บันทึกแล้ว";

  const tone = error
    ? "text-[#B94A43]"
    : saving
      ? "text-[#2563EB]"
      : dirty
        ? "text-[#F59E0B]"
        : "text-[#16A34A]";

  return {
    autoUpdateEnabled,
    setAutoUpdateEnabled,
    dirty,
    saving,
    error,
    canAutoUpdate,
    message,
    tone,
    markNeedsSync,
    resetSyncState,
    toggleAutoUpdate,
    clearTimer,
    persist,
  };
}
