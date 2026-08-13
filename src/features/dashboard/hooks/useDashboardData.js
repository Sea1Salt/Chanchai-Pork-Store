import { useMemo } from "react";
import { buildDashboardTrendData, formatDateKey, getOrderDateKey } from "@/domain/pos";

export default function useDashboardData({ orders, products, sellers, range }) {
  return useMemo(() => {
    const dashboard = {
      totalSales: orders.reduce((sum, order) => sum + order.total, 0),
      paidTotal: orders.filter((order) => order.paymentStatus === "paid").reduce((sum, order) => sum + order.total, 0),
      unpaidTotal: orders.filter((order) => order.paymentStatus === "unpaid").reduce((sum, order) => sum + order.total, 0),
      pendingCount: orders.filter((order) => order.deliveryStatus === "pending").length,
      completedCount: orders.filter((order) => order.orderStatus === "completed").length,
    };
    const sellerSalesData = sellers.map((seller) => {
      const sellerOrders = orders.filter((order) => order.seller === seller.name);
      return { label: seller.name, value: sellerOrders.reduce((sum, order) => sum + order.total, 0), count: sellerOrders.length };
    });
    const paymentChartData = [{ label: "จ่ายแล้ว", value: dashboard.paidTotal, color: "#16A34A" }, { label: "ยังไม่จ่าย", value: dashboard.unpaidTotal, color: "#B94A43" }];
    const deliveryChartData = [
      { label: "รับเอง", value: orders.filter((order) => order.deliveryStatus === "pickup").length, color: "#2563EB" },
      { label: "รอจัดส่ง", value: orders.filter((order) => order.deliveryStatus === "pending").length, color: "#F59E0B" },
      { label: "ส่งแล้ว", value: orders.filter((order) => order.deliveryStatus === "delivered").length, color: "#16A34A" },
    ];
    const hourlySalesData = ["09", "10", "11", "12", "13", "14"].map((hour) => ({ label: `${hour}:00`, value: orders.filter((order) => String(order.time).startsWith(hour)).reduce((sum, order) => sum + order.total, 0) }));
    const productSalesData = products.map((product) => {
      const items = orders.flatMap((order) => order.items || []).filter((item) => item.productId === product.id);
      return { label: product.name, value: items.reduce((sum, item) => sum + Number(item.amount || 0), 0), kg: items.reduce((sum, item) => sum + Number(item.weight || 0), 0), count: items.length };
    }).sort((a, b) => b.value - a.value);
    const todayOrders = orders.filter((order) => getOrderDateKey(order) === formatDateKey(new Date()));
    const totalKg = orders.flatMap((order) => order.items || []).reduce((sum, item) => sum + Number(item.weight || 0), 0);
    const averageBill = orders.length ? Math.round(dashboard.totalSales / orders.length) : 0;
    const todayDeliveryChartData = [
      { label: "รับเอง", value: todayOrders.filter((order) => order.deliveryStatus === "pickup").length, color: "#2563EB" },
      { label: "รอจัดส่ง", value: todayOrders.filter((order) => order.deliveryStatus === "pending").length, color: "#F59E0B" },
      { label: "ส่งแล้ว", value: todayOrders.filter((order) => order.deliveryStatus === "delivered").length, color: "#16A34A" },
    ];
    const salesHeatmapData = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (11 - index));
      const matching = orders.filter((order) => { const [year, month] = getOrderDateKey(order).split("-").map(Number); return year === date.getFullYear() && month === date.getMonth() + 1; });
      return { key: formatDateKey(date), label: date.toLocaleDateString("th-TH", { month: "short" }), total: matching.reduce((sum, order) => sum + Number(order.total || 0), 0), count: matching.length };
    });
    const topCustomerData = Object.values(orders.reduce((summary, order) => {
      const key = order.customerName || "-"; const current = summary[key] || { label: key, value: 0, count: 0, kg: 0 };
      summary[key] = { ...current, value: current.value + Number(order.total || 0), count: current.count + 1, kg: current.kg + (order.items || []).reduce((sum, item) => sum + Number(item.weight || 0), 0) };
      return summary;
    }, {})).sort((a, b) => b.value - a.value).slice(0, 8);
    return {
      dashboard, sellerSalesData, paymentChartData, deliveryChartData, hourlySalesData,
      productSalesData, totalKg, averageBill, todayDeliveryChartData,
      unpaidOrders: orders.filter((order) => order.paymentStatus === "unpaid").slice(0, 8),
      pendingDeliveryOrders: todayOrders.filter((order) => order.deliveryStatus === "pending").slice(0, 6),
      salesTrendData: buildDashboardTrendData(range, orders), salesHeatmapData, topCustomerData,
    };
  }, [orders, products, sellers, range]);
}
