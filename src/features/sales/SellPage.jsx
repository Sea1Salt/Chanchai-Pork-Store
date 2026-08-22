import React from "react";
import { Calculator, Plus, ReceiptText, Trash2 } from "lucide-react";
import { AppShell, PageTitle } from "@/components/pos/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import CustomerProfilePanel from "@/features/customers/components/CustomerProfilePanel";
import EditCustomerProfileModal from "@/features/customers/components/EditCustomerProfileModal";
import SaveCustomerProfileModal from "@/features/customers/components/SaveCustomerProfileModal";
import OrderLineEditor from "@/features/sales/components/OrderLineEditor";
import ProductPicker from "@/features/sales/components/ProductPicker";

function SaleSummary({ customerName, products, totals, themePrimary, onRemoveProduct, onCheckout }) {
  return (
    <Card className="rounded-3xl border bg-white shadow-lg">
      <CardContent className="p-5">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-black">รวม</h3>
            <p className="text-sm text-[#777]">{customerName}</p>
          </div>
          <ReceiptText style={{ color: themePrimary }} size={30} />
        </div>

        <div className="space-y-3">
          {products.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-6 text-center text-sm text-[#777]">
              ยังไม่มีรายการสินค้า
            </div>
          ) : (
            products.map((product) => (
              <div key={product.id} className="rounded-2xl border border-[#ECECEC] p-4">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="font-black">{product.name}</p>
                    <p className="text-sm text-[#777]">
                      {product.weight.toFixed(3)} กก. x {product.price}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-black">฿{product.amount.toLocaleString()}</p>
                    <button
                      type="button"
                      onClick={() => onRemoveProduct(product.id)}
                      className="mt-2 text-xs font-bold text-[#B94A43]"
                    >
                      <Trash2 size={13} className="mr-1 inline" />ลบ
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-5 rounded-2xl bg-[#F7F7F7] p-4">
          <div className="flex justify-between text-sm">
            <span className="text-[#777]">รวมสินค้าก่อนปัดเศษ</span>
            <b>฿{totals.subtotal.toLocaleString()}</b>
          </div>
          {totals.roundingAmount > 0 && (
            <div className="mt-2 flex justify-between text-sm text-[#96342F]">
              <span>ปัดเศษขึ้น</span>
              <b>
                +฿{totals.roundingAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </b>
            </div>
          )}
          <div className="mt-3 border-t pt-3">
            <div className="flex items-end justify-between">
              <div>
                <b>รวมสุทธิ</b>
                <p className="text-xs text-[#777]">ปัดขึ้นเป็นบาทเต็มแล้ว</p>
              </div>
              <b className="text-3xl" style={{ color: themePrimary }}>
                ฿{totals.netTotal.toLocaleString()}
              </b>
            </div>
          </div>
        </div>

        <Button
          onClick={onCheckout}
          disabled={products.length === 0}
          className="mt-5 h-12 w-full rounded-2xl text-base font-black uppercase text-white disabled:opacity-50"
          style={{ backgroundColor: themePrimary }}
        >
          ไปหน้าสรุปบิล
        </Button>
        <p className="mt-4 text-center text-xs text-[#777]">
          <Calculator size={14} className="mr-1 inline" />น้ำหนักแสดง 3 ตำแหน่ง ยอดสุทธิปัดขึ้น
        </p>
      </CardContent>
    </Card>
  );
}

function MobileSaleSummary({ customerName, productCount, netTotal, themePrimary, onCheckout }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#ECECEC] bg-white/95 px-2.5 py-2 shadow-[0_-12px_30px_rgba(0,0,0,0.12)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs font-black uppercase text-[#777]">
            <ReceiptText size={15} style={{ color: themePrimary }} />
            <span>รวม</span>
            <span className="rounded-full bg-[#F3F3F3] px-2 py-0.5">{productCount} รายการ</span>
          </div>
          <div className="mt-1 flex items-end justify-between gap-3">
            <span className="text-sm font-bold text-[#555]">{customerName}</span>
            <div className="shrink-0 text-right">
              <b className="block text-xl leading-none" style={{ color: themePrimary }}>
                ฿{netTotal.toLocaleString()}
              </b>
              <span className="mt-1 block text-[10px] font-bold text-[#777]">ปัดเศษขึ้นแล้ว</span>
            </div>
          </div>
        </div>
        <Button
          onClick={onCheckout}
          disabled={productCount === 0}
          className="h-10 shrink-0 rounded-xl px-3 text-xs font-black uppercase text-white disabled:opacity-50"
          style={{ backgroundColor: themePrimary }}
        >
          สรุปบิล
        </Button>
      </div>
    </div>
  );
}

export default function SellPage({
  appShellProps,
  seller,
  customer,
  themePrimary,
  profile,
  saveProfileModal,
  editProfileModal,
  picker,
  draft,
  totals,
  renderProductImage,
  onCheckout,
}) {
  return (
    <AppShell {...appShellProps}>
      <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:gap-4 md:flex-row md:items-center md:justify-between">
        <PageTitle
          title="เลือกสินค้า / เปิดบิล"
          subtitle={`ผู้ขาย: ${seller.name} · ลูกค้า: ${customer.name}`}
          compact
        />
      </div>

      <CustomerProfilePanel {...profile} />
      <SaveCustomerProfileModal {...saveProfileModal} />
      <EditCustomerProfileModal {...editProfileModal} />

      <ProductPicker
        {...picker}
        selectedCount={draft.selectedOrderProducts.length}
        renderProductImage={renderProductImage}
      />

      <div className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.12em] text-[#777]">รายการสินค้า</p>
          <h2 className="mt-1 text-xl font-black sm:text-2xl">
            {draft.selectedOrderProducts.length > 0
              ? `${draft.selectedOrderProducts.length} รายการในบิล`
              : "เริ่มเพิ่มสินค้าในบิล"}
          </h2>
        </div>
        <Button
          onClick={draft.onOpenPicker}
          className="h-11 shrink-0 rounded-xl bg-[#96342F] px-4 font-black hover:bg-[#742622]"
        >
          <Plus size={18} className="mr-2" />เพิ่มสินค้า
        </Button>
      </div>

      <div className="sell-main-grid grid gap-3 pb-28 sm:gap-4 lg:grid-cols-[1fr_390px] lg:gap-6 lg:pb-0">
        <section className="min-w-0 space-y-3">
          {draft.selectedOrderProducts.length === 0 ? (
            <button
              type="button"
              onClick={draft.onOpenPicker}
              className="flex min-h-[150px] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D8D8D8] bg-white p-4 text-center lg:min-h-[210px] lg:rounded-2xl lg:p-6"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F8ECEB] text-[#96342F] lg:h-12 lg:w-12">
                <Plus size={20} className="lg:h-6 lg:w-6" />
              </span>
              <b className="mt-2 text-sm lg:mt-3 lg:text-lg">ยังไม่มีรายการสินค้า</b>
              <span className="mt-1 text-xs font-bold text-[#777] lg:text-sm">แตะเพื่อเลือกรายการหมู</span>
            </button>
          ) : (
            draft.selectedOrderProducts.map((product) => (
              <OrderLineEditor
                key={product.id}
                product={product}
                line={draft.orderLineItems[product.id]}
                renderProductImage={renderProductImage}
                onUpdate={(field, value) => draft.onUpdateLine(product.id, field, value)}
                onRemove={() => draft.onRemoveProduct(product.id)}
                onClear={() => draft.onClearLine(product)}
              />
            ))
          )}
        </section>

        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <SaleSummary
            customerName={customer.name}
            products={draft.selectedProducts}
            totals={totals}
            themePrimary={themePrimary}
            onRemoveProduct={draft.onRemoveProduct}
            onCheckout={onCheckout}
          />
        </aside>
      </div>

      <MobileSaleSummary
        customerName={customer.name}
        productCount={draft.selectedProducts.length}
        netTotal={totals.netTotal}
        themePrimary={themePrimary}
        onCheckout={onCheckout}
      />
    </AppShell>
  );
}
