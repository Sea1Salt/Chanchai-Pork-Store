import React from "react";
import { ArrowLeft, CalendarDays, FileText, Printer } from "lucide-react";
import { AppShell, CardBlock, InfoBox, PageTitle, StatusButton } from "@/components/pos/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatReceiptDate } from "@/domain/pos";

export default function CheckoutPage({
  appShellProps,
  checkoutDate,
  onCheckoutDateChange,
  onBackToProducts,
  checkoutDateTime,
  orderId,
  seller,
  customer,
  products,
  renderProductImage,
  paymentStatus,
  cashReceived,
  onCashReceivedChange,
  paymentSummary,
  deliveryStatus,
  onDeliveryStatusChange,
  deliveryAddress,
  onDeliveryAddressChange,
  orderNote,
  onOrderNoteChange,
  receiptSurface,
  netTotal,
  renderStatusBadge,
  onSaveOrder,
  orderSaving,
  onExportPdf,
  onPrint,
  receiptBusy,
  receiptError,
}) {
  return (
    <AppShell {...appShellProps}>
      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between lg:mb-4">
        <PageTitle title="สรุปบิล / Checkout" subtitle="ตรวจรายการ เลือกสถานะ แล้วบันทึกบิล" compact dense />
        <div className="flex min-w-0 flex-wrap items-center gap-2 md:justify-end">
          <div className="flex min-w-0 items-center gap-2">
            <Button type="button" variant="outline" onClick={onBackToProducts} disabled={orderSaving} className="h-10 shrink-0 rounded-xl bg-white px-2 text-xs font-black text-[#96342F] shadow-sm sm:px-3" aria-label="กลับไปเลือกสินค้า">
              <ArrowLeft size={16} className="mr-1.5" />กลับ
            </Button>
            <label className="flex h-10 min-w-0 items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#777] shadow-sm">
              <CalendarDays size={15} className="shrink-0 text-[#96342F]" />
              <span className="shrink-0">วันที่บิล</span>
              <input
                type="date"
                value={checkoutDate}
                onChange={(event) => onCheckoutDateChange(event.target.value)}
                className="min-w-0 bg-transparent text-xs font-black text-[#222] outline-none"
              />
            </label>
          </div>
          <div className="rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#777] shadow-sm">
            เลขที่บิล: <span className="text-[#222]">{orderId}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_360px] lg:gap-4">
        <section className="space-y-3 lg:space-y-4">
          <CardBlock title="ข้อมูลบิล" compact>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              <InfoBox label="ผู้ขาย" value={seller.name} compact />
              <InfoBox label="ลูกค้า" value={customer.name} compact />
              <InfoBox label="ที่อยู่" value={customer.address || "-"} compact />
              <InfoBox label="วันที่บิล" value={formatReceiptDate(checkoutDateTime)} compact />
            </div>
          </CardBlock>

          <CardBlock title="รายการสินค้า" compact>
            <div className="space-y-2">
              {products.map((product, index) => (
                <div key={product.id} className="grid grid-cols-[52px_1fr] gap-2 rounded-lg border border-[#ECECEC] p-2 md:grid-cols-[60px_1fr_auto] md:items-center lg:grid-cols-[72px_1fr_auto] lg:gap-3 lg:rounded-xl lg:p-3">
                  <div className="relative h-12 overflow-hidden rounded-lg bg-[#F7F7F7] lg:h-16 lg:rounded-xl">
                    {renderProductImage(product)}
                    <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#96342F] text-[10px] font-black text-white shadow">{index + 1}</span>
                  </div>
                  <div>
                    <b className="text-sm">{product.name}</b>
                    <p className="text-xs text-[#777]">{product.weight.toFixed(3)} กก. x {product.price} บาท/กก.</p>
                  </div>
                  <b className="col-span-2 text-right text-sm md:col-span-1 lg:text-base">฿{product.amount.toLocaleString()}</b>
                </div>
              ))}
            </div>
          </CardBlock>

          <CardBlock title="สถานะบิล" compact>
            <div className="space-y-3 lg:space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-black uppercase lg:mb-2 lg:text-sm">สถานะชำระเงิน</p>
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <label className="block">
                    <span className="sr-only">รับเงิน</span>
                    <input
                      value={cashReceived}
                      onChange={(event) => onCashReceivedChange(event.target.value.replace(/\D/g, ""))}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="รับเงิน 0 บาท"
                      aria-describedby="checkout-payment-preview"
                      className="h-10 w-full rounded-xl border border-[#DDD] px-3 text-base font-black outline-none focus:ring-2 focus:ring-[#96342F]"
                    />
                  </label>
                  <Button type="button" variant="outline" onClick={() => onCashReceivedChange(String(netTotal))} className="h-10 rounded-xl px-4 text-xs font-black">
                    รับพอดี ฿{netTotal.toLocaleString()}
                  </Button>
                </div>
                <div id="checkout-payment-preview" aria-live="polite" className={`mt-2 flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${paymentSummary.outstandingAmount > 0 ? "bg-[#FFF3D8] text-[#A86500]" : "bg-[#ECFDF5] text-[#15803D]"}`}>
                  <span>{paymentSummary.outstandingAmount > 0 ? "ยอดค้าง" : "เงินทอน"}</span>
                  <b className="text-base">฿{(paymentSummary.outstandingAmount > 0 ? paymentSummary.outstandingAmount : paymentSummary.changeAmount).toLocaleString()}</b>
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-black uppercase lg:mb-2 lg:text-sm">สถานะจัดส่ง</p>
                <div className="grid grid-cols-3 gap-2">
                  <StatusButton active={deliveryStatus === "pickup"} color="blue" onClick={() => onDeliveryStatusChange("pickup")} compact>รับเอง</StatusButton>
                  <StatusButton active={deliveryStatus === "pending"} color="orange" onClick={() => onDeliveryStatusChange("pending")} compact>รอจัดส่ง</StatusButton>
                  <StatusButton active={deliveryStatus === "delivered"} color="green" onClick={() => onDeliveryStatusChange("delivered")} compact>ส่งแล้ว</StatusButton>
                </div>
              </div>
              {(deliveryStatus === "pending" || deliveryStatus === "delivered") && (
                <textarea
                  id="checkout-delivery-address"
                  defaultValue={deliveryAddress}
                  onBlur={(event) => onDeliveryAddressChange(event.target.value)}
                  placeholder="ที่อยู่จัดส่ง / หมายเหตุการส่ง"
                  className="min-h-[54px] w-full rounded-lg border border-[#DDD] p-2 text-xs outline-none focus:ring-2 focus:ring-[#96342F] lg:min-h-[68px] lg:rounded-xl lg:p-3 lg:text-sm"
                />
              )}
              <textarea
                id="checkout-order-note"
                defaultValue={orderNote}
                onBlur={(event) => onOrderNoteChange(event.target.value)}
                placeholder="หมายเหตุในบิล เช่น หั่นบาง / ฝากส่งเย็นนี้"
                className="min-h-[54px] w-full rounded-lg border border-[#DDD] p-2 text-xs outline-none focus:ring-2 focus:ring-[#96342F] lg:min-h-[68px] lg:rounded-xl lg:p-3 lg:text-sm"
              />
            </div>
          </CardBlock>
        </section>

        {receiptSurface}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="overflow-hidden rounded-2xl border bg-white shadow-lg">
            <div className="bg-[#96342F] p-3 text-white lg:p-4">
              <p className="text-xs text-white/75">ยอดรวมสุทธิ</p>
              <p className="mt-1 text-3xl font-black lg:text-4xl">฿{netTotal.toLocaleString()}</p>
              <p className="mt-2 text-xs text-white/80">{orderId}</p>
            </div>
            <CardContent className="p-3 lg:p-4">
              <div className="rounded-xl bg-[#F7F7F7] p-2.5 lg:p-3">
                <div className="flex justify-between text-xs">
                  <span className="text-[#777]">รวมราคารายการที่ปัดแล้ว</span>
                  <b className="text-[#96342F]">฿{netTotal.toLocaleString()}</b>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl border p-2.5 lg:p-3">
                  <p className="text-xs text-[#777]">สถานะชำระเงิน</p>
                  <div className="mt-1.5">{renderStatusBadge(paymentStatus)}</div>
                </div>
                <div className="rounded-xl border p-2.5 lg:p-3">
                  <p className="text-xs text-[#777]">สถานะจัดส่ง</p>
                  <div className="mt-1.5">{renderStatusBadge(deliveryStatus)}</div>
                </div>
              </div>
              <Button
                onClick={onSaveOrder}
                disabled={orderSaving || products.length === 0}
                className="mt-3 h-9 w-full rounded-lg bg-[#96342F] text-xs font-black uppercase hover:bg-[#742622] disabled:cursor-not-allowed disabled:opacity-60 lg:h-10 lg:rounded-xl lg:text-sm"
              >
                {orderSaving ? "กำลังบันทึกบิล..." : "บันทึกบิล"}
              </Button>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button onClick={onExportPdf} disabled={receiptBusy || products.length === 0} variant="outline" className="h-9 rounded-lg text-xs font-bold disabled:opacity-50 lg:h-10 lg:rounded-xl lg:text-sm">
                  <FileText size={14} className="mr-1.5 lg:h-[15px] lg:w-[15px]" />{receiptBusy ? "กำลังทำ PDF" : "ออก PDF"}
                </Button>
                <Button onClick={onPrint} disabled={products.length === 0} variant="outline" className="h-9 rounded-lg text-xs font-bold disabled:opacity-50 lg:h-10 lg:rounded-xl lg:text-sm">
                  <Printer size={14} className="mr-1.5 lg:h-[15px] lg:w-[15px]" />พิมพ์
                </Button>
              </div>
              {receiptError && (
                <p className="mt-2 rounded-xl border border-[#D9AAA6] bg-[#F8ECEB] px-3 py-2 text-[11px] font-bold text-[#B94A43]">
                  PDF: {receiptError}
                </p>
              )}
              <p className="mt-3 rounded-xl bg-[#F7F7F7] p-3 text-[11px] leading-5 text-[#777]">
                PDF/Print และบิลที่บันทึกจะใช้ราคารวมของแต่ละรายการหลังปัดตามหลัก 0.50 บาท
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </AppShell>
  );
}
