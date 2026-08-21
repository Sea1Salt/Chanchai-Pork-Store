import React from "react";
import { Pencil, Save, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function CustomerProfilePanel({
  customers,
  selectedCustomerId,
  search,
  categoryFilter,
  categoryOptions,
  unassignedCount,
  canSaveSelectedProfile,
  autoUpdateEnabled,
  syncMessage,
  syncTone,
  saveableProductCount,
  canDeleteCustomers,
  onSearchChange,
  onCategoryFilterChange,
  onSelectCustomer,
  onEditCustomer,
  onDeleteCustomer,
  onAutoUpdateChange,
  onOpenSaveProfile,
}) {
  const hasRegularCustomers = customers.some((customer) => !customer.systemProfile);

  return (
    <Card className="sell-customer-card mb-4 rounded-3xl border bg-white shadow-sm sm:mb-6">
      <CardContent className="p-5">
        <div className="flex h-full flex-col">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-black tracking-[0.08em] text-[#777]">โปรไฟล์ลูกค้า</p>
              {canSaveSelectedProfile && (
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-black text-[#742622]">
                    <input
                      type="checkbox"
                      checked={autoUpdateEnabled}
                      onChange={(event) => onAutoUpdateChange(event.target.checked)}
                      className="h-3.5 w-3.5 accent-[#96342F]"
                    />
                    จดจำรายการสินค้า
                  </label>
                  <span className={`text-[11px] font-black ${syncTone}`}>{syncMessage}</span>
                </div>
              )}
            </div>
            <Button
              onClick={onOpenSaveProfile}
              disabled={saveableProductCount === 0}
              className="h-10 rounded-xl bg-[#96342F] px-3 text-xs font-black hover:bg-[#742622] disabled:opacity-40 sm:px-4 sm:text-sm"
              title={
                saveableProductCount === 0
                  ? "เพิ่มสินค้าจากรายการหลักก่อนบันทึก Profile"
                  : "บันทึกรายการและราคาเป็น Profile"
              }
            >
              <Save size={16} className="mr-2" />Save Profile
            </Button>
          </div>

          <div className="sell-customer-panel flex min-h-0 flex-1 flex-col justify-start rounded-2xl bg-[#F7F7F7] p-3 sm:p-4">
            <div className="relative mb-2 sm:mb-3">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777]" size={18} />
              <Input
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="ค้นหาลูกค้าขาประจำ"
                className="h-9 rounded-lg border-[#DDD] bg-white pl-10 text-xs focus-visible:ring-[#96342F] lg:h-12 lg:rounded-2xl lg:pl-11 lg:text-base"
              />
            </div>

            <div
              className="mb-2 flex max-w-full gap-2 overflow-x-auto pb-1 sm:mb-3"
              role="group"
              aria-label="กรองตามหมวดหมู่ลูกค้า"
            >
              <button
                type="button"
                onClick={() => onCategoryFilterChange("all")}
                aria-pressed={categoryFilter === "all"}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-black transition ${
                  categoryFilter === "all"
                    ? "bg-[#96342F] text-white"
                    : "border border-[#DDD] bg-white text-[#666] hover:border-[#C99995]"
                }`}
              >
                ทั้งหมด
              </button>
              {categoryOptions.map((category) => {
                const value = `category:${category.key}`;
                return (
                  <button
                    key={category.key}
                    type="button"
                    onClick={() => onCategoryFilterChange(value)}
                    aria-pressed={categoryFilter === value}
                    title={category.label}
                    className={`max-w-[220px] shrink-0 truncate rounded-full px-3 py-1.5 text-xs font-black transition ${
                      categoryFilter === value
                        ? "bg-[#96342F] text-white"
                        : "border border-[#DDD] bg-white text-[#666] hover:border-[#C99995]"
                    }`}
                  >
                    {category.label} · {category.count}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onCategoryFilterChange("unassigned")}
                aria-pressed={categoryFilter === "unassigned"}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-black transition ${
                  categoryFilter === "unassigned"
                    ? "bg-[#96342F] text-white"
                    : "border border-[#DDD] bg-white text-[#666] hover:border-[#C99995]"
                }`}
              >
                ยังไม่จัดหมวดหมู่ · {unassignedCount}
              </button>
            </div>

            <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto overflow-y-hidden pb-2 pr-1 overscroll-x-contain">
              {customers.map((customer) => {
                const active = selectedCustomerId === customer.id;
                return (
                  <div
                    key={customer.id}
                    className={`flex w-[220px] shrink-0 snap-start items-start rounded-2xl border bg-white text-left sm:w-[240px] ${
                      active
                        ? "border-[#96342F] text-[#742622]"
                        : "border-transparent text-[#555]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectCustomer(customer)}
                      aria-pressed={active}
                      className="min-w-0 flex-1 rounded-l-2xl p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#96342F]"
                    >
                      <div className="min-w-0">
                        <p className="font-black">{customer.name}</p>
                        {customer.systemProfile ? (
                          <p className="mt-1 text-xs font-bold text-[#777]">ราคากลาง · ไม่มีรายการค้าง</p>
                        ) : (
                          customer.savedProductIds?.length > 0 && (
                            <p className="mt-1 text-xs font-bold text-[#96342F]">
                              {customer.savedProductIds.length} รายการประจำ
                            </p>
                          )
                        )}
                        {!customer.systemProfile && (
                          <span
                            className="mt-1.5 inline-block max-w-full truncate rounded-full bg-[#F8ECEB] px-2 py-1 text-[11px] font-black text-[#96342F]"
                            title={customer.category || "ยังไม่จัดหมวดหมู่"}
                          >
                            {customer.category || "ยังไม่จัดหมวดหมู่"}
                          </span>
                        )}
                        {customer.address && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#777]">{customer.address}</p>
                        )}
                        {customer.note && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#999]">{customer.note}</p>
                        )}
                      </div>
                    </button>
                    {!customer.systemProfile && (
                      <div className="flex shrink-0 flex-col gap-1 p-2 pl-0">
                        <button
                          type="button"
                          onClick={() => onEditCustomer(customer.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777] transition hover:bg-[#EAEAEA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F]"
                          aria-label={`แก้ไข ${customer.name}`}
                        >
                          <Pencil size={14} />
                        </button>
                        {canDeleteCustomers && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomer(customer.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F8ECEB] text-[#B94A43] transition hover:bg-[#EFD4D1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F]"
                            aria-label={`ลบ ${customer.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {!hasRegularCustomers && (
                <div className="flex w-[240px] shrink-0 items-center justify-center rounded-2xl border border-dashed border-[#D8D8D8] bg-white p-4 text-center text-xs font-bold text-[#777]">
                  ไม่พบลูกค้าที่ตรงกับการค้นหาและหมวดหมู่
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
