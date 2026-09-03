import React from "react";
import { Trash2 } from "lucide-react";
import {
  calculateOrderLine,
  calculateSalesOrderLine,
  formatInputNumber,
  getOrderLineDrivers,
  hasArithmeticOperator,
} from "@/domain/pos";
import NumericExpressionInput from "./NumericExpressionInput";

export default function OrderLineEditor({
  product,
  line,
  renderProductImage,
  onUpdate,
  onRemove,
  onClear,
}) {
  if (!line) return null;

  const calculated = calculateSalesOrderLine(line);
  const amountBeforeRounding = calculateOrderLine(line).amount;
  const drivers = getOrderLineDrivers(line);
  const amountDerived = drivers.length === 2 && !drivers.includes("amount");
  const weightDerived = drivers.length === 2 && !drivers.includes("weight");
  const priceDerived = drivers.length === 2 && !drivers.includes("price");
  const amountIsExpression = drivers.includes("amount") && hasArithmeticOperator(line.amount);
  const priceIsExpression = drivers.includes("price") && hasArithmeticOperator(line.price);
  const weightIsExpression = drivers.includes("weight") && hasArithmeticOperator(line.weight);
  const showAmountBeforeRounding = amountBeforeRounding > 0 && (
    amountDerived
    || amountIsExpression
    || Math.abs(amountBeforeRounding - calculated.amount) > Number.EPSILON
  );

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
          <NumericExpressionInput
            label="ราคารวม"
            value={amountDerived && calculated.amount > 0 ? formatInputNumber(calculated.amount, 0) : amountDerived ? "" : line.amount}
            derived={amountDerived}
            placeholder="0"
            maximumFractionDigits={0}
            labelClassName="text-[10px] font-bold text-[#666] lg:text-xs"
            inputClassName="mt-1 h-8 rounded-lg px-2 text-xs font-black focus-visible:ring-[#96342F] lg:h-10 lg:rounded-xl lg:px-3 lg:text-base"
            footerClassName="mt-1 block truncate text-[8px] font-bold lg:text-[10px]"
            footer={
              showAmountBeforeRounding
                ? `ก่อนปัด ฿${formatInputNumber(amountBeforeRounding, 6)}`
                : amountDerived
                ? "คำนวณอัตโนมัติ"
                : amountIsExpression
                  ? `รวม ${formatInputNumber(calculated.amount, 0)} บาท`
                  : ""
            }
            onChange={(value) => onUpdate("amount", value)}
          />
          <NumericExpressionInput
            label="ราคา/กก."
            value={priceDerived && calculated.price > 0 ? formatInputNumber(calculated.price, 2) : priceDerived ? "" : line.price}
            derived={priceDerived}
            placeholder="0"
            labelClassName="text-[10px] font-bold text-[#666] lg:text-xs"
            inputClassName="mt-1 h-8 rounded-lg px-2 text-xs font-black focus-visible:ring-[#96342F] lg:h-10 lg:rounded-xl lg:px-3 lg:text-base"
            footerClassName="mt-1 block truncate text-[8px] font-bold lg:text-[10px]"
            footer={priceDerived ? "คำนวณอัตโนมัติ" : priceIsExpression ? `รวม ${formatInputNumber(calculated.price, 2)} บาท` : ""}
            onChange={(value) => onUpdate("price", value)}
          />
          <NumericExpressionInput
            label="น้ำหนัก (กก.)"
            value={weightDerived && calculated.weight > 0 ? calculated.weight.toFixed(3) : weightDerived ? "" : line.weight}
            derived={weightDerived}
            placeholder="0.000"
            maximumFractionDigits={3}
            limitFractionDigitsWhileTyping
            labelClassName="text-[10px] font-bold text-[#666] lg:text-xs"
            inputClassName="mt-1 h-8 rounded-lg px-2 text-xs font-black focus-visible:ring-[#96342F] lg:h-10 lg:rounded-xl lg:px-3 lg:text-base"
            footerClassName="mt-1 block truncate text-[8px] font-bold lg:text-[10px]"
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
            <b className="text-base text-[#96342F] lg:text-lg">฿{formatInputNumber(calculated.amount, 0)}</b>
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
