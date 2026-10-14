import { useEffect, useMemo, useRef, useState } from "react";
import { formatDateKey, makeDateWithCurrentTime } from "@/domain/pos";
import useSaleDraft from "@/features/sales/hooks/useSaleDraft";
import {
  createPorkReceipt,
  deletePorkReceipt,
  getPorkReceipts,
  updatePorkReceipt,
} from "@/services/posApi";
import {
  buildReceiptItems,
  createClientRequestId,
  getNextReceiptId,
  getReceiptMonthKey,
  normalizePorkReceipts,
  normalizeReceiptForSync,
  receiptItemsAreValid,
  summarizeReceiptItems,
} from "@/features/receiving/receivingDomain";

function errorMessage(error) {
  if (error?.code === "UNKNOWN_ACTION") {
    return "ระบบข้อมูลยังไม่รองรับการบันทึกรายการนี้ กรุณาติดต่อผู้ดูแลระบบ";
  }
  if (error?.code === "RECEIPT_CONFLICT") return "ข้อมูลถูกแก้ไขจากอีกเครื่อง กรุณาโหลดเดือนนี้ใหม่";
  if (error?.code === "RECEIPT_NOT_FOUND") return "ไม่พบรายการรับหมูนี้ อาจถูกลบจากอีกเครื่องแล้ว";
  if (error?.code === "INVALID_NUMBER" && /unitCost supports at most four decimal places/i.test(error?.message || "")) {
    return "ต้นทุน/กก. ต้องไม่เกิน 4 ตำแหน่งทศนิยม กรุณาลองบันทึกอีกครั้ง";
  }
  return error?.message || "เชื่อมต่อระบบข้อมูลไม่สำเร็จ";
}

export default function usePorkReceiving({
  enabled,
  historyLoadMonth = "",
  products,
  receiver,
  backendEnabled,
  onSynced,
  onMutationSynced,
  onError,
}) {
  const receivingProducts = useMemo(
    () => products.map((product) => ({ ...product, price: 0, basePrice: 0, hasCustomPrice: false })),
    [products]
  );
  const draft = useSaleDraft({ products: receivingProducts });
  const [tab, setTab] = useState("new");
  const [receivedDate, setReceivedDate] = useState(() => formatDateKey(new Date()));
  const [sourceName, setSourceName] = useState("");
  const [note, setNote] = useState("");
  const [receipts, setReceipts] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => formatDateKey(new Date()));
  const [loadedMonths, setLoadedMonths] = useState(() => new Set());
  const [loadingMonth, setLoadingMonth] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [formError, setFormError] = useState("");
  const [editingReceiptId, setEditingReceiptId] = useState("");
  const [viewingReceiptId, setViewingReceiptId] = useState("");
  const [busyReceiptId, setBusyReceiptId] = useState("");
  const pendingRequests = useRef(new Set());

  const monthKey = selectedDate.slice(0, 7);
  const selectedProducts = draft.selectedOrderProducts;
  const calculatedItems = useMemo(
    () => buildReceiptItems(selectedProducts, draft.orderLineItems),
    [selectedProducts, draft.orderLineItems]
  );
  const totals = useMemo(() => summarizeReceiptItems(calculatedItems), [calculatedItems]);

  useEffect(() => {
    const requestedMonth = historyLoadMonth || (tab === "history" ? monthKey : "");
    if (!enabled || !requestedMonth || loadedMonths.has(requestedMonth) || loadingMonth === requestedMonth) return;
    loadMonth(requestedMonth);
  }, [enabled, historyLoadMonth, tab, monthKey, loadedMonths, loadingMonth]);

  useEffect(() => {
    if (enabled) return;
    setReceipts([]);
    setLoadedMonths(new Set());
    setViewingReceiptId("");
    setEditingReceiptId("");
    setHistoryError("");
  }, [enabled]);

  async function loadMonth(month, { force = false } = {}) {
    if (!enabled || (!force && loadedMonths.has(month))) return;
    setLoadingMonth(month);
    setHistoryError("");
    try {
      const result = await getPorkReceipts(month);
      const incoming = normalizePorkReceipts(result.receipts || []);
      setReceipts((current) => {
        const localUnsynced = current.filter(
          (receipt) => getReceiptMonthKey(receipt) === month && receipt.sheetSyncStatus !== "synced"
        );
        const localIds = new Set(localUnsynced.map((receipt) => receipt.receiptId));
        const outsideMonth = current.filter((receipt) => getReceiptMonthKey(receipt) !== month);
        return [
          ...localUnsynced,
          ...incoming.filter((receipt) => !localIds.has(receipt.receiptId)).map((receipt) => ({ ...receipt, sheetSyncStatus: "synced" })),
          ...outsideMonth,
        ];
      });
      setLoadedMonths((current) => new Set([...current, month]));
      onSynced?.();
    } catch (error) {
      const message = errorMessage(error);
      setHistoryError(message);
      onError?.(error);
    } finally {
      setLoadingMonth("");
    }
  }

  function resetForm() {
    setReceivedDate(formatDateKey(new Date()));
    setSourceName("");
    setNote("");
    setFormError("");
    setEditingReceiptId("");
    draft.resetDraft();
  }

  function buildPayload({ existing = null } = {}) {
    const receivedAt = makeDateWithCurrentTime(receivedDate).toISOString();
    return {
      ...(existing || {}),
      clientRequestId: existing?.clientRequestId || createClientRequestId(),
      receivedAt,
      sourceName: sourceName.trim(),
      receiverId: receiver.id,
      receiverName: receiver.name,
      note: note.trim(),
      items: calculatedItems,
      ...totals,
    };
  }

  async function save() {
    if (!receiptItemsAreValid(calculatedItems)) {
      setFormError("กรุณากรอกราคารวม ต้นทุน/กก. และน้ำหนักให้คำนวณได้ครบทุกสินค้า");
      return;
    }
    if (editingReceiptId) {
      const current = receipts.find((receipt) => receipt.receiptId === editingReceiptId);
      if (!current || current.sheetSyncStatus !== "synced") return;
      const payload = buildPayload({ existing: current });
      const optimistic = { ...payload, receiptId: current.receiptId, syncOperation: "update", sheetSyncStatus: "pending", sheetSyncError: "" };
      setReceipts((rows) => rows.map((row) => row.receiptId === current.receiptId ? optimistic : row));
      setTab("history");
      setSelectedDate(receivedDate);
      resetForm();
      await syncUpdate(optimistic);
      return;
    }

    const payload = buildPayload();
    const localId = getNextReceiptId(receipts, payload.receivedAt);
    const optimistic = {
      ...payload,
      receiptId: localId,
      sheetSyncStatus: backendEnabled ? "pending" : "synced",
      sheetSyncError: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncOperation: "create",
    };
    setReceipts((rows) => [optimistic, ...rows]);
    setSelectedDate(receivedDate);
    setTab("history");
    resetForm();
    if (backendEnabled) await syncCreate(optimistic);
  }

  async function syncCreate(receipt) {
    if (pendingRequests.current.has(receipt.clientRequestId)) return;
    pendingRequests.current.add(receipt.clientRequestId);
    const payload = normalizeReceiptForSync(receipt);
    setReceipts((rows) => rows.map((row) => row.clientRequestId === receipt.clientRequestId
      ? { ...row, items: payload.items } : row));
    try {
      const result = await createPorkReceipt(payload);
      setReceipts((rows) => rows.map((row) => row.clientRequestId === receipt.clientRequestId ? {
        ...row,
        receiptId: result.receiptId || row.receiptId,
        updatedAt: result.updatedAt || row.updatedAt,
        sheetSyncStatus: "synced",
        sheetSyncError: "",
      } : row));
      onSynced?.();
      onMutationSynced?.();
    } catch (error) {
      setReceipts((rows) => rows.map((row) => row.clientRequestId === receipt.clientRequestId ? {
        ...row,
        sheetSyncStatus: "failed",
        sheetSyncError: errorMessage(error),
      } : row));
      onError?.(error);
    } finally {
      pendingRequests.current.delete(receipt.clientRequestId);
    }
  }

  async function syncUpdate(receipt) {
    if (pendingRequests.current.has(receipt.receiptId)) return;
    pendingRequests.current.add(receipt.receiptId);
    const payload = normalizeReceiptForSync(receipt);
    setReceipts((rows) => rows.map((row) => row.receiptId === receipt.receiptId
      ? { ...row, items: payload.items } : row));
    try {
      const result = await updatePorkReceipt({ ...payload, expectedUpdatedAt: receipt.updatedAt });
      setReceipts((rows) => rows.map((row) => row.receiptId === receipt.receiptId ? {
        ...row,
        updatedAt: result.updatedAt || row.updatedAt,
        sheetSyncStatus: "synced",
        sheetSyncError: "",
      } : row));
      onSynced?.();
      onMutationSynced?.();
    } catch (error) {
      setReceipts((rows) => rows.map((row) => row.receiptId === receipt.receiptId ? {
        ...row,
        sheetSyncStatus: "failed",
        sheetSyncError: errorMessage(error),
      } : row));
      onError?.(error);
    } finally {
      pendingRequests.current.delete(receipt.receiptId);
    }
  }

  function retry(receiptId) {
    const receipt = receipts.find((row) => row.receiptId === receiptId);
    if (!receipt || receipt.sheetSyncStatus !== "failed") return;
    setReceipts((rows) => rows.map((row) => row.receiptId === receiptId ? { ...row, sheetSyncStatus: "pending", sheetSyncError: "" } : row));
    if (receipt.syncOperation === "update") syncUpdate({ ...receipt, sheetSyncStatus: "pending" });
    else syncCreate({ ...receipt, sheetSyncStatus: "pending" });
  }

  function edit(receiptId) {
    const receipt = receipts.find((row) => row.receiptId === receiptId);
    if (!receipt || receipt.sheetSyncStatus !== "synced") return;
    const productMap = new Map(receivingProducts.map((product) => [product.id, product]));
    const custom = receipt.items.filter((item) => item.customItem || !productMap.has(item.productId)).map((item) => ({
      id: item.productId,
      name: item.name,
      price: 0,
      basePrice: 0,
      category: "other",
      imageKey: "processed",
      imageUrl: "",
      isCustomItem: Boolean(item.customItem),
    }));
    draft.replaceCustomOrderProducts(custom);
    draft.replaceOrderLines(receipt.items.reduce((lines, item) => {
      lines[item.productId] = {
        amount: String(item.amount || ""),
        weight: String(item.weight || ""),
        price: String(item.unitCost || ""),
        drivers: ["amount", "weight"],
      };
      return lines;
    }, {}));
    setReceivedDate(formatDateKey(receipt.receivedAt));
    setSourceName(receipt.sourceName || "");
    setNote(receipt.note || "");
    setEditingReceiptId(receiptId);
    setFormError("");
    setTab("new");
  }

  async function remove(receiptId) {
    const receipt = receipts.find((row) => row.receiptId === receiptId);
    if (!receipt || receipt.sheetSyncStatus === "pending") return;
    if (receipt.sheetSyncStatus === "failed" && receipt.syncOperation !== "update") {
      setReceipts((rows) => rows.filter((row) => row.receiptId !== receiptId));
      setViewingReceiptId((current) => current === receiptId ? "" : current);
      return;
    }
    setBusyReceiptId(receiptId);
    try {
      await deletePorkReceipt({ receiptId, expectedUpdatedAt: receipt.updatedAt });
      setReceipts((rows) => rows.filter((row) => row.receiptId !== receiptId));
      setViewingReceiptId((current) => current === receiptId ? "" : current);
      onSynced?.();
      onMutationSynced?.();
    } finally {
      setBusyReceiptId("");
    }
  }

  return {
    tab, setTab, receivedDate, setReceivedDate, sourceName, setSourceName, note, setNote,
    receipts, selectedDate, setSelectedDate, loadingMonth, historyError, formError, editingReceiptId,
    viewingReceiptId, setViewingReceiptId, busyReceiptId, draft, calculatedItems, totals,
    save, retry, edit, remove, resetForm, reloadMonth: () => loadMonth(monthKey, { force: true }),
  };
}
