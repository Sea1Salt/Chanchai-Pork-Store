import { Menu } from "lucide-react";

export default function AppHeader({ authenticated, page, navItems, sellerName, syncStatus, onNavigate, onLogout, onOpenMobileNav }) {
  return <header className="sticky top-0 z-40 border-b border-[#ECECEC] bg-white/95 shadow-sm backdrop-blur">
    <div className="mx-auto flex max-w-7xl items-center justify-between px-2 py-1.5 sm:px-3 sm:py-2 md:px-5 lg:px-8 lg:py-3">
      <button onClick={() => onNavigate(authenticated ? "sell" : "login")} className="flex shrink-0 items-center gap-1.5 text-left sm:gap-3">
        <img src="/chanchai-pork-logo.png" alt="โลโก้ร้านหมูชาญชัย" className="h-7 w-7 rounded-full border border-black object-cover shadow-sm sm:h-9 sm:w-9 sm:border-2 lg:h-12 lg:w-12" />
        <div><h1 className="whitespace-nowrap text-xs font-black leading-tight text-[#96342F] sm:text-sm lg:text-base">ร้านหมูชาญชัย</h1><p className="whitespace-nowrap text-[8px] font-bold uppercase tracking-wide text-[#777] sm:text-[9px] lg:text-[10px]">Porkky Store POS</p></div>
      </button>
      {authenticated && <>
        <nav className="hidden items-center gap-3 text-[10px] font-black uppercase tracking-wide md:flex lg:text-[11px] xl:gap-7">
          {navItems.map((item) => {
            const active = page === item.id || (item.id === "sell" && ["sell", "checkout"].includes(page));
            return <button key={item.id} onClick={() => onNavigate(item.id)} className={active ? "text-[#96342F]" : "text-[#555] hover:text-[#96342F]"}>{item.label}</button>;
          })}
        </nav>
        <div className="hidden items-center gap-2 lg:gap-3 md:flex">
          <div className="rounded-full bg-[#F7F7F7] px-3 py-1.5 text-[10px] font-bold text-[#777] lg:px-4 lg:py-2 lg:text-[11px]">Seller: <span className="text-[#222]">{sellerName}</span></div>
          {syncStatus.enabled && <div className={`max-w-[180px] truncate rounded-full px-3 py-1.5 text-[10px] font-bold lg:max-w-[240px] lg:px-4 lg:py-2 lg:text-[11px] ${syncStatus.error ? "bg-[#F8ECEB] text-[#B94A43]" : "bg-[#ECFDF5] text-[#16A34A]"}`} title={syncStatus.error || (syncStatus.lastSyncedAt ? `อัปเดตล่าสุด ${syncStatus.lastSyncedAt}` : "เชื่อมต่อระบบข้อมูลแล้ว")}>
            {syncStatus.loading ? "ข้อมูล: กำลังอัปเดต" : syncStatus.error ? `ข้อมูล: ${syncStatus.error}` : syncStatus.lastSyncedAt ? `ข้อมูล: ${syncStatus.lastSyncedAt}` : "ข้อมูล: พร้อมใช้งาน"}
          </div>}
          <button onClick={onLogout} className="rounded-full border border-[#E5E5E5] px-3 py-1.5 text-[10px] font-black uppercase text-[#555] hover:border-[#96342F] hover:text-[#96342F] lg:px-4 lg:py-2 lg:text-[11px]">Switch</button>
        </div>
        <button onClick={onOpenMobileNav} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F7] text-[#555] sm:h-9 sm:w-9 md:hidden"><Menu size={18} /></button>
      </>}
    </div>
  </header>;
}
