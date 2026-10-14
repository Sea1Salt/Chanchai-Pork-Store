import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function ProductCategoryTabs({ categories, selectedCategory, hasSearch, onChange }) {
  return (
    <div
      className={`${selectedCategory === "other" ? "" : "mt-3"} flex gap-2 overflow-x-auto pb-1`}
      role="tablist"
      aria-label="หมวดสินค้า"
    >
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          role="tab"
          aria-selected={selectedCategory === category.id}
          onClick={() => onChange(category.id)}
          className={`h-9 shrink-0 rounded-full border px-3 text-xs font-black ${
            selectedCategory === category.id && !hasSearch
              ? "border-[#96342F] bg-[#F8ECEB] text-[#96342F]"
              : "border-[#E5E5E5] bg-white text-[#555]"
          }`}
        >
          {category.label}
        </button>
      ))}
    </div>
  );
}

function CustomProductForm({ name, error, products, onNameChange, onAdd }) {
  return (
    <div className="mx-auto w-full max-w-xl space-y-3">
      <div className="rounded-2xl border border-[#E7E7E7] bg-white p-4 sm:p-5">
        <h3 className="text-lg font-black">เพิ่มสินค้าอื่นๆ</h3>
        <p className="mt-1 text-xs font-bold leading-relaxed text-[#777]">
          ใช้กับสินค้าที่ไม่มีในรายการหมู รายการนี้จะอยู่เฉพาะในบิลและไม่เพิ่มเข้าฐานข้อมูลสินค้า
        </p>
        <label className="mt-4 block text-xs font-black text-[#555]" htmlFor="custom-product-name">
          ชื่อสินค้า
        </label>
        <Input
          id="custom-product-name"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onAdd();
            }
          }}
          maxLength={160}
          autoComplete="off"
          placeholder="เช่น หมูแดดเดียว"
          className="mt-2 h-12 rounded-xl border-[#DDD] focus-visible:ring-[#96342F]"
        />
        {error && <p className="mt-2 text-xs font-bold text-[#B94A43]">{error}</p>}
        <Button
          type="button"
          onClick={onAdd}
          disabled={!name.trim()}
          className="mt-4 h-11 w-full rounded-xl bg-[#96342F] font-black hover:bg-[#742622] disabled:opacity-40"
        >
          <Plus size={17} className="mr-2" />เพิ่มเข้าบิล
        </Button>
      </div>

      {products.length > 0 && (
        <div className="space-y-2">
          <p className="px-1 text-xs font-black text-[#777]">รายการอื่นๆ ในบิลนี้</p>
          {products.map((product) => (
            <div
              key={product.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#96342F] bg-[#F8ECEB] px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-black">{product.name}</p>
                <p className="mt-0.5 text-[11px] font-bold text-[#777]">คำนวณราคาแบบกิโลกรัม</p>
              </div>
              <span className="shrink-0 rounded-full bg-[#96342F] px-3 py-1 text-xs font-black text-white">
                เพิ่มแล้ว
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProductGrid({ products, catalogEmpty, selectedProductIds, renderProductImage, onAddProduct }) {
  if (products.length === 0) {
    return (
      <div className="py-12 text-center text-sm font-bold text-[#777]" role="status">
        {catalogEmpty
          ? "ยังไม่มีสินค้าที่เปิดใช้งานในฐานข้อมูล กรุณาแจ้งผู้ดูแลให้เพิ่มหรือเปิดใช้งานสินค้า"
          : "ไม่พบสินค้าที่ค้นหา"}
      </div>
    );
  }

  return (
    <div className="grid gap-2 md:grid-cols-2">
      {products.map((product) => {
        const added = selectedProductIds.has(product.id);
        return (
          <button
            key={product.id}
            type="button"
            onClick={() => onAddProduct(product)}
            disabled={added}
            className={`flex min-h-[86px] items-center gap-3 rounded-2xl border p-2 text-left transition ${
              added
                ? "border-[#96342F] bg-[#F8ECEB]"
                : "border-[#E7E7E7] bg-white active:bg-[#F7F7F7]"
            }`}
          >
            <div className="h-[70px] w-[92px] shrink-0 overflow-hidden rounded-xl bg-[#F8ECEB] sm:h-[74px] sm:w-[98px]">
              {renderProductImage(product)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black lg:text-base">{product.name}</p>
              <p className="mt-1 text-xs font-bold text-[#777]">
                {Number(product.price || 0).toLocaleString()} บาท/กก.
              </p>
              {product.hasCustomPrice && (
                <p className="mt-0.5 text-[11px] font-bold text-[#96342F]">ราคาประจำลูกค้า</p>
              )}
            </div>
            <span
              className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                added ? "bg-[#96342F] px-3 text-white" : "bg-[#F3F3F3] text-[#96342F]"
              }`}
            >
              {added ? "เพิ่มแล้ว" : <Plus size={17} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function ProductPicker({
  open,
  categories,
  selectedCategory,
  productSearch,
  catalogEmpty = false,
  visibleProducts,
  selectedProductIds,
  selectedCount,
  customProductName,
  customProductError,
  customProducts,
  renderProductImage,
  onCategoryChange,
  onProductSearchChange,
  onCustomProductNameChange,
  onAddCustomProduct,
  onAddProduct,
  onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previousOverscrollBehavior = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscrollBehavior;
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const hasSearch = productSearch.trim().length > 0;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end overflow-hidden bg-black/50 sm:items-center sm:justify-center sm:px-4 sm:py-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-picker-title"
        className="flex h-[100dvh] max-h-[100dvh] min-h-0 w-full flex-col bg-white pt-[env(safe-area-inset-top)] shadow-2xl sm:h-[760px] sm:max-h-[88vh] sm:max-w-4xl sm:rounded-3xl sm:pt-0"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[#ECECEC] px-4 py-4 sm:px-6">
          <div>
            <h2 id="product-picker-title" className="text-xl font-black sm:text-2xl">เพิ่มสินค้า</h2>
            <p className="text-xs font-bold text-[#777]">เลือกสินค้าเข้ารายการบิล</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F3F3]"
            aria-label="ปิด"
          >
            <X size={20} />
          </button>
        </div>

        <div className="shrink-0 border-b border-[#ECECEC] bg-white px-4 py-3 sm:px-6">
          <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777]" size={18} />
              <Input
                value={productSearch}
                onChange={(event) => onProductSearchChange(event.target.value)}
                placeholder="ค้นหารายการหมู"
                className="h-12 rounded-xl border-[#DDD] pl-11 focus-visible:ring-[#96342F]"
              />
          </div>
          <ProductCategoryTabs
            categories={categories}
            selectedCategory={selectedCategory}
            hasSearch={hasSearch}
            onChange={onCategoryChange}
          />
        </div>

        <div className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain p-3 sm:p-5">
          <div className="space-y-4">
            <ProductGrid
              products={visibleProducts}
              catalogEmpty={catalogEmpty && !hasSearch}
              selectedProductIds={selectedProductIds}
              renderProductImage={renderProductImage}
              onAddProduct={onAddProduct}
            />
            {selectedCategory === "other" && (
              <CustomProductForm
                name={customProductName}
                error={customProductError}
                products={customProducts}
                onNameChange={onCustomProductNameChange}
                onAdd={onAddCustomProduct}
              />
            )}
          </div>
        </div>

        <div
          className="shrink-0 border-t border-[#ECECEC] bg-white p-3 sm:px-6 sm:py-4"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <Button onClick={onClose} className="h-12 w-full rounded-xl bg-[#96342F] font-black hover:bg-[#742622]">
            เสร็จสิ้น · เลือกแล้ว {selectedCount} รายการ
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
