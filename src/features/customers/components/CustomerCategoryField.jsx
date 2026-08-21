import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  CUSTOMER_CATEGORY_MAX_LENGTH,
  dedupeCustomerCategories,
  normalizeCustomerCategory,
  sortCustomerCategories,
} from "@/domain/pos";

export default function CustomerCategoryField({
  inputId,
  defaultValue = "",
  suggestions = [],
  disabled = false,
}) {
  const [value, setValue] = useState(defaultValue);
  const categorySuggestions = sortCustomerCategories(dedupeCustomerCategories(suggestions));
  const normalizedLength = normalizeCustomerCategory(value).length;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label className="text-sm font-black uppercase" htmlFor={inputId}>หมวดหมู่ลูกค้า</label>
        <span className="text-xs font-bold text-[#999]">
          {normalizedLength}/{CUSTOMER_CATEGORY_MAX_LENGTH}
        </span>
      </div>
      <Input
        id={inputId}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={CUSTOMER_CATEGORY_MAX_LENGTH}
        disabled={disabled}
        placeholder="เช่น ร้านกะเพรา หรือ ร้านหมูกระทะ"
        className="mt-2 h-12 rounded-2xl border-[#DDD] focus-visible:ring-[#96342F]"
      />
      <p className="mt-1 text-xs font-bold text-[#999]">เว้นว่างได้ หากยังไม่ต้องการจัดหมวดหมู่</p>
      {categorySuggestions.length > 0 && (
        <div className="mt-2 flex max-w-full gap-2 overflow-x-auto pb-1" aria-label="หมวดหมู่ที่มีอยู่">
          {categorySuggestions.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setValue(category)}
              disabled={disabled}
              className="shrink-0 rounded-full border border-[#E6C7C4] bg-[#F8ECEB] px-3 py-1.5 text-xs font-black text-[#96342F] transition hover:bg-[#EFD4D1] disabled:opacity-50"
            >
              {category}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
