import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { calculateOrderLine, formatInputNumber } from "@/domain/pos";
import CustomerCategoryField from "@/features/customers/components/CustomerCategoryField";

export default function SaveCustomerProfileModal({
  open,
  products,
  orderLineItems,
  defaultName,
  defaultNote,
  categorySuggestions,
  error,
  pending,
  onClose,
  onSave,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4 py-4">
      <Card aria-busy={pending} className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border bg-white shadow-2xl">
        <CardContent className="p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-2xl font-black uppercase">Save Profile</h3>
              <p className="mt-1 text-sm text-[#777]">
                ตั้งชื่อและบันทึกรายการพร้อมราคา/กก. จากบิลปัจจุบัน
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F7F7] text-[#777]"
              aria-label="ปิด"
            >
              <X size={20} />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-black uppercase" htmlFor="new-customer-name">
                ชื่อ Profile / ชื่อลูกค้า
              </label>
              <Input
                id="new-customer-name"
                defaultValue={defaultName}
                placeholder="เช่น ร้านป้าอร"
                className="mt-2 h-12 rounded-2xl border-[#DDD] focus-visible:ring-[#96342F]"
                disabled={pending}
              />
            </div>
            <CustomerCategoryField
              inputId="new-customer-category"
              suggestions={categorySuggestions}
              disabled={pending}
            />
            <div>
              <label className="text-sm font-black uppercase" htmlFor="new-customer-note">Note</label>
              <textarea
                id="new-customer-note"
                defaultValue={defaultNote}
                placeholder="เช่น ส่งช่วงเย็น / ชอบหมูบด / หมายเหตุพิเศษ"
                className="mt-2 min-h-[88px] w-full rounded-2xl border border-[#DDD] p-4 outline-none focus:ring-2 focus:ring-[#96342F]"
                disabled={pending}
              />
            </div>
            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-black uppercase">รายการที่จะบันทึก</p>
                <span className="text-xs font-bold text-[#777]">{products.length} รายการ</span>
              </div>
              <div className="mt-2 max-h-64 space-y-2 overflow-y-auto rounded-2xl bg-[#F7F7F7] p-2">
                {products.map((product) => {
                  const calculated = calculateOrderLine(orderLineItems[product.id]);
                  const profilePrice = calculated.price > 0
                    ? calculated.price
                    : Number(product.price || 0);
                  return (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5"
                    >
                      <span className="min-w-0 truncate text-sm font-black">{product.name}</span>
                      <b
                        className={`shrink-0 text-sm ${
                          profilePrice > 0 ? "text-[#96342F]" : "text-[#B94A43]"
                        }`}
                      >
                        {profilePrice > 0
                          ? `${formatInputNumber(profilePrice, 2)} บาท/กก.`
                          : "ยังไม่มีราคา"}
                      </b>
                    </div>
                  );
                })}
              </div>
            </div>
            {error && (
              <p role="alert" className="rounded-xl bg-[#F8ECEB] px-3 py-2 text-sm font-bold text-[#B94A43]">
                {error}
              </p>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={onClose} disabled={pending} className="h-12 rounded-2xl font-black">
              ยกเลิก
            </Button>
            <Button onClick={onSave} disabled={pending} className="h-12 rounded-2xl bg-[#96342F] font-black hover:bg-[#742622]">
              <Save size={17} className="mr-2" />{pending ? "กำลังบันทึก..." : "บันทึก Profile"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>,
    document.body
  );
}
