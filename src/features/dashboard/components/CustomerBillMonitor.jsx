import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, FileText, FolderOpen, UsersRound } from "lucide-react";
import { CardBlock } from "@/components/pos/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatThaiDate, getOrderDateKey } from "@/domain/pos";
import { buildCustomerBillMonitor } from "@/features/dashboard/customerBillMonitor";

function CategoryGrid({ categories, onSelect }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:gap-3">
      {categories.map((category) => (
        <button
          key={category.key}
          type="button"
          onClick={() => onSelect(category.key)}
          className="group min-w-0 rounded-xl border border-[#ECECEC] bg-white p-3 text-left transition hover:border-[#D9AAA6] hover:bg-[#FCF8F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F] lg:rounded-2xl lg:p-4"
          aria-label={`${category.label}: ${category.customerCount} ลูกค้า ${category.billCount} บิล`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F8ECEB] text-[#96342F] lg:h-10 lg:w-10">
              <FolderOpen size={18} />
            </span>
            <ChevronRight className="shrink-0 text-[#AAA] transition group-hover:translate-x-0.5 group-hover:text-[#96342F]" size={18} />
          </div>
          <b className="mt-2 block truncate text-sm text-[#333] lg:text-base" title={category.label}>{category.label}</b>
          <p className="mt-1 text-[10px] font-bold text-[#777] lg:text-xs">
            {category.customerCount} ลูกค้า · {category.billCount} บิล
          </p>
        </button>
      ))}
    </div>
  );
}

function CustomerGrid({ customers, onSelect }) {
  if (customers.length === 0) {
    return <p className="rounded-xl border border-dashed p-5 text-center text-xs text-[#777]">ยังไม่มีลูกค้าในหมวดนี้</p>;
  }
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:gap-3">
      {customers.map((customer) => (
        <button
          key={customer.key}
          type="button"
          onClick={() => onSelect(customer.key)}
          className="group min-w-0 rounded-xl border border-[#ECECEC] bg-white p-3 text-left transition hover:border-[#D9AAA6] hover:bg-[#FCF8F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F] lg:rounded-2xl lg:p-4"
          aria-label={`${customer.name}: ${customer.billCount} บิล`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F8ECEB] text-[#96342F] lg:h-10 lg:w-10">
              <UsersRound size={18} />
            </span>
            <ChevronRight className="shrink-0 text-[#AAA] transition group-hover:translate-x-0.5 group-hover:text-[#96342F]" size={18} />
          </div>
          <b className="mt-2 block truncate text-sm text-[#333] lg:text-base" title={customer.name}>{customer.name}</b>
          <p className="mt-1 truncate text-[10px] font-bold text-[#96342F] lg:text-xs" title={customer.categoryLabel}>
            {customer.synthetic ? "ลูกค้าเก่าที่ไม่อยู่ในโปรไฟล์" : customer.categoryLabel}
          </p>
          <p className="mt-1 text-[10px] text-[#777] lg:text-xs">{customer.billCount} บิล</p>
        </button>
      ))}
    </div>
  );
}

function ReadonlyBillCard({ order, customerName, renderStatusBadge, onOpen }) {
  return (
    <Card className="rounded-lg border bg-white shadow-sm sm:rounded-xl">
      <CardContent className="p-2.5 sm:p-3">
        <div className="flex min-w-0 items-start justify-between gap-1.5 sm:gap-2">
          <div className="min-w-0 flex-1">
            <h4 className="truncate text-xs font-black sm:text-sm" title={`${customerName} · ${order.seller || "-"}`}>
              {customerName} · {order.seller || "-"}
            </h4>
            <p className="mt-px truncate text-[9px] text-[#777] sm:text-[10px]" title={`${order.orderId} · ${order.time || formatThaiDate(getOrderDateKey(order))}`}>
              {order.orderId} · {order.time || formatThaiDate(getOrderDateKey(order))}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-sm font-black leading-tight text-[#96342F] sm:text-base">฿{Number(order.total || 0).toLocaleString()}</p>
            {renderStatusBadge(order.orderStatus, true)}
          </div>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {renderStatusBadge(order.paymentStatus, true)}
          {renderStatusBadge(order.deliveryStatus, true)}
        </div>
        <Button
          type="button"
          onClick={() => onOpen(order)}
          variant="outline"
          className="mt-2 h-8 w-full rounded-lg px-2 text-[10px] font-black sm:text-xs"
        >
          <FileText size={13} className="mr-1.5" />ดูบิล
        </Button>
      </CardContent>
    </Card>
  );
}

export default function CustomerBillMonitor({
  customers,
  orders,
  generalCustomerId,
  renderStatusBadge,
  onOpenOrder,
}) {
  const monitor = useMemo(
    () => buildCustomerBillMonitor(customers, orders, generalCustomerId),
    [customers, generalCustomerId, orders]
  );
  const [selectedCategoryKey, setSelectedCategoryKey] = useState(null);
  const [selectedCustomerKey, setSelectedCustomerKey] = useState(null);
  const selectedCategory = selectedCategoryKey ? monitor.categoryByKey.get(selectedCategoryKey) : null;
  const selectedCustomer = selectedCategory?.customers.find((customer) => customer.key === selectedCustomerKey) || null;

  useEffect(() => {
    if (selectedCategoryKey && !selectedCategory) {
      setSelectedCategoryKey(null);
      setSelectedCustomerKey(null);
      return;
    }
    if (selectedCustomerKey && !selectedCustomer) setSelectedCustomerKey(null);
  }, [selectedCategory, selectedCategoryKey, selectedCustomer, selectedCustomerKey]);

  function goBack() {
    if (selectedCustomerKey) {
      setSelectedCustomerKey(null);
      return;
    }
    setSelectedCategoryKey(null);
  }

  const title = selectedCustomer
    ? `บิลของ ${selectedCustomer.name}`
    : selectedCategory
      ? `ลูกค้าใน ${selectedCategory.label}`
      : "ติดตามบิลตามลูกค้า";

  return (
    <CardBlock
      compact
      title={title}
      action={(selectedCategory || selectedCustomer) && (
        <Button type="button" onClick={goBack} variant="outline" className="h-8 rounded-lg px-2.5 text-[10px] font-black lg:h-9 lg:rounded-xl lg:text-xs">
          <ArrowLeft size={14} className="mr-1.5" />ย้อนกลับ
        </Button>
      )}
    >
      <nav aria-label="ตำแหน่งในตัวติดตามบิลลูกค้า" className="mb-3 flex min-w-0 items-center gap-1 overflow-hidden text-[10px] font-bold text-[#777] lg:text-xs">
        <button
          type="button"
          onClick={() => {
            setSelectedCategoryKey(null);
            setSelectedCustomerKey(null);
          }}
          className="shrink-0 rounded-md px-1 py-0.5 hover:text-[#96342F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F]"
          aria-current={!selectedCategory ? "page" : undefined}
        >
          ทุกหมวด
        </button>
        {selectedCategory && (
          <>
            <ChevronRight size={12} className="shrink-0" />
            <button
              type="button"
              onClick={() => setSelectedCustomerKey(null)}
              className="min-w-0 truncate rounded-md px-1 py-0.5 hover:text-[#96342F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F]"
              aria-current={!selectedCustomer ? "page" : undefined}
              title={selectedCategory.label}
            >
              {selectedCategory.label}
            </button>
          </>
        )}
        {selectedCustomer && (
          <>
            <ChevronRight size={12} className="shrink-0" />
            <span className="min-w-0 truncate" title={selectedCustomer.name}>{selectedCustomer.name}</span>
            <ChevronRight size={12} className="shrink-0" />
            <span className="shrink-0 text-[#96342F]" aria-current="page">บิล</span>
          </>
        )}
      </nav>

      {!selectedCategory ? (
        <CategoryGrid categories={monitor.categories} onSelect={setSelectedCategoryKey} />
      ) : !selectedCustomer ? (
        <CustomerGrid customers={selectedCategory.customers} onSelect={setSelectedCustomerKey} />
      ) : selectedCustomer.orders.length === 0 ? (
        <p className="rounded-xl border border-dashed p-5 text-center text-xs text-[#777] lg:p-8 lg:text-sm">
          ลูกค้ารายนี้ยังไม่มีบิล
        </p>
      ) : (
        <div className="grid gap-2 md:grid-cols-2">
          {selectedCustomer.orders.map((order) => (
            <ReadonlyBillCard
              key={order.syncClientId || order.orderId}
              order={order}
              customerName={selectedCustomer.name}
              renderStatusBadge={renderStatusBadge}
              onOpen={onOpenOrder}
            />
          ))}
        </div>
      )}
    </CardBlock>
  );
}
