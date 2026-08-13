import React from "react";
import {
  BarChart3,
  CheckCircle2,
  ReceiptText,
  Scale,
  Truck,
  XCircle,
} from "lucide-react";
import { AppShell, CardBlock, DashCard, PageTitle, SegmentedControl } from "@/components/pos/common";
import { BarChart, DonutChart, HorizontalStatusChart, MiniLineChart } from "@/components/pos/charts";
import { formatThaiDate, getOrderDateKey } from "@/domain/pos";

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
            className="flex min-h-[64px] min-w-0 flex-col items-start justify-between rounded-md p-1.5 text-left transition hover:-translate-y-0.5 hover:shadow-md sm:min-h-[82px] sm:rounded-lg sm:p-2 lg:min-h-[96px] lg:rounded-xl lg:p-3"
            style={{ background, color }}
            title={`${item.label}: ฿${item.total.toLocaleString()} / ${item.count} บิล`}
          >
            <span className="text-[8px] font-black uppercase tracking-[0.06em] opacity-80 sm:text-[10px] sm:tracking-[0.08em] lg:text-xs">{item.label}</span>
            <span>
              <b className="block text-xs leading-none sm:text-base lg:text-xl">฿{item.total.toLocaleString()}</b>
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

function RankingList({ data, valuePrefix = "", valueSuffix = "", emptyText = "ยังไม่มีข้อมูล" }) {
  const maxValue = Math.max(...data.map((item) => item.value), 1);
  if (data.length === 0) {
    return <p className="rounded-lg border border-dashed p-2.5 text-center text-[10px] text-[#777] sm:rounded-xl sm:p-4 sm:text-xs lg:rounded-2xl lg:p-6 lg:text-sm">{emptyText}</p>;
  }

  return (
    <div className="space-y-2 lg:space-y-3">
      {data.map((item, index) => {
        const width = Math.max(8, (item.value / maxValue) * 100);
        return (
          <div key={item.label} className="rounded-lg border border-[#ECECEC] p-2 sm:rounded-xl sm:p-3 lg:rounded-2xl lg:p-4">
            <div className="mb-1.5 flex items-start justify-between gap-1.5 sm:mb-2 sm:gap-2 lg:mb-3 lg:gap-3">
              <div className="flex items-start gap-2 lg:gap-3">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F8ECEB] text-[10px] font-black text-[#96342F] sm:h-6 sm:w-6 sm:text-xs lg:h-8 lg:w-8 lg:text-sm">{index + 1}</span>
                <div>
                  <b className="text-[10px] sm:text-xs lg:text-base">{item.label}</b>
                  <p className="text-[8px] text-[#777] sm:text-[10px] lg:text-xs">{item.count} บิล · {item.kg.toFixed(3)} กก.</p>
                </div>
              </div>
              <b className="text-[10px] text-[#96342F] sm:text-xs lg:text-base">{valuePrefix}{item.value.toLocaleString()}{valueSuffix}</b>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[#F3F3F3] sm:h-2 lg:h-3">
              <div className="h-full rounded-full bg-[#96342F]" style={{ width: `${width}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function OrderCompactList({ orders, emptyText, tone = "red", renderStatusBadge }) {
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
              <b className="text-[10px] sm:text-xs lg:text-base">{order.orderId}</b>
              <p className="mt-px text-[8px] text-[#777] sm:mt-0.5 sm:text-[10px] lg:mt-1 lg:text-sm">
                {order.customerName} · {formatThaiDate(getOrderDateKey(order))}
              </p>
              <p className="mt-px text-[8px] text-[#999] sm:mt-0.5 sm:text-[9px] lg:mt-1 lg:text-xs">{order.seller} · {order.time}</p>
            </div>
            <p className={`text-right text-sm font-black sm:text-base lg:text-xl ${toneClass}`}>
              ฿{Number(order.total || 0).toLocaleString()}
            </p>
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
  topCustomerData,
  productSalesData,
  unpaidOrders,
  todayDeliveryChartData,
  pendingDeliveryOrders,
  sellerSalesData,
  paymentChartData,
  deliveryChartData,
  hourlySalesData,
  orders,
  renderStatusBadge,
}) {
  const compactOrders = (list, emptyText, tone) => (
    <OrderCompactList
      orders={list}
      emptyText={emptyText}
      tone={tone}
      renderStatusBadge={renderStatusBadge}
    />
  );

  return (
    <AppShell {...appShellProps}>
      <PageTitle title="Dashboard" subtitle="สรุปยอดขาย ลูกค้า สินค้า เงินค้าง งานส่ง น้ำหนัก และผลกระทบราคา" compact dense />

      <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5 md:grid-cols-3 xl:grid-cols-6 lg:gap-4">
        <DashCard label="ยอดขายรวม" value={`฿${dashboard.totalSales.toLocaleString()}`} icon={BarChart3} color="#96342F" />
        <DashCard label="ยอดจ่ายแล้ว" value={`฿${dashboard.paidTotal.toLocaleString()}`} icon={CheckCircle2} color="#16A34A" />
        <DashCard label="ยอดยังไม่จ่าย" value={`฿${dashboard.unpaidTotal.toLocaleString()}`} icon={XCircle} color="#DC2626" />
        <DashCard label="รอจัดส่ง" value={dashboard.pendingCount} icon={Truck} color="#F59E0B" />
        <DashCard label="เฉลี่ยต่อบิล" value={`฿${averageBill.toLocaleString()}`} icon={ReceiptText} color="#8B5CF6" />
        <DashCard label="น้ำหนักรวม" value={`${totalKg.toFixed(2)} กก.`} icon={Scale} color="#2563EB" />
      </div>

      <div className="mt-3 grid items-start gap-3 lg:mt-6 lg:gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(400px,0.9fr)]">
        <CardBlock compact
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
        <CardBlock compact title="ยอดขายรายเดือน">
          <MonthlySalesGrid data={salesHeatmapData} onSelectMonth={onSelectOrderDate} />
        </CardBlock>
      </div>

      <div className="mt-3 grid gap-3 lg:mt-6 lg:gap-6 xl:grid-cols-[1fr_1fr]">
        <CardBlock compact title="Top ลูกค้า">
          <RankingList data={topCustomerData} valuePrefix="฿" emptyText="ยังไม่มีข้อมูลลูกค้า" />
        </CardBlock>
        <CardBlock compact title="Top สินค้าขายดี">
          <BarChart data={productSalesData.slice(0, 8)} valuePrefix="฿" color="#742622" subLabel="ครั้ง" showKg />
        </CardBlock>
      </div>

      <div className="mt-3 grid gap-3 lg:mt-6 lg:gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <CardBlock compact title="ยอดค้างชำระ">
          {compactOrders(unpaidOrders, "ไม่มีบิลค้างชำระ", "red")}
        </CardBlock>
        <CardBlock compact title="สถานะจัดส่งวันนี้">
          <div className="space-y-2 sm:space-y-5">
            <HorizontalStatusChart data={todayDeliveryChartData} />
            {compactOrders(pendingDeliveryOrders, "วันนี้ไม่มีรายการรอจัดส่ง", "orange")}
          </div>
        </CardBlock>
      </div>

      <div className="mt-3 grid gap-3 lg:mt-6 lg:gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <CardBlock compact title="ยอดขายแยกตามผู้ขาย">
          <BarChart data={sellerSalesData} valuePrefix="฿" color="#96342F" subLabel="บิล" />
        </CardBlock>
        <CardBlock compact title="จ่ายแล้ว / ยังไม่จ่าย">
          <DonutChart data={paymentChartData} centerLabel="ยอดรวม" centerValue={`฿${dashboard.totalSales.toLocaleString()}`} />
        </CardBlock>
      </div>

      <div className="mt-3 grid gap-3 lg:mt-6 lg:gap-6 xl:grid-cols-[1fr_1fr]">
        <CardBlock compact title="สถานะจัดส่งทั้งหมด">
          <HorizontalStatusChart data={deliveryChartData} />
        </CardBlock>
        <CardBlock compact title="ยอดขายตามเวลา">
          <MiniLineChart data={hourlySalesData} />
        </CardBlock>
      </div>

      <div className="mt-3 lg:mt-6">
        <CardBlock compact title="บิลล่าสุด">
          {compactOrders(orders.slice(0, 6), "ยังไม่มีบิลล่าสุด")}
        </CardBlock>
      </div>
    </AppShell>
  );
}
