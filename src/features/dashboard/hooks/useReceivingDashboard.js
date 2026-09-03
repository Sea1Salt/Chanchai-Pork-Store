import { useCallback, useEffect, useRef, useState } from "react";
import { getPorkReceivingDashboard } from "@/services/posApi";
import {
  EMPTY_RECEIVING_DASHBOARD_SUMMARY,
  normalizeReceivingDashboardResponse,
} from "@/features/dashboard/receivingDashboard";

const rangeCache = new Map();

function getErrorMessage(error) {
  if (error?.code === "UNKNOWN_ACTION") {
    return "Apps Script ที่เชื่อมต่อยังไม่รองรับกราฟยอดรับหมู กรุณาตรวจ Web App URL และ deploy เวอร์ชันล่าสุด";
  }
  return error?.message || "โหลดข้อมูลยอดรับหมูไม่สำเร็จ";
}

export default function useReceivingDashboard({ enabled, range, refreshKey = 0 }) {
  const [data, setData] = useState(() => rangeCache.get(range)?.data || {
    range,
    summary: EMPTY_RECEIVING_DASHBOARD_SUMMARY,
    trend: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestIdRef = useRef(0);

  const load = useCallback(async ({ force = false } = {}) => {
    if (!enabled) return;
    const cached = rangeCache.get(range);
    if (!force && cached?.refreshKey === refreshKey) {
      setData(cached.data);
      setError("");
      setLoading(false);
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError("");
    try {
      const result = await getPorkReceivingDashboard(range);
      if (requestId !== requestIdRef.current) return;
      const normalized = normalizeReceivingDashboardResponse(result, range);
      rangeCache.set(range, { data: normalized, refreshKey });
      setData(normalized);
    } catch (loadError) {
      if (requestId !== requestIdRef.current) return;
      setError(getErrorMessage(loadError));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [enabled, range, refreshKey]);

  useEffect(() => {
    if (!enabled) return undefined;
    load();
    return () => {
      requestIdRef.current += 1;
    };
  }, [enabled, load]);

  return {
    ...data,
    loading,
    error,
    retry: () => load({ force: true }),
  };
}
