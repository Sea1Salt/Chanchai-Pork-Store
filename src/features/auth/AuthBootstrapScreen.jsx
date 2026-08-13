import { Button } from "@/components/ui/button";

export default function AuthBootstrapScreen({ error = "", message = "กำลังตรวจสอบ Session...", onRetry }) {
  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FBFAF8] px-5 text-[#2A1718]">
    <div className="pointer-events-none absolute inset-0" aria-hidden="true"><div className="login-hero-grid absolute inset-0 opacity-60" /><div className="absolute -left-32 top-[38%] h-80 w-80 rounded-full border-[52px] border-[#7A2027]/[0.035]" /></div>
    <section className="relative z-10 w-full max-w-sm rounded-3xl border border-[#7A2027]/10 bg-white/95 p-7 text-center shadow-[0_20px_60px_rgba(83,20,27,0.12)] backdrop-blur">
      <img src="/chanchai-pork-logo.png" alt="โลโก้ร้านหมูชาญชัย" className="mx-auto h-16 w-16 rounded-full border-2 border-[#2A1718] object-cover shadow-sm" />
      <h1 className="mt-4 text-xl font-black">PORKKY STORE POS</h1>
      {error ? <><p className="mt-2 text-sm font-bold text-[#B94A43]">เชื่อมต่อระบบไม่สำเร็จ</p><p className="mt-1 text-xs text-[#777]">{error}</p><Button type="button" onClick={onRetry} className="mt-5 h-11 w-full rounded-xl bg-[#96342F] font-black hover:bg-[#742622]">ลองใหม่</Button></> : <><div className="mx-auto mt-5 h-8 w-8 animate-spin rounded-full border-4 border-[#EFD4D1] border-t-[#96342F]" /><p className="mt-3 text-sm font-bold text-[#777]">{message}</p></>}
    </section>
  </main>;
}
