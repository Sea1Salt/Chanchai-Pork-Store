import React from "react";
import {
  ArrowRight,
  LockKeyhole,
  Pencil,
  Plus,
  Printer,
  Scale,
  Trash2,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function SellerFormModal({
  mode,
  seller,
  name,
  pin,
  onNameChange,
  onPinChange,
  onClose,
  onSubmit,
}) {
  const editing = mode === "edit";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-3 sm:px-4">
      <Card className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border bg-white shadow-2xl sm:rounded-3xl">
        <CardContent className="p-4 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3 sm:mb-5">
            <div>
              <h3 className="text-xl font-black uppercase sm:text-2xl">{editing ? "Edit Seller" : "Add Seller"}</h3>
              <p className="mt-1 text-xs text-[#777] sm:text-sm">
                {editing ? "แก้ชื่อและรหัส PIN ของผู้ขาย" : "กรอกชื่อและรหัส PIN ของผู้ขายใหม่"}
              </p>
            </div>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777] sm:h-10 sm:w-10"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </div>

          <div className="space-y-3 sm:space-y-4">
            <div>
              <label className="text-xs font-black uppercase sm:text-sm">ชื่อผู้ขาย</label>
              <Input
                id={editing ? "edit-seller-name" : undefined}
                defaultValue={editing ? seller?.name : undefined}
                value={editing ? undefined : name}
                onChange={editing ? undefined : (event) => onNameChange(event.target.value)}
                placeholder={editing ? "เช่น พี่ A" : "เช่น พี่ C"}
                className="mt-1.5 h-10 rounded-xl border-[#DDD] text-sm focus-visible:ring-[#96342F] sm:mt-2 sm:h-12 sm:rounded-2xl"
              />
            </div>
            <div>
              <label className="text-xs font-black uppercase sm:text-sm">รหัส PIN</label>
              <Input
                id={editing ? "edit-seller-pin" : undefined}
                defaultValue={editing ? seller?.pin : undefined}
                value={editing ? undefined : pin}
                onChange={editing ? undefined : (event) => onPinChange(event.target.value.replace(/[^0-9]/g, ""))}
                placeholder={editing ? "เช่น 1234" : "เช่น 2468"}
                type="password"
                className="mt-1.5 h-10 rounded-xl border-[#DDD] text-sm focus-visible:ring-[#96342F] sm:mt-2 sm:h-12 sm:rounded-2xl"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:gap-3">
            <Button variant="outline" onClick={onClose} className="h-10 rounded-xl text-sm font-black sm:h-12 sm:rounded-2xl sm:text-base">
              ยกเลิก
            </Button>
            <Button onClick={onSubmit} className="h-10 rounded-xl bg-[#96342F] text-sm font-black hover:bg-[#742622] sm:h-12 sm:rounded-2xl sm:text-base">
              {editing ? "บันทึกแก้ไข" : "เพิ่มผู้ขาย"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage({
  header,
  heroSlides,
  heroSlideIndex,
  sellers,
  selectedSeller,
  onSellerSelect,
  onAddSellerOpen,
  onEditSellerOpen,
  onDeleteSeller,
  pin,
  onPinChange,
  loginError,
  onLogin,
  loginBusy,
  activeSeller,
  canManageSellers,
  syncStatus,
  addModal,
  editModal,
}) {
  const editingSeller = sellers.find((seller) => seller.id === editModal.sellerId);
  const sheetSyncTitle = syncStatus?.loading
    ? "กำลังเชื่อมต่อ Google Sheets"
    : syncStatus?.error
      ? `เชื่อมต่อ Google Sheets ไม่สำเร็จ: ${syncStatus.error}`
      : `เชื่อมต่อ Google Sheets แล้ว${syncStatus?.lastSyncedAt ? ` · ${syncStatus.lastSyncedAt}` : ""}`;
  const sheetSyncClassName = syncStatus?.loading
    ? "border-amber-200 bg-amber-50 text-amber-600"
    : syncStatus?.error
      ? "border-red-200 bg-red-50 text-red-600"
      : "border-green-200 bg-green-50 text-green-600";
  const sheetSyncDotClassName = syncStatus?.loading
    ? "bg-amber-500"
    : syncStatus?.error
      ? "bg-red-500"
      : "bg-green-500";

  return (
    <main className="min-h-screen bg-white text-[#222]">
      {header}
      <section className="relative h-[250px] overflow-hidden rounded-b-xl sm:h-[420px] sm:rounded-b-3xl lg:h-[520px] lg:rounded-b-[2rem]">
        {heroSlides.map((slide, index) => (
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              index === heroSlideIndex ? "opacity-100" : "opacity-0"
            }`}
            style={{ objectPosition: slide.position }}
          />
        ))}
        <div className="absolute inset-0 bg-[#96342F]/70" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-black/10" />
        <div className="absolute inset-0 z-10 mx-auto flex max-w-7xl items-center px-3 sm:px-4 md:px-5 lg:px-8">
          <div className="max-w-2xl text-white">
            <img
              src="/chanchai-pork-logo.png"
              alt="โลโก้ร้านหมูชาญชัย"
              className="mb-1.5 h-12 w-12 rounded-full border-2 border-white object-cover shadow-2xl sm:mb-4 sm:h-24 sm:w-24 sm:border-4 lg:mb-5 lg:h-32 lg:w-32"
            />
            <p className="mb-1 text-[9px] font-black uppercase tracking-[0.16em] text-[#DCA8A4] sm:mb-2 sm:text-xs sm:tracking-[0.22em] lg:mb-3 lg:text-sm lg:tracking-[0.25em]">Porkky Store</p>
            <h2 className="text-2xl font-black leading-tight sm:text-4xl md:text-5xl lg:text-7xl">ร้านหมูชาญชัย</h2>
            <p className="mt-1.5 max-w-xl text-[11px] leading-4 text-white/85 sm:mt-3 sm:text-sm sm:leading-6 lg:mt-5 lg:text-lg lg:leading-8">
              ระบบขายหมูหน้าร้าน กรอกจำนวนเงินแล้วคำนวณกิโลอัตโนมัติ พร้อมติดตามบิล จ่ายเงิน และจัดส่ง
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-3 px-2.5 py-3 sm:gap-5 sm:px-4 sm:py-6 md:px-5 lg:grid-cols-[1fr_420px] lg:px-8 lg:py-10">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#96342F] sm:text-sm sm:tracking-[0.25em]">ระบบหน้าร้านหมูชาญชัย</p>
          <h1 className="mt-1.5 whitespace-nowrap text-base font-black leading-tight sm:mt-3 sm:text-xl lg:text-2xl">ขายง่าย คิดน้ำหนักไว ติดตามทุกบิล</h1>
          <div className="mt-2 grid grid-cols-3 gap-1.5 sm:mt-5 sm:gap-3 lg:mt-8 lg:gap-4">
            <div className="min-w-0 rounded-lg border bg-white p-2 sm:rounded-xl sm:p-3 lg:rounded-2xl lg:p-5">
              <Scale className="mb-1 h-3.5 w-3.5 text-[#96342F] sm:mb-1.5 sm:h-5 sm:w-5 lg:mb-3 lg:h-6 lg:w-6" />
              <b className="text-[10px] sm:text-xs lg:text-base">Auto Kg</b>
              <p className="mt-0.5 text-[8px] leading-3 text-[#666] sm:mt-1 sm:text-[10px] sm:leading-4 lg:mt-2 lg:text-sm">กรอกเงินแล้วคำนวณกิโล</p>
            </div>
            <div className="min-w-0 rounded-lg border bg-white p-2 sm:rounded-xl sm:p-3 lg:rounded-2xl lg:p-5">
              <Printer className="mb-1 h-3.5 w-3.5 text-[#96342F] sm:mb-1.5 sm:h-5 sm:w-5 lg:mb-3 lg:h-6 lg:w-6" />
              <b className="text-[10px] sm:text-xs lg:text-base">Print Bill</b>
              <p className="mt-0.5 text-[8px] leading-3 text-[#666] sm:mt-1 sm:text-[10px] sm:leading-4 lg:mt-2 lg:text-sm">ออก PDF และพิมพ์บิล</p>
            </div>
            <div className="min-w-0 rounded-lg border bg-white p-2 sm:rounded-xl sm:p-3 lg:rounded-2xl lg:p-5">
              <Truck className="mb-1 h-3.5 w-3.5 text-[#96342F] sm:mb-1.5 sm:h-5 sm:w-5 lg:mb-3 lg:h-6 lg:w-6" />
              <b className="text-[10px] sm:text-xs lg:text-base">Delivery</b>
              <p className="mt-0.5 break-words text-[8px] leading-3 text-[#666] sm:mt-1 sm:text-[10px] sm:leading-4 lg:mt-2 lg:text-sm">ติดตาม pickup/pending/delivered</p>
            </div>
          </div>
        </div>

        <Card className="rounded-xl border shadow-md sm:rounded-2xl sm:shadow-lg lg:rounded-3xl lg:shadow-xl">
          <CardContent className="p-3 sm:p-4 lg:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h3 className="text-sm font-black sm:text-lg lg:text-2xl">โปรไฟล์</h3>
                  {syncStatus?.enabled && (
                    <span
                      className={`inline-flex h-4 items-center gap-1 rounded-full border px-1.5 text-[8px] font-black leading-none shadow-sm sm:h-5 sm:text-[9px] lg:h-6 lg:px-2 lg:text-[10px] ${sheetSyncClassName}`}
                      title={sheetSyncTitle}
                      aria-label={sheetSyncTitle}
                    >
                      <span className={`h-1 w-1 rounded-full sm:h-1.5 sm:w-1.5 ${sheetSyncDotClassName}`} />
                      GS
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[10px] text-[#777] sm:text-xs lg:mt-1 lg:text-sm">เลือกผู้ขายแล้วใส่ PIN</p>
              </div>
              {canManageSellers && (
                <button
                  onClick={onAddSellerOpen}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[#ECECEC] bg-white text-[#96342F] shadow-sm transition hover:border-[#96342F] hover:bg-[#F8ECEB] sm:h-8 sm:w-8 lg:h-11 lg:w-11"
                  aria-label="Add seller"
                >
                  <Plus className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                </button>
              )}
            </div>

            <div className="mt-2.5 space-y-1.5 sm:mt-3 sm:space-y-2 lg:mt-6 lg:space-y-3">
              {sellers.map((seller) => {
                const active = selectedSeller === seller.id;
                return (
                  <div
                    key={seller.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSellerSelect(seller.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onSellerSelect(seller.id);
                      }
                    }}
                    className={`flex w-full items-center justify-between rounded-lg border p-2 text-left sm:rounded-xl sm:p-2.5 lg:rounded-2xl lg:p-4 ${
                      active ? "border-[#96342F] bg-[#F8ECEB]" : "border-[#ECECEC] bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className={`flex h-7 w-7 items-center justify-center rounded-full sm:h-8 sm:w-8 lg:h-11 lg:w-11 ${
                        active ? "bg-[#96342F] text-white" : "bg-[#F3F3F3] text-[#777]"
                      }`}>
                        <UserRound className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                      </div>
                      <div>
                        <p className="text-sm font-black sm:text-base">{seller.name}</p>
                        <p className="text-[10px] text-[#777] sm:text-xs">{seller.role} · {seller.todayOrders} บิลวันนี้</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-3">
                      {canManageSellers && (
                        <>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              onEditSellerOpen(seller);
                            }}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F7F7F7] text-[#666] transition hover:bg-[#EFEFEF] sm:h-7 sm:w-7"
                            aria-label={`Edit ${seller.name}`}
                          >
                            <Pencil className="h-3 w-3 sm:h-[13px] sm:w-[13px]" />
                          </button>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              onDeleteSeller(seller.id);
                            }}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F8ECEB] text-[#B94A43] transition hover:bg-[#EFD4D1] sm:h-7 sm:w-7"
                            aria-label={`Delete ${seller.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5" />
                          </button>
                        </>
                      )}
                      <div className={`h-3.5 w-3.5 rounded-full border-2 sm:h-4 sm:w-4 ${active ? "border-[#96342F] bg-[#96342F]" : "border-gray-300"}`} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 space-y-1.5 lg:mt-5 lg:space-y-2">
              <label className="text-[11px] font-black uppercase sm:text-sm">PIN</label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777] sm:left-4 sm:h-[18px] sm:w-[18px]" />
                <Input
                  value={pin}
                  onChange={(event) => onPinChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") onLogin();
                  }}
                  type="password"
                  placeholder="ใส่รหัสผู้ขาย"
                  className="h-8 rounded-lg border-[#DDD] pl-9 text-xs focus-visible:ring-[#96342F] sm:h-9 sm:rounded-xl sm:pl-11 lg:h-12 lg:rounded-2xl lg:text-base"
                />
              </div>
            </div>

            {loginError && (
              <div className="mt-3 rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-xs font-bold text-[#B94A43] sm:mt-4 sm:rounded-2xl sm:px-4 sm:py-3 sm:text-sm">
                {loginError}
              </div>
            )}

            <Button disabled={loginBusy} onClick={onLogin} className="mt-3 h-8 w-full rounded-lg bg-[#96342F] text-xs font-black uppercase hover:bg-[#742622] disabled:cursor-wait disabled:opacity-70 sm:h-9 sm:rounded-xl lg:mt-6 lg:h-12 lg:rounded-2xl lg:text-base">
              {loginBusy ? "กำลังเข้าสู่ระบบ..." : `Enter as ${activeSeller.name}`} {!loginBusy && <ArrowRight className="ml-1.5 h-4 w-4 sm:ml-2 sm:h-[18px] sm:w-[18px]" />}
            </Button>
          </CardContent>
        </Card>
      </section>

      {canManageSellers && addModal.open && (
        <SellerFormModal
          mode="add"
          name={addModal.name}
          pin={addModal.pin}
          onNameChange={addModal.onNameChange}
          onPinChange={addModal.onPinChange}
          onClose={addModal.onClose}
          onSubmit={addModal.onSubmit}
        />
      )}
      {canManageSellers && editModal.open && editingSeller && (
        <SellerFormModal
          mode="edit"
          seller={editingSeller}
          onClose={editModal.onClose}
          onSubmit={editModal.onSubmit}
        />
      )}
    </main>
  );
}
