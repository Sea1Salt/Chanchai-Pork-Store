import { useCallback, useEffect, useRef, useState } from "react";
import { getPorkReceivingWeightBreakdown } from "@/services/posApi";
import {
  emptyReceivingWeightBreakdown,
  getReceivingWeightBreakdownCacheKey,
  isReceivingWeightBreakdownPeriodMatch,
  normalizeReceivingWeightBreakdownResponse,
} from "@/features/dashboard/receivingWeightBreakdown";

const rangeCache = new Map();

function getErrorMessage(error) {
  if (error?.code === "UNKNOWN_ACTION") {
    return "ระบบข้อมูลยังไม่รองรับข้อมูลน้ำหนักรับหมูรายเดือน/รายปี กรุณาติดต่อผู้ดูแลระบบ";
  }
  if (error?.code === "UNSUPPORTED_PERIOD_SELECTION") {
    return "ระบบข้อมูลยังไม่รองรับการเลือกเดือน กรุณาติดต่อผู้ดูแลระบบ";
  }
  return error?.message || "โหลดข้อมูลน้ำหนักรับหมูไม่สำเร็จ";
}

export default function useReceivingWeightBreakdown({ enabled, range, periodKey = "", refreshKey = 0 }) {
  const cacheKey = getReceivingWeightBreakdownCacheKey(range, periodKey);
  const [data, setData] = useState(() => rangeCache.get(cacheKey)?.data || emptyReceivingWeightBreakdown(range));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestIdRef = useRef(0);

  const load = useCallback(async ({ force = false } = {}) => {
    if (!enabled) return;
    const cached = rangeCache.get(cacheKey);
    if (!force && cached?.refreshKey === refreshKey) {
      setData(cached.data);
      setError("");
      setLoading(false);
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setData(cached?.data || emptyReceivingWeightBreakdown(range));
    setLoading(true);
    setError("");
    try {
      const result = await getPorkReceivingWeightBreakdown(range, periodKey);
      if (requestId !== requestIdRef.current) return;
      if (!isReceivingWeightBreakdownPeriodMatch(result, range, periodKey)) {
        const compatibilityError = new Error("Receiving weight period selection is unsupported.");
        compatibilityError.code = "UNSUPPORTED_PERIOD_SELECTION";
        throw compatibilityError;
      }
      const normalized = normalizeReceivingWeightBreakdownResponse(result, range);
      rangeCache.set(cacheKey, { data: normalized, refreshKey });
      setData(normalized);
    } catch (loadError) {
      if (requestId !== requestIdRef.current) return;
      setError(getErrorMessage(loadError));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [cacheKey, enabled, periodKey, range, refreshKey]);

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
