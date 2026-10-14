import { useEffect, useState } from "react";
import { getAuthState, getInitialData, loginSeller, logoutSeller } from "@/services/posApi";

const LEGACY_CACHE_KEY = "pork-pos-google-sheets-cache-v5";

export default function useAuthSession({ backendEnabled, setSyncStatus, onSynced, onSyncError, onApplyLoginSellers, onApplyInitialData, onResetSale, onResetStore, onNavigate, onSelectSeller, onClearPin, onCloseMobileNav }) {
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState("checking");
  const [bootstrapError, setBootstrapError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  useEffect(() => {
    if (!backendEnabled) { setStatus("guest"); return undefined; }
    setStatus("checking"); setBootstrapError("");
    try { window.localStorage.removeItem(LEGACY_CACHE_KEY); } catch { /* cleanup must not block auth */ }
    setSyncStatus((current) => ({ ...current, loading: true, error: "" }));
    let cancelled = false;
    async function bootstrap() {
      let data;
      try { data = await getAuthState(); }
      catch (error) {
        if (!cancelled) { setSession(null); setBootstrapError(error?.message || "ไม่สามารถตรวจสอบ Session ได้"); setStatus("error"); onSyncError(error); }
        return;
      }
      if (cancelled) return;
      onApplyLoginSellers(data.sellers);
      if (!data.session) { setSession(null); onNavigate("login"); setStatus("guest"); onSynced(); return; }
      setSession(data.session); onSelectSeller(data.session.sellerId);
      try {
        const initialData = data.initialData || await getInitialData();
        if (cancelled) return;
        onApplyInitialData(initialData); onResetSale(); onNavigate("sell"); setStatus("authenticated"); onSynced();
      } catch (error) {
        if (!cancelled && error?.code === "SESSION_STALE") {
          await expireStaleSession();
        } else if (!cancelled) {
          setBootstrapError(error?.message || "เข้าสู่ระบบแล้ว แต่โหลดข้อมูลร้านไม่สำเร็จ"); setStatus("error"); onSyncError(error);
        }
      }
    }
    bootstrap().finally(() => { if (!cancelled) setSyncStatus((current) => ({ ...current, loading: false })); });
    return () => { cancelled = true; };
  }, [backendEnabled, retryKey]);

  async function login(sellerId, pin) {
    if (loginBusy) return;
    if (!String(pin || "").trim()) { setLoginError("กรุณาใส่รหัส PIN ก่อนเข้าใช้งาน"); return; }
    setLoginBusy(true); setLoginError(""); setSyncStatus((current) => ({ ...current, loading: true, error: "" }));
    try {
      const result = await loginSeller(sellerId, String(pin).trim());
      const nextSession = { sellerId: result.seller.id, name: result.seller.name, role: result.seller.role };
      setSession(nextSession); onSelectSeller(nextSession.sellerId); onClearPin(); setBootstrapError(""); setStatus("checking");
      try {
        onApplyInitialData(result.initialData || await getInitialData()); onResetSale(); onNavigate("sell"); setStatus("authenticated"); onSynced();
      } catch (error) {
        if (error?.code === "SESSION_STALE") await expireStaleSession();
        else { setBootstrapError(error?.message || "เข้าสู่ระบบแล้ว แต่โหลดข้อมูลร้านไม่สำเร็จ"); setStatus("error"); onSyncError(error); }
      }
    } catch (error) {
      const invalid = error?.code === "INVALID_CREDENTIALS";
      setSession(null); setStatus("guest"); setLoginError(invalid ? "รหัส PIN ไม่ถูกต้อง" : error?.message || "เข้าสู่ระบบไม่สำเร็จ");
      if (invalid) onSynced(); else onSyncError(error);
    } finally { setLoginBusy(false); setSyncStatus((current) => ({ ...current, loading: false })); }
  }

  async function logout() {
    onCloseMobileNav(); onNavigate("login"); setSession(null); setStatus("guest"); onClearPin(); setLoginError(""); onResetStore(); onResetSale();
    try { await logoutSeller(); } catch (error) { onSyncError(error); }
  }

  async function expireStaleSession() {
    onCloseMobileNav(); onNavigate("login"); setSession(null); setStatus("guest"); setBootstrapError(""); onClearPin(); onResetStore(); onResetSale();
    setLoginError("Session เดิมไม่ตรงกับฐานข้อมูล กรุณาเข้าสู่ระบบใหม่");
    try { await logoutSeller(); } catch { /* the server already invalidated the stale cookie */ }
    onSynced();
  }

  return { session, status, bootstrapError, loginError, setLoginError, loginBusy, login, logout, expireStaleSession, retry: () => setRetryKey((value) => value + 1) };
}

