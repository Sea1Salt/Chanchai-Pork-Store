import { useEffect, useState } from "react";
import { getAuthState, getInitialData, loginSeller, logoutSeller } from "@/services/posApi";

const LEGACY_CACHE_KEY = "pork-pos-google-sheets-cache-v5";

export default function useAuthSession({ sheetsEnabled, setSyncStatus, onSynced, onSyncError, onApplyLoginSellers, onApplyInitialData, onResetSale, onResetStore, onNavigate, onSelectSeller, onClearPin, onCloseMobileNav }) {
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState("checking");
  const [bootstrapError, setBootstrapError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  useEffect(() => {
    if (!sheetsEnabled) { setStatus("guest"); return undefined; }
    setStatus("checking"); setBootstrapError("");
    try { window.localStorage.removeItem(LEGACY_CACHE_KEY); } catch { /* cleanup must not block auth */ }
    setSyncStatus((current) => ({ ...current, loading: true, error: "" }));
    let cancelled = false;
    async function bootstrap() {
      let data;
      try { data = await getAuthState(); }
      catch (error) {
        if (!cancelled) { setSession(null); setBootstrapError(error?.message || "à¹„à¸¡à¹ˆà¸ªà¸²à¸¡à¸²à¸£à¸–à¸•à¸£à¸§à¸ˆà¸ªà¸­à¸š Session à¹„à¸”à¹‰"); setStatus("error"); onSyncError(error); }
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
        if (!cancelled) { setBootstrapError(error?.message || "à¹€à¸‚à¹‰à¸²à¸ªà¸¹à¹ˆà¸£à¸°à¸šà¸šà¹à¸¥à¹‰à¸§ à¹à¸•à¹ˆà¹‚à¸«à¸¥à¸”à¸‚à¹‰à¸­à¸¡à¸¹à¸¥à¸£à¹‰à¸²à¸™à¹„à¸¡à¹ˆà¸ªà¸³à¹€à¸£à¹‡à¸ˆ"); setStatus("error"); onSyncError(error); }
      }
    }
    bootstrap().finally(() => { if (!cancelled) setSyncStatus((current) => ({ ...current, loading: false })); });
    return () => { cancelled = true; };
  }, [sheetsEnabled, retryKey]);

  async function login(sellerId, pin) {
    if (loginBusy) return;
    if (!String(pin || "").trim()) { setLoginError("à¸à¸£à¸¸à¸“à¸²à¹ƒà¸ªà¹ˆà¸£à¸«à¸±à¸ª PIN à¸à¹ˆà¸­à¸™à¹€à¸‚à¹‰à¸²à¹ƒà¸Šà¹‰à¸‡à¸²à¸™"); return; }
    setLoginBusy(true); setLoginError(""); setSyncStatus((current) => ({ ...current, loading: true, error: "" }));
    try {
      const result = await loginSeller(sellerId, String(pin).trim());
      const nextSession = { sellerId: result.seller.id, name: result.seller.name, role: result.seller.role };
      setSession(nextSession); onSelectSeller(nextSession.sellerId); onClearPin(); setBootstrapError(""); setStatus("checking");
      try {
        onApplyInitialData(result.initialData || await getInitialData()); onResetSale(); onNavigate("sell"); setStatus("authenticated"); onSynced();
      } catch (error) {
        setBootstrapError(error?.message || "à¹€à¸‚à¹‰à¸²à¸ªà¸¹à¹ˆà¸£à¸°à¸šà¸šà¹à¸¥à¹‰à¸§ à¹à¸•à¹ˆà¹‚à¸«à¸¥à¸”à¸‚à¹‰à¸­à¸¡à¸¹à¸¥à¸£à¹‰à¸²à¸™à¹„à¸¡à¹ˆà¸ªà¸³à¹€à¸£à¹‡à¸ˆ"); setStatus("error"); onSyncError(error);
      }
    } catch (error) {
      const invalid = error?.code === "INVALID_CREDENTIALS";
      setSession(null); setStatus("guest"); setLoginError(invalid ? "à¸£à¸«à¸±à¸ª PIN à¹„à¸¡à¹ˆà¸–à¸¹à¸à¸•à¹‰à¸­à¸‡" : error?.message || "à¹€à¸‚à¹‰à¸²à¸ªà¸¹à¹ˆà¸£à¸°à¸šà¸šà¹„à¸¡à¹ˆà¸ªà¸³à¹€à¸£à¹‡à¸ˆ");
      if (invalid) onSynced(); else onSyncError(error);
    } finally { setLoginBusy(false); setSyncStatus((current) => ({ ...current, loading: false })); }
  }

  async function logout() {
    onCloseMobileNav(); onNavigate("login"); setSession(null); setStatus("guest"); onClearPin(); setLoginError(""); onResetStore(); onResetSale();
    try { await logoutSeller(); } catch (error) { onSyncError(error); }
  }

  return { session, status, bootstrapError, loginError, setLoginError, loginBusy, login, logout, retry: () => setRetryKey((value) => value + 1) };
}

