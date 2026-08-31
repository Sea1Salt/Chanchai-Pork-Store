import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { exportReceiptElementPdf } from "@/features/receipts/receiptPdf";

export default function useReceivingReceiptManager() {
  const rootRef = useRef(null);
  const busyRef = useRef(false);
  const [snapshot, setSnapshot] = useState(null);
  const [busyReceiptId, setBusyReceiptId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!error) return undefined;
    const timeoutId = window.setTimeout(() => setError(""), 4500);
    return () => window.clearTimeout(timeoutId);
  }, [error]);

  function show(receipt) {
    flushSync(() => setSnapshot(receipt));
  }

  function requireSynced(receipt) {
    if (receipt?.sheetSyncStatus === "synced") return true;
    setError("พิมพ์หรือดาวน์โหลดได้หลังบันทึกลง Google Sheets สำเร็จ");
    return false;
  }

  function print(receipt) {
    setError("");
    if (!requireSynced(receipt)) return;
    show(receipt);
    window.setTimeout(() => window.print(), 0);
  }

  async function exportPdf(receipt) {
    if (busyRef.current || !requireSynced(receipt)) return;
    busyRef.current = true;
    setBusyReceiptId(receipt.receiptId);
    setError("");
    show(receipt);
    try {
      await exportReceiptElementPdf({ receipt: { receiptId: receipt.receiptId }, rootElement: rootRef.current });
    } catch (exportError) {
      setError(exportError?.message || "สร้าง PDF ไม่สำเร็จ");
    } finally {
      busyRef.current = false;
      setBusyReceiptId("");
    }
  }

  return { rootRef, snapshot, busyReceiptId, error, print, exportPdf };
}
