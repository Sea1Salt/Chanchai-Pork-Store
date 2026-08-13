const STYLES = {
  paid: "bg-[#ECFDF5] text-[#16A34A]", unpaid: "bg-[#F8ECEB] text-[#B94A43]",
  pickup: "bg-[#EFF6FF] text-[#3B82F6]", pending: "bg-[#FFFBEB] text-[#F59E0B]",
  delivered: "bg-[#ECFDF5] text-[#16A34A]", completed: "bg-[#ECFDF5] text-[#16A34A]",
  active: "bg-[#FFFBEB] text-[#F59E0B]", cancelled: "bg-[#F3F4F6] text-[#6B7280]",
};
const LABELS = { paid: "จ่ายแล้ว", unpaid: "ยังไม่จ่าย", pickup: "รับเอง", pending: "รอจัดส่ง", delivered: "ส่งแล้ว", completed: "สำเร็จแล้ว", active: "ต้องดำเนินการ", cancelled: "ยกเลิก" };

export function StatusBadge({ value, compact = false }) {
  return <span className={`inline-flex rounded-full ${compact ? "px-2 py-0.5 text-[9px] lg:px-3 lg:py-1 lg:text-xs" : "px-2.5 py-0.5 text-[10px] lg:px-3 lg:py-1 lg:text-xs"} font-extrabold ${STYLES[value] || "bg-gray-100 text-gray-600"}`}>{LABELS[value] || value}</span>;
}

export function isOrderSynced(order) {
  return !order.sheetSyncStatus || order.sheetSyncStatus === "synced";
}

export function OrderSyncBadge({ order }) {
  if (isOrderSynced(order)) return null;
  const failed = order.sheetSyncStatus === "failed";
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[9px] font-extrabold lg:px-3 lg:py-1 lg:text-xs ${failed ? "bg-[#F8ECEB] text-[#B94A43]" : "bg-[#EFF6FF] text-[#2563EB]"}`}>{failed ? "ซิงก์ไม่สำเร็จ" : "กำลังซิงก์..."}</span>;
}
