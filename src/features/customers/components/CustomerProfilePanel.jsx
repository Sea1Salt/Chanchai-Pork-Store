import React from "react";
import { Save, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function CustomerProfilePanel({
  customers,
  selectedCustomerId,
  search,
  canSaveSelectedProfile,
  autoUpdateEnabled,
  syncMessage,
  syncTone,
  saveableProductCount,
  canDeleteCustomers,
  onSearchChange,
  onSelectCustomer,
  onDeleteCustomer,
  onAutoUpdateChange,
  onOpenSaveProfile,
}) {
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

            <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto overflow-y-hidden pb-2 pr-1 overscroll-x-contain">
              {customers.map((customer) => {
                const active = selectedCustomerId === customer.id;
                return (
                  <div
                    key={customer.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectCustomer(customer)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onSelectCustomer(customer);
                      }
                    }}
                    className={`w-[220px] shrink-0 snap-start rounded-2xl border p-3 text-left sm:w-[240px] ${
                      active
                        ? "border-[#96342F] bg-white text-[#742622]"
                        : "border-transparent bg-white text-[#555]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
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
                        {customer.address && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#777]">{customer.address}</p>
                        )}
                        {customer.note && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#999]">{customer.note}</p>
                        )}
                      </div>
                      {!customer.systemProfile && canDeleteCustomers && (
                        <span className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onKeyDown={(event) => event.stopPropagation()}
                            onClick={(event) => {
                              event.stopPropagation();
                              onDeleteCustomer(customer.id);
                            }}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F8ECEB] text-[#B94A43] transition hover:bg-[#EFD4D1]"
                            aria-label={`Delete ${customer.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
