import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Pencil,
  Power,
  Search,
  ShieldCheck,
  UserPlus,
  UsersRound,
  X,
} from "lucide-react";
import { AppShell, PageTitle } from "@/components/pos/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  createSeller,
  getSellers,
  setSellerActive,
  updateSeller,
} from "@/services/posApi";

const EMPTY_DRAFT = {
  id: "",
  name: "",
  role: "Seller",
  pin: "",
  confirmPin: "",
};

const ROLE_OPTIONS = [
  ["Seller", "Seller", "à¸‚à¸²à¸¢à¹à¸¥à¸°à¸ˆà¸±à¸”à¸à¸²à¸£à¸šà¸´à¸¥"],
  ["Manager", "Manager", "à¸•à¸±à¹‰à¸‡à¸£à¸²à¸„à¸²à¹à¸¥à¸°à¸ˆà¸±à¸”à¸à¸²à¸£à¸¥à¸¹à¸à¸„à¹‰à¸²"],
  ["Admin", "Admin", "à¸ˆà¸±à¸”à¸à¸²à¸£à¸œà¸¹à¹‰à¸‚à¸²à¸¢à¸—à¸±à¹‰à¸‡à¸«à¸¡à¸”"],
];

const ROLE_BADGE = {
  Seller: "bg-[#F3F4F6] text-[#555]",
  Manager: "bg-[#FFF7E6] text-[#C47A0A]",
  Admin: "bg-[#F8ECEB] text-[#96342F]",
};

function getInitials(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "S";
}

function getErrorMessage(error) {
  const messages = {
    SELLER_NAME_EXISTS: "à¸Šà¸·à¹ˆà¸­à¸œà¸¹à¹‰à¸‚à¸²à¸¢à¸™à¸µà¹‰à¸¡à¸µà¸­à¸¢à¸¹à¹ˆà¹à¸¥à¹‰à¸§",
    SELLER_NOT_FOUND: "à¹„à¸¡à¹ˆà¸žà¸šà¸œà¸¹à¹‰à¸‚à¸²à¸¢ à¸à¸£à¸¸à¸“à¸²à¹‚à¸«à¸¥à¸”à¸‚à¹‰à¸­à¸¡à¸¹à¸¥à¹ƒà¸«à¸¡à¹ˆ",
    CANNOT_MODIFY_SELF: "à¹„à¸¡à¹ˆà¸ªà¸²à¸¡à¸²à¸£à¸–à¹€à¸›à¸¥à¸µà¹ˆà¸¢à¸™à¸Šà¸·à¹ˆà¸­ à¸šà¸—à¸šà¸²à¸— à¸«à¸£à¸·à¸­à¸›à¸´à¸”à¸šà¸±à¸à¸Šà¸µà¸—à¸µà¹ˆà¸à¸³à¸¥à¸±à¸‡à¹ƒà¸Šà¹‰à¸‡à¸²à¸™à¸­à¸¢à¸¹à¹ˆà¹„à¸”à¹‰",
    LAST_ADMIN_REQUIRED: "à¸•à¹‰à¸­à¸‡à¸¡à¸µ Admin à¸—à¸µà¹ˆà¹€à¸›à¸´à¸”à¹ƒà¸Šà¹‰à¸‡à¸²à¸™à¸­à¸¢à¹ˆà¸²à¸‡à¸™à¹‰à¸­à¸¢ 1 à¸„à¸™",
    INVALID_PIN: "PIN à¸•à¹‰à¸­à¸‡à¹€à¸›à¹‡à¸™à¸•à¸±à¸§à¹€à¸¥à¸‚ 4â€“12 à¸«à¸¥à¸±à¸",
    UNKNOWN_ACTION: "Google Apps Script à¸¢à¸±à¸‡à¹€à¸›à¹‡à¸™à¹€à¸§à¸­à¸£à¹Œà¸Šà¸±à¸™à¹€à¸à¹ˆà¸² à¸à¸£à¸¸à¸“à¸² Deploy Code.gs à¹€à¸§à¸­à¸£à¹Œà¸Šà¸±à¸™à¸¥à¹ˆà¸²à¸ªà¸¸à¸” à¹à¸¥à¹‰à¸§à¸à¸”à¸¥à¸­à¸‡à¹ƒà¸«à¸¡à¹ˆ",
    FORBIDDEN: "à¹€à¸‰à¸žà¸²à¸° Admin à¹€à¸—à¹ˆà¸²à¸™à¸±à¹‰à¸™à¸—à¸µà¹ˆà¸ˆà¸±à¸”à¸à¸²à¸£à¸œà¸¹à¹‰à¸‚à¸²à¸¢à¹„à¸”à¹‰",
    UNAUTHENTICATED: "Session à¸«à¸¡à¸”à¸­à¸²à¸¢à¸¸ à¸à¸£à¸¸à¸“à¸²à¹€à¸‚à¹‰à¸²à¸ªà¸¹à¹ˆà¸£à¸°à¸šà¸šà¹ƒà¸«à¸¡à¹ˆ",
  };
  return messages[error?.code] || error?.message || "à¸”à¸³à¹€à¸™à¸´à¸™à¸à¸²à¸£à¹„à¸¡à¹ˆà¸ªà¸³à¹€à¸£à¹‡à¸ˆ à¸à¸£à¸¸à¸“à¸²à¸¥à¸­à¸‡à¹ƒà¸«à¸¡à¹ˆ";
}

export default function SellersPage({ appShellProps, currentSellerId, onSellerListChange }) {
  const [sellers, setSellers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ tone: "", scope: "", message: "" });

  const isEditingSelf = Boolean(draft.id) && draft.id === currentSellerId;

  const filteredSellers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("th");
    return sellers.filter((seller) => {
      const matchesSearch = !query || String(seller.name || "").toLocaleLowerCase("th").includes(query);
      const matchesRole = roleFilter === "all" || seller.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [roleFilter, search, sellers]);

  const summary = useMemo(() => ({
    total: sellers.length,
    active: sellers.filter((seller) => seller.active !== false).length,
    admins: sellers.filter((seller) => seller.active !== false && seller.role === "Admin").length,
  }), [sellers]);

  async function loadSellers() {
    setLoading(true);
    setStatus({ tone: "", scope: "", message: "" });
    try {
      const result = await getSellers();
      const nextSellers = Array.isArray(result.sellers) ? result.sellers : [];
      setSellers(nextSellers);
      onSellerListChange?.(nextSellers);
    } catch (error) {
      setStatus({ tone: "error", scope: "list", message: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSellers();
  }, []);

  function openCreateForm() {
    setDraft(EMPTY_DRAFT);
    setStatus({ tone: "", scope: "", message: "" });
    setFormOpen(true);
  }

  function openEditForm(seller) {
    setDraft({
      id: seller.id,
      name: seller.name,
      role: seller.role || "Seller",
      pin: "",
      confirmPin: "",
    });
    setStatus({ tone: "", scope: "", message: "" });
    setFormOpen(true);
  }

  function closeMobileForm() {
    setFormOpen(false);
    setStatus((current) => current.tone === "error" && current.scope === "form"
      ? { tone: "", scope: "", message: "" }
      : current);
  }

  function validateDraft() {
    const name = draft.name.trim().replace(/\s+/g, " ");
    if (!name) return "à¸à¸£à¸¸à¸“à¸²à¹ƒà¸ªà¹ˆà¸Šà¸·à¹ˆà¸­à¸œà¸¹à¹‰à¸‚à¸²à¸¢";
    if (name.length > 120) return "à¸Šà¸·à¹ˆà¸­à¸œà¸¹à¹‰à¸‚à¸²à¸¢à¸•à¹‰à¸­à¸‡à¹„à¸¡à¹ˆà¹€à¸à¸´à¸™ 120 à¸•à¸±à¸§à¸­à¸±à¸à¸©à¸£";
    if (/^[=+\-@]/.test(name)) return "à¸Šà¸·à¹ˆà¸­à¸œà¸¹à¹‰à¸‚à¸²à¸¢à¹„à¸¡à¹ˆà¸ªà¸²à¸¡à¸²à¸£à¸–à¸‚à¸¶à¹‰à¸™à¸•à¹‰à¸™à¸”à¹‰à¸§à¸¢ = + - à¸«à¸£à¸·à¸­ @";
    if (!draft.id && !/^\d{4,12}$/.test(draft.pin)) return "PIN à¸•à¹‰à¸­à¸‡à¹€à¸›à¹‡à¸™à¸•à¸±à¸§à¹€à¸¥à¸‚ 4â€“12 à¸«à¸¥à¸±à¸";
    if (draft.id && draft.pin && !/^\d{4,12}$/.test(draft.pin)) return "PIN à¸•à¹‰à¸­à¸‡à¹€à¸›à¹‡à¸™à¸•à¸±à¸§à¹€à¸¥à¸‚ 4â€“12 à¸«à¸¥à¸±à¸";
    if (draft.pin !== draft.confirmPin) return "PIN à¹à¸¥à¸°à¸¢à¸·à¸™à¸¢à¸±à¸™ PIN à¹„à¸¡à¹ˆà¸•à¸£à¸‡à¸à¸±à¸™";
    return "";
  }

  function replaceSeller(nextSeller) {
    const exists = sellers.some((seller) => seller.id === nextSeller.id);
    const next = exists
      ? sellers.map((seller) => seller.id === nextSeller.id ? nextSeller : seller)
      : [...sellers, nextSeller];
    setSellers(next);
    onSellerListChange?.(next);
  }

  async function saveSeller() {
    if (saving) return;
    const validationError = validateDraft();
    if (validationError) {
      setStatus({ tone: "error", scope: "form", message: validationError });
      return;
    }

    setSaving(true);
    setStatus({ tone: "", scope: "", message: "" });
    try {
      const sellerPayload = {
        ...(draft.id ? { id: draft.id } : {}),
        name: draft.name.trim().replace(/\s+/g, " "),
        role: draft.role,
        pin: draft.pin,
      };
      const result = draft.id
        ? await updateSeller(sellerPayload)
        : await createSeller(sellerPayload);
      replaceSeller(result.seller);
      setDraft(EMPTY_DRAFT);
      setFormOpen(false);
      setStatus({
        tone: "success",
        scope: "list",
        message: draft.id ? "à¸šà¸±à¸™à¸—à¸¶à¸à¸‚à¹‰à¸­à¸¡à¸¹à¸¥à¸œà¸¹à¹‰à¸‚à¸²à¸¢à¹à¸¥à¹‰à¸§" : "à¹€à¸žà¸´à¹ˆà¸¡à¸œà¸¹à¹‰à¸‚à¸²à¸¢à¹€à¸£à¸µà¸¢à¸šà¸£à¹‰à¸­à¸¢à¹à¸¥à¹‰à¸§",
      });
    } catch (error) {
      setStatus({ tone: "error", scope: "form", message: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  async function toggleSeller(seller) {
    const nextActive = seller.active === false;
    if (!nextActive && !window.confirm(`à¸›à¸´à¸”à¸à¸²à¸£à¹ƒà¸Šà¹‰à¸‡à¸²à¸™ ${seller.name} à¹ƒà¸Šà¹ˆà¸«à¸£à¸·à¸­à¹„à¸¡à¹ˆ?`)) return;

    setSaving(true);
    setStatus({ tone: "", scope: "", message: "" });
    try {
      const result = await setSellerActive(seller.id, nextActive);
      replaceSeller(result.seller);
      setStatus({
        tone: "success",
        scope: "list",
        message: nextActive ? `à¹€à¸›à¸´à¸”à¹ƒà¸Šà¹‰à¸‡à¸²à¸™ ${seller.name} à¹à¸¥à¹‰à¸§` : `à¸›à¸´à¸”à¹ƒà¸Šà¹‰à¸‡à¸²à¸™ ${seller.name} à¹à¸¥à¹‰à¸§`,
      });
    } catch (error) {
      setStatus({ tone: "error", scope: "list", message: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  const sellerForm = (
    <Card className="rounded-t-3xl border bg-white shadow-2xl lg:rounded-3xl lg:shadow-sm">
      <CardContent className="p-3 sm:p-5 lg:p-6">
        <div className="mb-3 flex items-start justify-between gap-2 sm:mb-5 sm:gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#96342F]">
              {draft.id ? "Edit Seller" : "New Seller"}
            </p>
            <h3 className="mt-0.5 text-lg font-black sm:mt-1 sm:text-xl lg:text-2xl">
              {draft.id ? "à¹à¸à¹‰à¹„à¸‚à¸œà¸¹à¹‰à¸‚à¸²à¸¢" : "à¹€à¸žà¸´à¹ˆà¸¡à¸œà¸¹à¹‰à¸‚à¸²à¸¢à¹ƒà¸«à¸¡à¹ˆ"}
            </h3>
            <p className="mt-0.5 text-[10px] text-[#777] sm:mt-1 sm:text-xs">
              {isEditingSelf ? "à¸šà¸±à¸à¸Šà¸µà¸—à¸µà¹ˆà¸à¸³à¸¥à¸±à¸‡à¹ƒà¸Šà¹‰à¸‡à¸²à¸™ à¹€à¸›à¸¥à¸µà¹ˆà¸¢à¸™à¹„à¸”à¹‰à¹€à¸‰à¸žà¸²à¸° PIN" : "à¸à¸³à¸«à¸™à¸”à¸Šà¸·à¹ˆà¸­ à¸šà¸—à¸šà¸²à¸— à¹à¸¥à¸° PIN à¸ªà¸³à¸«à¸£à¸±à¸šà¹€à¸‚à¹‰à¸²à¸ªà¸¹à¹ˆà¸£à¸°à¸šà¸š"}
            </p>
          </div>
          <button
            type="button"
            onClick={closeMobileForm}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F7] sm:h-10 sm:w-10 lg:hidden"
            aria-label="à¸›à¸´à¸”à¹à¸šà¸šà¸Ÿà¸­à¸£à¹Œà¸¡"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-3 sm:space-y-4">
          <label className="block">
            <span className="text-xs font-black uppercase text-[#555]">à¸Šà¸·à¹ˆà¸­à¸œà¸¹à¹‰à¸‚à¸²à¸¢</span>
            <Input
              value={draft.name}
              onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
              disabled={isEditingSelf}
              maxLength={120}
              placeholder="à¹€à¸Šà¹ˆà¸™ Sea"
              autoComplete="off"
              className="mt-1 h-10 rounded-xl border-[#DDD] bg-white text-sm font-bold focus-visible:ring-[#96342F] disabled:bg-[#F4F4F4] sm:mt-2 sm:h-12 sm:rounded-2xl"
            />
          </label>

          <div>
            <p className="text-xs font-black uppercase text-[#555]">à¸šà¸—à¸šà¸²à¸—</p>
            <div className="mt-1 grid grid-cols-3 gap-1.5 sm:mt-2 sm:gap-2">
              {ROLE_OPTIONS.map(([role, label]) => (
                <button
                  key={role}
                  type="button"
                  disabled={isEditingSelf}
                  aria-pressed={draft.role === role}
                  onClick={() => setDraft((current) => ({ ...current, role }))}
                  className={`min-h-9 rounded-lg border px-1.5 text-[10px] font-black transition sm:min-h-11 sm:rounded-xl sm:px-2 sm:text-xs lg:rounded-2xl ${
                    draft.role === role
                      ? "border-[#96342F] bg-[#96342F] text-white"
                      : "border-[#E5E5E5] bg-white text-[#666] hover:border-[#96342F]"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[9px] text-[#888] sm:mt-2 sm:text-[11px]">
              {ROLE_OPTIONS.find(([role]) => role === draft.role)?.[2]}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <label className="block">
              <span className="text-xs font-black uppercase text-[#555]">
                {draft.id ? "PIN à¹ƒà¸«à¸¡à¹ˆ" : "PIN"}
              </span>
              <div className="relative mt-1 sm:mt-2">
                <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#999]" />
                <Input
                  value={draft.pin}
                  onChange={(event) => setDraft((current) => ({
                    ...current,
                    pin: event.target.value.replace(/\D/g, "").slice(0, 12),
                  }))}
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  placeholder={draft.id ? "à¹„à¸¡à¹ˆà¹€à¸›à¸¥à¸µà¹ˆà¸¢à¸™" : "4â€“12 à¸«à¸¥à¸±à¸"}
                  className="h-10 rounded-xl border-[#DDD] pl-9 text-sm font-black tracking-[0.15em] focus-visible:ring-[#96342F] sm:h-12 sm:rounded-2xl sm:pl-10 sm:tracking-[0.2em]"
                />
              </div>
            </label>
            <label className="block">
              <span className="text-xs font-black uppercase text-[#555]">à¸¢à¸·à¸™à¸¢à¸±à¸™ PIN</span>
              <Input
                value={draft.confirmPin}
                onChange={(event) => setDraft((current) => ({
                  ...current,
                  confirmPin: event.target.value.replace(/\D/g, "").slice(0, 12),
                }))}
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                placeholder="à¹ƒà¸ªà¹ˆà¸­à¸µà¸à¸„à¸£à¸±à¹‰à¸‡"
                className="mt-1 h-10 rounded-xl border-[#DDD] text-sm font-black tracking-[0.15em] focus-visible:ring-[#96342F] sm:mt-2 sm:h-12 sm:rounded-2xl sm:tracking-[0.2em]"
              />
            </label>
          </div>

          {status.tone === "error" && status.scope === "form" && (
            <div className="flex gap-2 rounded-xl border border-[#E7BBB7] bg-[#F8ECEB] p-2 text-xs font-bold text-[#B94A43] sm:rounded-2xl sm:p-3 sm:text-sm">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {status.message}
            </div>
          )}

          <Button
            type="button"
            onClick={saveSeller}
            disabled={saving}
            className="h-10 w-full rounded-xl bg-[#96342F] text-sm font-black hover:bg-[#742622] disabled:opacity-60 sm:h-12 sm:rounded-2xl"
          >
            {saving ? "à¸à¸³à¸¥à¸±à¸‡à¸šà¸±à¸™à¸—à¸¶à¸..." : draft.id ? "à¸šà¸±à¸™à¸—à¸¶à¸à¸à¸²à¸£à¹à¸à¹‰à¹„à¸‚" : "à¹€à¸žà¸´à¹ˆà¸¡à¸œà¸¹à¹‰à¸‚à¸²à¸¢"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <AppShell {...appShellProps}>
      <div className="mb-2 flex items-end justify-between gap-2 sm:mb-4 sm:gap-3 lg:mb-6">
        <PageTitle
          title="à¸ˆà¸±à¸”à¸à¸²à¸£à¸œà¸¹à¹‰à¸‚à¸²à¸¢"
          subtitle="à¹€à¸žà¸´à¹ˆà¸¡ à¹à¸à¹‰à¹„à¸‚à¸šà¸—à¸šà¸²à¸— à¸•à¸±à¹‰à¸‡ PIN à¹ƒà¸«à¸¡à¹ˆ à¹à¸¥à¸°à¸„à¸§à¸šà¸„à¸¸à¸¡à¸à¸²à¸£à¹€à¸‚à¹‰à¸²à¹ƒà¸Šà¹‰à¸‡à¸²à¸™"
          compact
          dense
        />
        <Button
          type="button"
          onClick={openCreateForm}
          className="hidden h-11 rounded-2xl bg-[#96342F] px-5 font-black hover:bg-[#742622] lg:flex"
        >
          <UserPlus className="mr-2 h-4 w-4" /> à¹€à¸žà¸´à¹ˆà¸¡à¸œà¸¹à¹‰à¸‚à¸²à¸¢
        </Button>
      </div>

      <div className="mb-2 grid grid-cols-3 gap-1.5 sm:mb-4 sm:gap-2 lg:gap-4">
        {[
          ["à¸œà¸¹à¹‰à¸‚à¸²à¸¢à¸—à¸±à¹‰à¸‡à¸«à¸¡à¸”", summary.total, UsersRound],
          ["à¹€à¸›à¸´à¸”à¹ƒà¸Šà¹‰à¸‡à¸²à¸™", summary.active, CheckCircle2],
          ["Admin", summary.admins, ShieldCheck],
        ].map(([label, value, Icon]) => (
          <Card key={label} className="rounded-xl border bg-white shadow-sm sm:rounded-2xl lg:rounded-3xl">
            <CardContent className="p-2 sm:p-3 lg:p-4">
              <Icon className="mb-1 h-3.5 w-3.5 text-[#96342F] sm:mb-2 sm:h-4 sm:w-4 lg:h-5 lg:w-5" />
              <p className="text-[8px] font-bold leading-tight text-[#777] sm:text-[10px] lg:text-xs">{label}</p>
              <p className="mt-px text-lg font-black text-[#742622] sm:mt-0.5 sm:text-xl lg:text-2xl">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {status.tone === "success" && (
        <div className="mb-2 flex items-center gap-1.5 rounded-xl border border-[#BBE5C8] bg-[#ECFDF5] px-2.5 py-2 text-xs font-bold text-[#168A3C] sm:mb-4 sm:gap-2 sm:rounded-2xl sm:px-4 sm:py-3 sm:text-sm">
          <CheckCircle2 className="h-4 w-4" /> {status.message}
        </div>
      )}

      <div className="grid gap-3 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_390px]">
        <Card className="rounded-xl border bg-white shadow-sm sm:rounded-2xl lg:rounded-3xl">
          <CardContent className="p-2.5 sm:p-4 lg:p-5">
            <div className="mb-2 grid gap-1.5 sm:mb-4 sm:gap-2 sm:grid-cols-[1fr_170px]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888]" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="à¸„à¹‰à¸™à¸«à¸²à¸Šà¸·à¹ˆà¸­à¸œà¸¹à¹‰à¸‚à¸²à¸¢"
                  className="h-9 rounded-xl border-[#DDD] pl-9 text-xs focus-visible:ring-[#96342F] sm:h-11 sm:rounded-2xl sm:pl-10 sm:text-sm"
                />
              </div>
              <select
                aria-label="à¸à¸£à¸­à¸‡à¸•à¸²à¸¡à¸šà¸—à¸šà¸²à¸—"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                className="h-9 rounded-xl border border-[#DDD] bg-white px-2.5 text-xs font-bold outline-none focus:ring-2 focus:ring-[#96342F] sm:h-11 sm:rounded-2xl sm:px-3 sm:text-sm"
              >
                <option value="all">à¸—à¸¸à¸à¸šà¸—à¸šà¸²à¸—</option>
                <option value="Seller">Seller</option>
                <option value="Manager">Manager</option>
                <option value="Admin">Admin</option>
              </select>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs font-bold text-[#888] sm:py-14 sm:text-sm">à¸à¸³à¸¥à¸±à¸‡à¹‚à¸«à¸¥à¸”à¸œà¸¹à¹‰à¸‚à¸²à¸¢...</div>
            ) : filteredSellers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DDD] py-8 text-center text-xs font-bold text-[#888] sm:rounded-2xl sm:py-14 sm:text-sm">
                à¹„à¸¡à¹ˆà¸žà¸šà¸œà¸¹à¹‰à¸‚à¸²à¸¢
              </div>
            ) : (
              <div className="space-y-1.5 sm:space-y-2.5">
                {filteredSellers.map((seller) => {
                  const isCurrent = seller.id === currentSellerId;
                  const active = seller.active !== false;
                  return (
                    <div
                      key={seller.id}
                      className={`flex items-center gap-2 rounded-xl border p-2 transition sm:gap-3 sm:rounded-2xl sm:p-3 lg:p-4 ${
                        draft.id === seller.id ? "border-[#96342F] bg-[#FFF9F8]" : "border-[#ECECEC] bg-white"
                      } ${active ? "" : "opacity-60"}`}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8ECEB] text-xs font-black text-[#96342F] sm:h-11 sm:w-11 sm:rounded-2xl sm:text-sm lg:h-12 lg:w-12">
                        {getInitials(seller.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                          <p className="truncate text-sm font-black sm:text-base">{seller.name}</p>
                          {isCurrent && <span className="text-[10px] font-black text-[#16A34A]">à¸šà¸±à¸à¸Šà¸µà¸›à¸±à¸ˆà¸ˆà¸¸à¸šà¸±à¸™</span>}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1 sm:mt-1 sm:gap-2">
                          <span className={`rounded-full px-1.5 py-px text-[8px] font-black sm:px-2 sm:py-0.5 sm:text-[10px] ${ROLE_BADGE[seller.role] || ROLE_BADGE.Seller}`}>
                            {seller.role || "Seller"}
                          </span>
                          <span className={`text-[8px] font-bold sm:text-[10px] ${active ? "text-[#16A34A]" : "text-[#B94A43]"}`}>
                            {active ? "à¹€à¸›à¸´à¸”à¹ƒà¸Šà¹‰à¸‡à¸²à¸™" : "à¸›à¸´à¸”à¹ƒà¸Šà¹‰à¸‡à¸²à¸™"}
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1 sm:gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditForm(seller)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F7F7F7] text-[#666] hover:text-[#96342F] sm:h-9 sm:w-9 sm:rounded-xl"
                          aria-label={`à¹à¸à¹‰à¹„à¸‚ ${seller.name}`}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSeller(seller)}
                          disabled={saving || isCurrent}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:w-9 sm:rounded-xl ${
                            active ? "bg-[#F8ECEB] text-[#B94A43]" : "bg-[#ECFDF5] text-[#16A34A]"
                          }`}
                          aria-label={active ? `à¸›à¸´à¸”à¹ƒà¸Šà¹‰à¸‡à¸²à¸™ ${seller.name}` : `à¹€à¸›à¸´à¸”à¹ƒà¸Šà¹‰à¸‡à¸²à¸™ ${seller.name}`}
                        >
                          <Power size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {status.tone === "error" && status.scope === "list" && (
              <div className="mt-2 flex items-start justify-between gap-2 rounded-xl border border-[#E7BBB7] bg-[#F8ECEB] p-2 text-xs font-bold text-[#B94A43] sm:mt-4 sm:gap-3 sm:rounded-2xl sm:p-3 sm:text-sm">
                <span>{status.message}</span>
                <button type="button" onClick={loadSellers} className="shrink-0 underline">à¸¥à¸­à¸‡à¹ƒà¸«à¸¡à¹ˆ</button>
              </div>
            )}
          </CardContent>
        </Card>

        <aside className={`${formOpen ? "fixed inset-x-0 bottom-0 z-[70] max-h-[92dvh] overflow-y-auto" : "hidden"} lg:sticky lg:top-24 lg:block lg:self-start`}>
          {sellerForm}
        </aside>
      </div>

      {formOpen && (
        <button
          type="button"
          onClick={closeMobileForm}
          className="fixed inset-0 z-[60] bg-black/45 lg:hidden"
          aria-label="à¸›à¸´à¸”à¹à¸šà¸šà¸Ÿà¸­à¸£à¹Œà¸¡"
        />
      )}

      <Button
        type="button"
        onClick={openCreateForm}
        className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-3 z-50 h-11 rounded-xl bg-[#96342F] text-sm font-black shadow-xl hover:bg-[#742622] sm:bottom-[max(1rem,env(safe-area-inset-bottom))] sm:left-4 sm:right-4 sm:h-14 sm:rounded-2xl lg:hidden"
      >
        <UserPlus className="mr-2 h-5 w-5" /> à¹€à¸žà¸´à¹ˆà¸¡à¸œà¸¹à¹‰à¸‚à¸²à¸¢
      </Button>
    </AppShell>
  );
}

