import React from "react";
import { Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  calculateOrderLine,
  formatInputNumber,
  getOrderLineDrivers,
} from "@/domain/pos";

function OrderLineInput({
  label,
  value,
  derived,
  inputMode,
  placeholder,
  footer,
  onChange,
}) {
  return (
    <label className="min-w-0 text-[10px] font-bold text-[#666] lg:text-xs">
      {label}
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={(event) => {
          if (derived) event.currentTarget.select();
        }}
        inputMode={inputMode}
        placeholder={placeholder}
        className={`mt-1 h-8 rounded-lg px-2 text-xs font-black focus-visible:ring-[#96342F] lg:h-10 lg:rounded-xl lg:px-3 lg:text-base ${
          derived ? "bg-[#F3F3F3] text-[#555]" : "bg-white"
        }`}
      />
      <span
        className={`mt-1 block truncate text-[8px] font-bold lg:text-[10px] ${
          derived ? "text-[#96342F]" : "text-[#888]"
        }`}
      >
        {footer || "\u00A0"}
      </span>
    </label>
  );
}

export default function OrderLineEditor({
  product,
  line,
  renderProductImage,
  onUpdate,
  onRemove,
  onClear,
}) {
  if (!line) return null;

  const calculated = calculateOrderLine(line);
  const drivers = getOrderLineDrivers(line);
  const amountDerived = drivers.length === 2 && !drivers.includes("amount");
  const weightDerived = drivers.length === 2 && !drivers.includes("weight");
  const priceDerived = drivers.length === 2 && !drivers.includes("price");
  const amountIsExpression = drivers.includes("amount") && String(line.amount || "").includes("+");
  const weightIsExpression = drivers.includes("weight") && String(line.weight || "").includes("+");

  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E5E5] bg-white shadow-sm lg:rounded-2xl">
      <div className="flex items-center gap-2 border-b border-[#EEEEEE] p-2.5 lg:gap-3 lg:p-4">
        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[#F8ECEB] lg:h-20 lg:w-24 lg:rounded-xl">
          {renderProductImage(product)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <p className="truncate text-sm font-black lg:text-lg">{product.name}</p>
            {product.isCustomItem && (
              <span className="shrink-0 rounded-full bg-[#F8ECEB] px-2 py-0.5 text-[9px] font-black text-[#96342F] lg:text-[10px]">
                อื่นๆ
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[10px] font-bold text-[#777] lg:mt-1 lg:text-xs">
            {product.isCustomItem ? (
              "รายการชั่วคราวเฉพาะบิล"
            ) : (
              <>
                ราคาเริ่มต้น {Number(product.price || 0).toLocaleString()} บาท/กก.
                {product.hasCustomPrice ? " · ราคาลูกค้า" : ""}
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F8ECEB] text-[#96342F] lg:h-9 lg:w-9"
          aria-label={`ลบ ${product.name}`}
        >
          <Trash2 size={15} className="lg:h-[17px] lg:w-[17px]" />
        </button>
      </div>

      <div className="p-2.5 lg:p-4">
        <div className="grid grid-cols-3 gap-1.5 lg:gap-2">
          <OrderLineInput
            label="ราคารวม"
            value={amountDerived && calculated.amount > 0 ? formatInputNumber(calculated.amount, 2) : amountDerived ? "" : line.amount}
            derived={amountDerived}
            inputMode="text"
            placeholder="0"
            footer={
              amountDerived
                ? "คำนวณอัตโนมัติ"
                : amountIsExpression
                  ? `รวม ${formatInputNumber(calculated.amount, 2)} บาท`
                  : ""
            }
            onChange={(value) => onUpdate("amount", value)}
          />
          <OrderLineInput
            label="ราคา/กก."
            value={priceDerived && calculated.price > 0 ? formatInputNumber(calculated.price, 2) : priceDerived ? "" : line.price}
            derived={priceDerived}
            inputMode="decimal"
            placeholder="0"
            footer={priceDerived ? "คำนวณอัตโนมัติ" : ""}
            onChange={(value) => onUpdate("price", value)}
          />
          <OrderLineInput
            label="น้ำหนัก (กก.)"
            value={weightDerived && calculated.weight > 0 ? calculated.weight.toFixed(3) : weightDerived ? "" : line.weight}
            derived={weightDerived}
            inputMode="text"
            placeholder="0.000"
            footer={
              weightDerived
                ? "คำนวณอัตโนมัติ"
                : weightIsExpression
                  ? `รวม ${calculated.weight.toFixed(3)} กก.`
                  : ""
            }
            onChange={(value) => onUpdate("weight", value)}
          />
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-[#F8ECEB] px-2.5 py-1.5 lg:mt-3 lg:rounded-xl lg:px-3 lg:py-2">
          <span className="text-[10px] font-bold text-[#777] lg:text-xs">ยอดรายการ</span>
          <div className="text-right">
            <b className="text-base text-[#96342F] lg:text-lg">฿{formatInputNumber(calculated.amount, 2)}</b>
            <span className="ml-1.5 text-[10px] font-bold text-[#777] lg:ml-2 lg:text-xs">
              {calculated.weight.toFixed(3)} กก.
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="mt-1.5 text-[10px] font-bold text-[#777] underline underline-offset-2 lg:mt-2 lg:text-xs"
        >
          ล้างค่ารายการนี้
        </button>
      </div>
    </div>
  );
}
