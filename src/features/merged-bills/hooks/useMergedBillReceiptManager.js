import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { exportReceiptElementPdf } from "@/features/receipts/receiptPdf";

export default function useMergedBillReceiptManager() {
  const rootRef = useRef(null);
  const busyRef = useRef(false);
  const [snapshot, setSnapshot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!error) return undefined;
    const timeout = window.setTimeout(() => setError(""), 4500);
    return () => window.clearTimeout(timeout);
  }, [error]);

  function show(mergedBill) { flushSync(() => setSnapshot(mergedBill)); }
  function printMerged(mergedBill) { setError(""); show(mergedBill); window.setTimeout(() => window.print(), 0); }
  async function exportMerged(mergedBill) {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError(""); show(mergedBill);
    try { await exportReceiptElementPdf({ receipt: { mergedBillId: mergedBill?.mergedBillId }, rootElement: rootRef.current }); }
    catch (exportError) { setError(exportError?.message || "สร้าง PDF ไม่สำเร็จ"); }
    finally { busyRef.current = false; setBusy(false); }
  }
  return { rootRef, snapshot, busy, error, printMerged, exportMerged };
}
