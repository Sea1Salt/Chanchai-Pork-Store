import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { buildDefaultCustomPrices } from "@/domain/pos";
import CustomerCategoryField from "@/features/customers/components/CustomerCategoryField";

export default function EditCustomerProfileModal({
  open,
  customer,
  products,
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

  if (!open || !customer || typeof document === "undefined") return null;

  const editingPrices = {
    ...buildDefaultCustomPrices(products),
    ...(customer.customPrices || {}),
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4 py-4">
      <Card aria-busy={pending} className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border bg-white shadow-2xl">
        <CardContent className="p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-2xl font-black">แก้ไขโปรไฟล์ลูกค้า</h3>
              <p className="mt-1 text-sm text-[#777]">แก้ข้อมูลลูกค้าและราคาหมูเฉพาะโปรไฟล์นี้</p>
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
              <label className="text-sm font-black uppercase" htmlFor="edit-customer-name">ชื่อลูกค้า</label>
              <Input
                id="edit-customer-name"
                defaultValue={customer.name}
                placeholder="เช่น คุณแดง"
                className="mt-2 h-12 rounded-2xl border-[#DDD] focus-visible:ring-[#96342F]"
                disabled={pending}
              />
            </div>
            <CustomerCategoryField
              inputId="edit-customer-category"
              defaultValue={customer.category || ""}
              suggestions={categorySuggestions}
              disabled={pending}
            />
            <div>
              <label className="text-sm font-black uppercase" htmlFor="edit-customer-note">Note</label>
              <textarea
                id="edit-customer-note"
                defaultValue={customer.note || ""}
                placeholder="เช่น ส่งช่วงเย็น / ชอบหมูบด / หมายเหตุพิเศษ"
                className="mt-2 min-h-[88px] w-full rounded-2xl border border-[#DDD] p-4 outline-none focus:ring-2 focus:ring-[#96342F]"
                disabled={pending}
              />
            </div>
            <div>
              <p className="text-sm font-black uppercase">ราคาหมูเฉพาะลูกค้า</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {products.map((product) => (
                  <div key={product.id} className="rounded-2xl border border-[#ECECEC] bg-[#F7F7F7] p-3">
                    <label className="text-xs font-black text-[#555]" htmlFor={`edit-customer-price-${product.id}`}>
                      {product.name}
                    </label>
                    <Input
                      id={`edit-customer-price-${product.id}`}
                      defaultValue={editingPrices[product.id] || product.price}
                      inputMode="decimal"
                      className="mt-2 h-11 rounded-2xl border-[#DDD] bg-white font-black focus-visible:ring-[#96342F]"
                      disabled={pending}
                    />
                    <p className="mt-1 text-[11px] font-bold text-[#999]">
                      ราคากลาง {product.price} บาท/กก.
                    </p>
                  </div>
                ))}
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
              <Save size={17} className="mr-2" />{pending ? "กำลังบันทึก..." : "บันทึกแก้ไข"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>,
    document.body
  );
}
