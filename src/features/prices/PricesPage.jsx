import React, { useState } from "react";
import { ArrowLeft, CalendarDays, Copy, Plus, RefreshCw, Save, Search, Trash2, X } from "lucide-react";
import { AppShell, PageTitle } from "@/components/pos/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const THAI_SHORT_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

function getIsoWeekDateRange(isoWeek) {
  const match = /^(\d{4})-W(\d{2})$/.exec(isoWeek);
  if (!match) return isoWeek;

  const year = Number(match[1]);
  const week = Number(match[2]);
  const firstThursday = new Date(Date.UTC(year, 0, 4));
  const firstWeekMonday = new Date(firstThursday);
  firstWeekMonday.setUTCDate(firstThursday.getUTCDate() - ((firstThursday.getUTCDay() + 6) % 7));

  const start = new Date(firstWeekMonday);
  start.setUTCDate(firstWeekMonday.getUTCDate() + (week - 1) * 7);

  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);

  return { start, end };
}

function formatThaiIsoWeekRange(isoWeek) {
  const range = getIsoWeekDateRange(isoWeek);
  if (typeof range === "string") return range;

  const { start, end } = range;
  const startDay = start.getUTCDate();
  const endDay = end.getUTCDate();
  const startMonth = THAI_SHORT_MONTHS[start.getUTCMonth()];
  const endMonth = THAI_SHORT_MONTHS[end.getUTCMonth()];
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();

  if (startYear === endYear && startMonth === endMonth) {
    return `${startDay}–${endDay} ${endMonth} ${endYear}`;
  }

  if (startYear === endYear) {
    return `${startDay} ${startMonth}–${endDay} ${endMonth} ${endYear}`;
  }

  return `${startDay} ${startMonth} ${startYear}–${endDay} ${endMonth} ${endYear}`;
}

export default function PricesPage({
  appShellProps,
  categories,
  products,
  selectedCategory,
  onCategoryChange,
  search,
  onSearchChange,
  draftPrices,
  onDraftPriceChange,
  onCopyPreviousPrices,
  onSaveAllPrices,
  onSaveProductPrice,
  priceSaveBusy,
  catalogLoading,
  catalogError,
  onRetryCatalog,
  onCreateOtherProduct,
  onDeleteOtherProduct,
  renderProductImage,
}) {
  const [showAddOther, setShowAddOther] = useState(false);
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [createError, setCreateError] = useState("");
  const [createBusy, setCreateBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const currentPriceWeek = "2026-W20";
  const currentPriceWeekLabel = formatThaiIsoWeekRange(currentPriceWeek);
  const activeCategory = categories.find((category) => category.id === selectedCategory);
  const normalizedSearch = search.trim().toLocaleLowerCase("th");
  const isSearching = normalizedSearch.length > 0;
  const categoryProducts = activeCategory
    ? products.filter((product) => product.category === activeCategory.id)
    : [];
  const visibleProducts = isSearching
    ? products.filter((product) => product.active !== false && product.name.toLocaleLowerCase("th").includes(normalizedSearch))
    : categoryProducts;

  const normalizeName = (value) => String(value || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("th").normalize("NFKC");
  const submitOtherProduct = async (event) => {
    event.preventDefault();
    const name = newProductName.trim();
    const price = Number(newProductPrice);
    setCreateError("");
    if (!name) return setCreateError("กรุณากรอกชื่อสินค้า");
    if (name.length > 160) return setCreateError("ชื่อสินค้าต้องไม่เกิน 160 ตัวอักษร");
    if (!Number.isFinite(price) || price <= 0) return setCreateError("ราคากลางต้องมากกว่า 0");
    const duplicate = products.find((product) => normalizeName(product.name) === normalizeName(name));
    if (duplicate) {
      return setCreateError("มีชื่อสินค้านี้อยู่แล้วใน catalog");
    }
    setCreateBusy(true);
    try {
      await onCreateOtherProduct({ name, price });
      setNewProductName("");
      setNewProductPrice("");
      setShowAddOther(false);
    } catch (error) {
      setCreateError(error?.message || "เพิ่มสินค้าไม่สำเร็จ");
    } finally {
      setCreateBusy(false);
    }
  };

  const confirmDeleteProduct = async () => {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await onDeleteOtherProduct(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(error?.message || "ลบสินค้าไม่สำเร็จ");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <AppShell {...appShellProps}>
      <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <PageTitle
          title={activeCategory ? activeCategory.label : "ตั้งราคาหมูประจำสัปดาห์"}
          subtitle={activeCategory ? "แก้ราคากลางของสินค้าในหมวดนี้" : "เลือกหมวดสินค้าเพื่อเข้าไปตั้งราคา"}
          compact
          dense
        />
        <div className="flex flex-wrap gap-2">
          {activeCategory && (
            <Button
              onClick={() => onCategoryChange(null)}
              variant="outline"
              className="h-8 rounded-lg border-[#96342F] px-3 text-xs font-black text-[#96342F] hover:bg-[#F8ECEB] lg:h-10 lg:rounded-xl lg:px-4 lg:text-sm"
            >
              <ArrowLeft size={14} className="mr-1.5 lg:mr-2 lg:h-[18px] lg:w-[18px]" />
              กลับไปเลือกหมวด
            </Button>
          )}
          <div className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#777] shadow-sm lg:rounded-xl lg:px-3 lg:py-2 lg:text-xs">
            <CalendarDays size={14} className="mr-1.5 inline lg:mr-2 lg:h-4 lg:w-4" />
            {currentPriceWeekLabel}
          </div>
        </div>
      </div>

      <Card className="rounded-xl border bg-white shadow-sm lg:rounded-3xl">
        <CardContent className="p-2 lg:p-5">
          <div className="relative mb-3">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888] lg:left-4 lg:h-5 lg:w-5"
            />
            <Input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="ค้นหาชนิดหมูจากทุกหมวด"
              aria-label="ค้นหาชนิดหมูจากทุกหมวด"
              className="h-9 rounded-xl border-[#DDD] bg-white pl-9 pr-10 text-xs font-bold focus-visible:ring-[#96342F] lg:h-11 lg:rounded-2xl lg:pl-12 lg:text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#777] transition hover:bg-[#F8ECEB] hover:text-[#96342F]"
                title="ล้างคำค้นหา"
                aria-label="ล้างคำค้นหา"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {!activeCategory && !isSearching ? (
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
              {categories.map((category) => {
                const productsInCategory = products.filter((product) => product.category === category.id && product.active !== false);
                const pricedCount = productsInCategory.filter((product) => Number(product.price || 0) > 0).length;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => onCategoryChange(category.id)}
                    className="group flex min-h-[72px] overflow-hidden rounded-xl border border-[#ECECEC] bg-white text-left shadow-sm transition hover:border-[#96342F] hover:shadow-md lg:min-h-[96px] lg:rounded-2xl"
                  >
                    <div className="w-20 shrink-0 overflow-hidden bg-[#F8ECEB] sm:w-24 lg:w-32">
                      <img src={category.image} alt={category.label} className="h-full w-full object-cover" loading="lazy" />
                    </div>
                    <div className="min-w-0 flex-1 p-2 lg:p-3">
                      <p className="text-[8px] font-black uppercase tracking-[0.1em] text-[#96342F] lg:text-[10px] lg:tracking-[0.14em]">Price Group</p>
                      <h3 className="truncate text-xs font-black lg:text-base">{category.label}</h3>
                      <p className="mt-0.5 hidden truncate text-xs font-bold text-[#777] lg:block">{category.description}</p>
                      <div className="mt-1 flex items-center gap-1 text-[9px] font-black lg:mt-2 lg:gap-2 lg:text-[11px]">
                        <span className="text-[#555]">{productsInCategory.length} รายการ</span>
                        <span className="rounded-full bg-[#F8ECEB] px-2 py-0.5 text-[#96342F]">{pricedCount} มีราคา</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              {activeCategory && !isSearching && (
                <div className="mb-3 grid gap-2 md:grid-cols-2">
                  <Button
                    onClick={onCopyPreviousPrices}
                    variant="outline"
                    className="h-8 rounded-lg border-[#96342F] text-xs font-black uppercase text-[#96342F] hover:bg-[#F8ECEB] lg:h-10 lg:rounded-xl lg:text-sm"
                  >
                    <Copy size={14} className="mr-1.5 lg:mr-2 lg:h-[18px] lg:w-[18px]" />
                    คัดลอกราคาจากสัปดาห์ที่แล้ว
                  </Button>
                  <Button
                    onClick={onSaveAllPrices}
                    disabled={priceSaveBusy}
                    className="h-8 rounded-lg bg-[#96342F] text-xs font-black uppercase hover:bg-[#742622] lg:h-10 lg:rounded-xl lg:text-sm"
                  >
                    <Save size={14} className="mr-1.5 lg:mr-2 lg:h-[18px] lg:w-[18px]" />
                    {priceSaveBusy ? "กำลังบันทึก..." : "บันทึกราคาสัปดาห์นี้"}
                  </Button>
                </div>
              )}

              {activeCategory?.id === "other" && !isSearching && (
                <div className="mb-3 flex justify-end">
                  <Button onClick={() => { setShowAddOther(true); setCreateError(""); }} className="h-9 rounded-lg bg-[#96342F] text-xs font-black hover:bg-[#742622]">
                    <Plus size={16} className="mr-1.5" /> เพิ่มอื่นๆ
                  </Button>
                </div>
              )}

              {catalogLoading && <div className="mb-3 rounded-xl bg-[#F8F8F8] p-3 text-center text-xs font-bold text-[#777]">กำลังโหลด catalog...</div>}
              {catalogError && <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-[#F8ECEB] p-3 text-xs font-bold text-[#B94A43]"><span>{catalogError}</span><button type="button" onClick={onRetryCatalog} className="inline-flex items-center gap-1 underline"><RefreshCw size={13} />ลองใหม่</button></div>}

              {isSearching && (
                <p className="mb-2 px-1 text-[10px] font-bold text-[#777] lg:text-xs">
                  พบ {visibleProducts.length} รายการจากทุกหมวด
                </p>
              )}

              {visibleProducts.length > 0 ? (
                <div className="grid gap-1.5 md:grid-cols-2 xl:grid-cols-3 lg:gap-2">
                  {visibleProducts.map((product) => (
                    <Card
                      key={product.id}
                      className="flex min-h-[66px] items-center overflow-hidden rounded-xl border border-[#ECECEC] bg-white shadow-sm transition hover:border-[#96342F] hover:shadow-md lg:min-h-[112px] lg:rounded-2xl"
                    >
                      <div className="w-20 shrink-0 self-stretch overflow-hidden bg-[#F8ECEB] sm:w-24 lg:w-28">
                        {renderProductImage(product)}
                      </div>
                      <CardContent className="min-w-0 flex-1 p-1.5 lg:p-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-[11px] font-black lg:text-base">{product.name}</h3>
                          {isSearching && (
                            <p className="truncate text-[8px] font-bold text-[#96342F] lg:text-[10px]">
                              {categories.find((category) => category.id === product.category)?.label}
                            </p>
                          )}
                          <p className="text-[8px] font-bold leading-3 text-[#777] lg:mt-0.5 lg:text-xs lg:leading-normal">
                            ปัจจุบัน <b className="text-[#96342F]">{product.price} บาท/กก.</b>
                          </p>
                        </div>
                        <label className="sr-only lg:not-sr-only lg:mt-2 lg:block lg:text-[11px] lg:font-black lg:uppercase lg:text-[#555]">ราคาใหม่/กก.</label>
                        <div className="mt-0.5 flex items-center gap-1.5 lg:mt-1 lg:gap-2">
                          <Input
                            id={`price-input-${product.id}`}
                            aria-label={`ราคาใหม่ต่อกิโล ${product.name}`}
                            defaultValue={draftPrices[product.id]}
                            onBlur={(event) => {
                              const cleanValue = event.target.value.replace(/[^0-9.]/g, "");
                              event.target.value = cleanValue;
                              onDraftPriceChange(product.id, cleanValue);
                            }}
                            placeholder="0"
                            inputMode="decimal"
                            className="h-7 min-w-0 flex-1 rounded-lg border-[#96342F] bg-white px-2 text-xs font-black focus-visible:ring-[#96342F] lg:h-9 lg:rounded-xl lg:px-3 lg:text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => onSaveProductPrice(product.id)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#96342F] text-white transition hover:bg-[#742622] lg:h-9 lg:w-9 lg:rounded-xl"
                            title={`บันทึกราคา ${product.name}`}
                            aria-label={`บันทึกราคา ${product.name}`}
                          >
                            <Save className="h-3.5 w-3.5 lg:h-4 lg:w-4" strokeWidth={2.5} />
                          </button>
                          {product.category === "other" && (
                            <button
                              type="button"
                              onClick={() => { setDeleteTarget(product); setDeleteError(""); }}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F8ECEB] text-[#B94A43] transition hover:bg-[#F1D8D6] lg:h-9 lg:w-9 lg:rounded-xl"
                              title={`ลบ ${product.name} ถาวร`}
                              aria-label={`ลบ ${product.name} ถาวร`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="flex min-h-40 flex-col items-center justify-center rounded-xl bg-[#F8F8F8] px-4 text-center">
                  <Search className="mb-2 h-6 w-6 text-[#AAA]" />
                  <p className="text-sm font-black">ไม่พบสินค้าที่ค้นหา</p>
                  <p className="mt-1 text-xs font-bold text-[#888]">ลองตรวจสอบชื่อชนิดหมูอีกครั้ง</p>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {showAddOther && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !createBusy) setShowAddOther(false); }}>
          <form onSubmit={submitOtherProduct} role="dialog" aria-modal="true" aria-labelledby="add-other-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#96342F]">Other catalog</p><h2 id="add-other-title" className="text-xl font-black">เพิ่มสินค้าอื่นๆ</h2><p className="text-xs font-bold text-[#777]">รายการนี้จะบันทึกถาวรและใช้ได้ทุกหน้า</p></div>
              <button type="button" onClick={() => setShowAddOther(false)} disabled={createBusy} className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F3F3]" aria-label="ปิด"><X size={18} /></button>
            </div>
            <label className="mt-5 block text-xs font-black">ชื่อสินค้า<Input autoFocus value={newProductName} maxLength={160} onChange={(event) => { setNewProductName(event.target.value); setCreateError(""); }} className="mt-1 h-11 rounded-xl" placeholder="เช่น อาหารทะเล" /></label>
            <label className="mt-3 block text-xs font-black">ราคากลาง/กก.<Input value={newProductPrice} onChange={(event) => { setNewProductPrice(event.target.value.replace(/[^0-9.]/g, "")); setCreateError(""); }} inputMode="decimal" className="mt-1 h-11 rounded-xl" placeholder="0" /></label>
            {createError && <div className="mt-3 rounded-xl bg-[#F8ECEB] p-3 text-xs font-bold text-[#B94A43]">{createError}</div>}
            <Button type="submit" disabled={createBusy} className="mt-5 h-11 w-full rounded-xl bg-[#96342F] font-black hover:bg-[#742622]">{createBusy ? "กำลังเพิ่ม..." : "+ เพิ่มอื่นๆ"}</Button>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleteBusy) setDeleteTarget(null); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="delete-product-title" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F8ECEB] text-[#B94A43]"><Trash2 size={20} /></div>
              <div>
                <h2 id="delete-product-title" className="text-lg font-black">ลบสินค้าออกจากชีต?</h2>
                <p className="mt-1 text-xs font-bold text-[#777]">“{deleteTarget.name}” จะถูกลบออกจาก Products ถาวร แต่ข้อมูลในบิลเก่าจะยังอยู่</p>
              </div>
            </div>
            {deleteError && <div className="mt-3 rounded-xl bg-[#F8ECEB] p-3 text-xs font-bold text-[#B94A43]">{deleteError}</div>}
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" disabled={deleteBusy} onClick={() => setDeleteTarget(null)} className="h-11 rounded-xl font-black">ยกเลิก</Button>
              <Button type="button" disabled={deleteBusy} onClick={confirmDeleteProduct} className="h-11 rounded-xl bg-[#B94A43] font-black hover:bg-[#96342F]">{deleteBusy ? "กำลังลบ..." : "ลบถาวร"}</Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
