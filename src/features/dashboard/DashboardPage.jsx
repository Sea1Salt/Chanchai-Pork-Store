import React from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ReceiptText,
  Scale,
  Truck,
  XCircle,
} from "lucide-react";
import { AppShell, CardBlock, DashCard, PageTitle, SegmentedControl } from "@/components/pos/common";
import { BarChart, DonutChart, HorizontalStatusChart, MiniLineChart } from "@/components/pos/charts";
import { formatDateKey, formatThaiDate, getOrderDateKey, getOrderTimeLabel } from "@/domain/pos";
import CustomerBillMonitor from "@/features/dashboard/components/CustomerBillMonitor";
import DashboardSection from "@/features/dashboard/components/DashboardSection";
import DashboardScrollArea from "@/features/dashboard/components/DashboardScrollArea";
import ReceivingTrendChart from "@/features/dashboard/components/ReceivingTrendChart";
import ReceivingWeightChart from "@/features/dashboard/components/ReceivingWeightChart";
import { getOrderPaymentSummary } from "@/features/payments/orderPayments";

function MonthlySalesGrid({ data, onSelectMonth }) {
  const maxValue = Math.max(...data.map((item) => item.total), 1);
  return (
    <div
      className="grid gap-1.5 lg:gap-2"
      style={{ gridTemplateColumns: "repeat(auto-fit, minmax(82px, 1fr))" }}
    >
      {data.map((item) => {
        const intensity = item.total / maxValue;
        const background = item.total === 0
          ? "#F3F4F6"
          : intensity > 0.75
            ? "#742622"
            : intensity > 0.45
              ? "#96342F"
              : intensity > 0.2
                ? "#DCA8A4"
                : "#EFD4D1";
        const color = intensity > 0.45 ? "#FFFFFF" : "#742622";

        return (
          <button
            key={item.key}
            onClick={() => onSelectMonth(item.key)}
            className="flex min-h-[64px] min-w-0 flex-col items-start justify-between rounded-md p-1.5 text-left transition hover:-translate-y-0.5 hover:shadow-md sm:min-h-[82px] sm:rounded-lg sm:p-2 lg:min-h-[96px] lg:rounded-xl lg:p-2.5"
            style={{ background, color }}
            title={`${item.label}: ฿${item.total.toLocaleString()} / ${item.count} บิล`}
          >
            <span className="text-[8px] font-black uppercase tracking-[0.06em] opacity-80 sm:text-[10px] sm:tracking-[0.08em] lg:text-xs">{item.label}</span>
            <span className="min-w-0 max-w-full">
              <b className="block max-w-full whitespace-nowrap text-[11px] font-black leading-none tracking-[-0.03em] tabular-nums sm:text-xs lg:text-[13px]">฿{item.total.toLocaleString()}</b>
              <span className="mt-0.5 flex min-h-2.5 items-center gap-0.5 text-[7px] font-black sm:mt-1 sm:min-h-3 sm:gap-1 sm:text-[9px] lg:min-h-4 lg:text-[11px]">
                {item.count > 0 && <span className="h-1.5 w-1.5 rounded-full bg-current lg:h-2 lg:w-2" />}
                {item.count > 0 ? `${item.count} บิล` : "ยังไม่มีบิล"}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function OrderCompactList({ orders, emptyText, tone = "red", renderStatusBadge, customerFirst = false }) {
  const toneClass = tone === "orange" ? "text-[#F59E0B]" : "text-[#96342F]";
  if (orders.length === 0) {
    return <p className="rounded-lg border border-dashed p-2.5 text-center text-[10px] text-[#777] sm:rounded-xl sm:p-4 sm:text-xs lg:rounded-2xl lg:p-6 lg:text-sm">{emptyText}</p>;
  }

  return (
    <div className="space-y-2 lg:space-y-3">
      {orders.map((order) => (
        <div key={order.orderId} className="rounded-lg border border-[#ECECEC] p-2 sm:rounded-xl sm:p-3 lg:rounded-2xl lg:p-4">
          <div className="flex items-start justify-between gap-2 lg:gap-3">
            <div>
              <b className="text-[10px] sm:text-xs lg:text-base">
                {customerFirst ? order.customerName || "ลูกค้าทั่วไป" : order.orderId}
              </b>
              <p className="mt-px text-[8px] text-[#777] sm:mt-0.5 sm:text-[10px] lg:mt-1 lg:text-sm">
                {customerFirst ? order.orderId : order.customerName || "ลูกค้าทั่วไป"} · {formatThaiDate(getOrderDateKey(order))}
              </p>
              <p className="mt-px text-[8px] text-[#999] sm:mt-0.5 sm:text-[9px] lg:mt-1 lg:text-xs">
                {customerFirst ? order.seller : [order.seller, getOrderTimeLabel(order)].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="text-right"><p className={`text-sm font-black sm:text-base lg:text-xl ${toneClass}`}>฿{Number(customerFirst ? getOrderPaymentSummary(order).outstandingAmount : order.total || 0).toLocaleString()}</p>{customerFirst && <p className="text-[8px] text-[#777] sm:text-[10px]">ยอดค้าง</p>}</div>
          </div>
          <div className="mt-1 flex flex-wrap gap-1 sm:mt-2 sm:gap-1.5 lg:mt-3 lg:gap-2">
            {renderStatusBadge(order.paymentStatus)}
            {renderStatusBadge(order.deliveryStatus)}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage({
  appShellProps,
  dashboard,
  averageBill,
  totalKg,
  dashboardRange,
  onDashboardRangeChange,
  salesTrendData,
  salesHeatmapData,
  onSelectOrderDate,
  customers,
  mergedBills,
  mergedBillsMigrationRequired,
  mergedBillsBackendUnsupported,
  generalCustomerId,
  onOpenCustomerOrder,
  productSalesData,
  unpaidOrders,
  todayDeliveryChartData,
  pendingDeliveryOrders,
  sellerSalesData,
  paymentChartData,
  deliveryChartData,
  canManageReceiving,
  receivingWeightRange,
  onReceivingWeightRangeChange,
  receivingWeightMonth,
  onReceivingWeightMonthChange,
  receivingWeightBreakdown,
  receivingDashboardRange,
  onReceivingDashboardRangeChange,
  receivingDashboard,
  onOpenReceiving,
  orders,
  canManageMergedBills,
  onMergeBills,
  onMarkMergedBillPaid,
  onReverseMergedBillPayment,
  onCancelMergedBill,
  onPrintMergedBill,
  onExportMergedBillPdf,
  mergedBillBusy,
  mergedBillError,
  mergedBillReceiptSurface,
  renderStatusBadge,
}) {
  const compactOrders = (list, emptyText, tone, customerFirst = false) => (
    <OrderCompactList
      orders={list}
      emptyText={emptyText}
      tone={tone}
      renderStatusBadge={renderStatusBadge}
      customerFirst={customerFirst}
    />
  );

  return (
    <AppShell {...appShellProps}>
      <div className="mb-2 sm:mb-3 lg:mb-4">
        <PageTitle title="Dashboard" subtitle="สรุปยอดขาย ลูกค้า สินค้า เงินค้าง งานส่ง น้ำหนัก และผลกระทบราคา" compact dense />
      </div>

      <DashboardSection tone="sales">
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5 md:grid-cols-3 xl:grid-cols-6 lg:gap-4">
          <DashCard label="ยอดขายรวม" value={`฿${dashboard.totalSales.toLocaleString()}`} icon={BarChart3} color="#96342F" />
          <DashCard label="ยอดจ่ายแล้ว" value={`฿${dashboard.paidTotal.toLocaleString()}`} icon={CheckCircle2} color="#16A34A" />
          <DashCard label="ยอดยังไม่จ่าย" value={`฿${dashboard.unpaidTotal.toLocaleString()}`} icon={XCircle} color="#DC2626" />
          <DashCard label="รอจัดส่ง" value={dashboard.pendingCount} icon={Truck} color="#F59E0B" />
          <DashCard label="เฉลี่ยต่อบิล" value={`฿${averageBill.toLocaleString()}`} icon={ReceiptText} color="#8B5CF6" />
          <DashCard label="น้ำหนักรวม" value={`${totalKg.toFixed(3)} กก.`} icon={Scale} color="#96342F" valueClassName="text-sm tracking-[-0.03em] tabular-nums sm:text-base lg:text-xl" />
        </div>

      <div className="mt-3 grid items-stretch gap-3 lg:mt-6 lg:gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(400px,0.9fr)]">
        <CardBlock compact className="h-full"
          title={dashboardRange === "daily" ? "ยอดขายรายวัน" : dashboardRange === "monthly" ? "ยอดขายรายเดือน" : "ยอดขายรายปี"}
          action={
            <SegmentedControl
              value={dashboardRange}
              onChange={onDashboardRangeChange}
              options={[["daily", "รายวัน"], ["monthly", "รายเดือน"], ["yearly", "รายปี"]]}
              compact
            />
          }
        >
          <MiniLineChart data={salesTrendData} />
        </CardBlock>
        <CardBlock compact className="h-full" title="ยอดขายรายเดือน">
          <MonthlySalesGrid data={salesHeatmapData} onSelectMonth={onSelectOrderDate} />
        </CardBlock>
      </div>

      <div className="mt-3 grid min-w-0 items-stretch gap-3 lg:mt-6 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <CustomerBillMonitor
          customers={customers}
          orders={orders}
          mergedBills={mergedBills}
          mergedBillsMigrationRequired={mergedBillsMigrationRequired}
          mergedBillsBackendUnsupported={mergedBillsBackendUnsupported}
          generalCustomerId={generalCustomerId}
          renderStatusBadge={renderStatusBadge}
          onOpenOrder={onOpenCustomerOrder}
          canManageMergedBills={canManageMergedBills}
          onMergeBills={onMergeBills}
          onMarkMergedBillPaid={onMarkMergedBillPaid}
          onReverseMergedBillPayment={onReverseMergedBillPayment}
          onCancelMergedBill={onCancelMergedBill}
          onPrintMergedBill={onPrintMergedBill}
          onExportMergedBillPdf={onExportMergedBillPdf}
          mergedBillBusy={mergedBillBusy}
          mergedBillError={mergedBillError}
        />
        <CardBlock compact className="h-full min-w-0 max-w-full overflow-hidden" title="Top สินค้าขายดี">
          <DashboardScrollArea label="รายการสินค้าขายดี" className="w-full max-w-full overflow-x-hidden">
            <BarChart data={productSalesData.slice(0, 8)} valuePrefix="฿" color="#742622" subLabel="ครั้ง" showKg />
          </DashboardScrollArea>
        </CardBlock>
      </div>

      <div className="mt-3 grid items-stretch gap-3 lg:mt-6 lg:gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <CardBlock compact className="h-full" title="ยอดค้างชำระ">
          <DashboardScrollArea label="รายการบิลค้างชำระ">
            {compactOrders(unpaidOrders, "ไม่มีบิลค้างชำระ", "red", true)}
          </DashboardScrollArea>
        </CardBlock>
        <CardBlock compact className="h-full" title="สถานะจัดส่งวันนี้">
          <div className="space-y-2 sm:space-y-5">
            <HorizontalStatusChart data={todayDeliveryChartData} />
            <DashboardScrollArea label="รายการรอจัดส่งวันนี้" size="short">
              {compactOrders(pendingDeliveryOrders, "วันนี้ไม่มีรายการรอจัดส่ง", "orange")}
            </DashboardScrollArea>
          </div>
        </CardBlock>
      </div>

      <div className="mt-3 grid items-stretch gap-3 lg:mt-6 lg:gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <CardBlock compact className="h-full" title="ยอดขายแยกตามผู้ขาย">
          <DashboardScrollArea label="ยอดขายแยกตามผู้ขาย">
            <BarChart data={sellerSalesData} valuePrefix="฿" color="#96342F" subLabel="บิล" />
          </DashboardScrollArea>
        </CardBlock>
        <div className="grid h-full gap-3 lg:gap-6">
          <CardBlock compact title="จ่ายแล้ว / ยังไม่จ่าย">
            <DonutChart data={paymentChartData} centerLabel="ยอดรวม" centerValue={`฿${dashboard.totalSales.toLocaleString()}`} />
          </CardBlock>
          <CardBlock compact title="สถานะจัดส่งทั้งหมด">
            <DonutChart
              data={deliveryChartData}
              centerLabel="รวมทั้งหมด"
              centerValue={`${deliveryChartData.reduce((sum, item) => sum + item.value, 0).toLocaleString()} บิล`}
              valuePrefix=""
              valueSuffix=" บิล"
            />
          </CardBlock>
        </div>
      </div>
      </DashboardSection>

      {canManageReceiving && (
        <DashboardSection tone="receiving">
        <div className="space-y-3 lg:space-y-6">
          <CardBlock
            compact
            className="min-w-0 max-w-full overflow-hidden"
            title={receivingDashboardRange === "daily"
              ? "ยอดรับหมูรายวัน"
              : receivingDashboardRange === "monthly"
                ? "ยอดรับหมูรายเดือน"
                : "ยอดรับหมูรายปี"}
            action={(
              <SegmentedControl
                value={receivingDashboardRange}
                onChange={onReceivingDashboardRangeChange}
                options={[["daily", "รายวัน"], ["monthly", "รายเดือน"], ["yearly", "รายปี"]]}
                compact
              />
            )}
          >
            <ReceivingTrendChart
              summary={receivingDashboard?.summary}
              trend={receivingDashboard?.trend}
              loading={receivingDashboard?.loading}
              error={receivingDashboard?.error}
              onRetry={receivingDashboard?.retry}
            />
          </CardBlock>
          <CardBlock
            compact
            title={receivingWeightRange === "yearly" ? "รับหมูปีนี้" : "รับหมูรายเดือน"}
            action={(
              <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <SegmentedControl
                  value={receivingWeightRange}
                  onChange={onReceivingWeightRangeChange}
                  options={[["monthly", "รายเดือน"], ["yearly", "รายปี"]]}
                  compact
                />
                {receivingWeightRange === "monthly" && (
                  <label className="min-w-0 sm:w-[150px]">
                    <span className="sr-only">เลือกเดือนรับหมู</span>
                    <input
                      type="month"
                      value={receivingWeightMonth}
                      max={formatDateKey(new Date()).slice(0, 7)}
                      onChange={(event) => {
                        if (event.target.value) onReceivingWeightMonthChange(event.target.value);
                      }}
                      aria-label="เลือกเดือนรับหมู"
                      className="h-8 w-full min-w-0 rounded-lg border border-[#D9AAA6] bg-white px-2 text-[10px] font-black text-[#742622] outline-none transition focus:border-[#96342F] focus:ring-2 focus:ring-[#EAC9C6]"
                    />
                  </label>
                )}
                <button
                  type="button"
                  onClick={onOpenReceiving}
                  className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#D9AAA6] px-2.5 text-[10px] font-black text-[#96342F] transition hover:bg-[#FCF8F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#96342F] focus-visible:ring-offset-2"
                >
                  ดูประวัติ <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            )}
          >
            <ReceivingWeightChart
              summary={receivingWeightBreakdown?.summary}
              data={receivingWeightBreakdown?.data}
              loading={receivingWeightBreakdown?.loading}
              error={receivingWeightBreakdown?.error}
              periodLabel={receivingWeightBreakdown?.periodLabel}
              range={receivingWeightRange}
              onRetry={receivingWeightBreakdown?.retry}
            />
          </CardBlock>
        </div>
        </DashboardSection>
      )}

      {mergedBillReceiptSurface}

    </AppShell>
  );
}
