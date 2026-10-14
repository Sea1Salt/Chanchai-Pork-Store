import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  LockKeyhole,
  PiggyBank,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const EASE_OUT = [0.22, 1, 0.36, 1];
const FADE_UP = {
  hidden: { opacity: 0, y: 22 },
  visible: (index) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: 0.1 + index * 0.12,
      duration: 0.58,
      ease: EASE_OUT,
    },
  }),
};
const BRAND_QUOTES = [
  "ร้านหมูชาญชัยคัดสรรเนื้อหมูคุณภาพ สดใหม่จากแหล่งที่ไว้ใจได้\nเพื่อมาตรฐานที่มั่นใจได้ในทุกวัน",
  "ความสดใหม่ที่สัมผัสได้ เริ่มจากแหล่งผลิตที่ดี และการดูแลทุกขั้นตอนก่อนถึงมือคุณ",
  "ทุกชิ้นผ่านการคัดเลือกด้วยความใส่ใจ เพื่อให้คุณภาพและรสชาติสม่ำเสมอ",
  "จากร้านหมูชาญชัยถึงครัวของคุณ เราส่งต่อคุณภาพ ความสะอาด และความมั่นใจ",
];

function getSellerInitials(name) {
  const words = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "—";
  return words
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
}

export default function LoginPage({
  heroSlides = [],
  sellers = [],
  selectedSeller,
  onSellerSelect,
  pin,
  onPinChange,
  loginError,
  onLogin,
  loginBusy,
  activeSeller,
  syncStatus,
}) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeQuote, setActiveQuote] = useState(0);
  const [slideshowPaused, setSlideshowPaused] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const pinRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const slides = useMemo(
    () => heroSlides.filter((slide) => slide?.src),
    [heroSlides]
  );
  const currentSlide = slides[activeSlide % Math.max(slides.length, 1)];
  const currentQuote = BRAND_QUOTES[activeQuote];
  const selectedSellerRecord =
    activeSeller ||
    sellers.find((seller) => seller.id === selectedSeller) ||
    null;

  useEffect(() => {
    if (activeSlide < slides.length) return;
    setActiveSlide(0);
  }, [activeSlide, slides.length]);

  useEffect(() => {
    if (shouldReduceMotion || slideshowPaused || slides.length < 2) return undefined;
    const intervalId = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5200);
    return () => window.clearInterval(intervalId);
  }, [shouldReduceMotion, slideshowPaused, slides.length]);

  useEffect(() => {
    if (shouldReduceMotion) return undefined;
    const intervalId = window.setInterval(() => {
      setActiveQuote((current) => (current + 1) % BRAND_QUOTES.length);
    }, 6100);
    return () => window.clearInterval(intervalId);
  }, [shouldReduceMotion]);

  useEffect(() => {
    if (!slides.length) return undefined;
    const nextSlide = slides[(activeSlide + 1) % slides.length];
    if (!nextSlide || nextSlide.src === currentSlide?.src) return undefined;
    const image = new window.Image();
    image.src = nextSlide.src;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [activeSlide, currentSlide?.src, slides]);

  useEffect(() => {
    if (!loginError) return;
    setShakeKey((current) => current + 1);
    window.requestAnimationFrame(() => pinRef.current?.focus());
  }, [loginError]);

  const backendSyncTitle = syncStatus?.loading
    ? "กำลังเชื่อมต่อระบบข้อมูล"
    : syncStatus?.error
      ? `เชื่อมต่อระบบข้อมูลไม่สำเร็จ: ${syncStatus.error}`
      : `เชื่อมต่อระบบข้อมูลแล้ว${syncStatus?.lastSyncedAt ? ` · ${syncStatus.lastSyncedAt}` : ""}`;
  const backendSyncClassName = syncStatus?.loading
    ? "border-amber-200 bg-amber-50 text-amber-700"
    : syncStatus?.error
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-green-200 bg-green-50 text-green-700";
  const backendSyncDotClassName = syncStatus?.loading
    ? "bg-amber-500"
    : syncStatus?.error
      ? "bg-red-500"
      : "bg-green-500";
  const canSubmit =
    Boolean(selectedSellerRecord?.id) &&
    /^\d{4,12}$/.test(String(pin || "")) &&
    !loginBusy;

  function submitLogin(event) {
    event.preventDefault();
    if (!canSubmit) {
      if (!loginBusy) pinRef.current?.focus();
      return;
    }
    onLogin();
  }

  function handlePinKeyDown(event) {
    if (event.key !== "Escape") return;
    onPinChange("");
    pinRef.current?.focus();
  }

  return (
    <main className="relative min-h-[100dvh] overflow-x-hidden bg-[#FBFAF8] text-[#2A1718]">
      <div className="login-hero-grid pointer-events-none absolute inset-0 opacity-60" />
      <motion.div
        className="pointer-events-none absolute -left-32 top-[38%] h-80 w-80 rounded-full border-[52px] border-[#7A2027]/[0.035]"
        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.6 }}
        animate={
          shouldReduceMotion
            ? { opacity: 1, scale: 1, x: 0, y: 0 }
            : {
                opacity: [0.4, 0.68, 0.4],
                scale: [1, 1.06, 1],
                x: [0, 14, 0],
                y: [0, -10, 0],
              }
        }
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { duration: 12, repeat: Infinity, ease: "easeInOut" }
        }
      />

      <motion.header
        className="relative z-30 border-b border-[#7A2027]/[0.08] bg-white/90 backdrop-blur-xl"
        initial={shouldReduceMotion ? false : { opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.5, ease: EASE_OUT }}
      >
        <div className="mx-auto flex max-w-[1240px] items-center justify-between px-3 py-2 sm:px-7 sm:py-3">
          <motion.div
            className="flex items-center gap-2 sm:gap-2.5"
            initial={shouldReduceMotion ? false : { opacity: 0, x: -14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: shouldReduceMotion ? 0 : 0.12, duration: shouldReduceMotion ? 0 : 0.45, ease: EASE_OUT }}
          >
            <img
              src="/chanchai-pork-logo.png"
              alt="โลโก้ร้านหมูชาญชัย"
              className="h-8 w-8 rounded-full object-cover shadow-sm sm:h-10 sm:w-10"
            />
            <span>
              <span className="block text-xs font-black leading-none tracking-[-0.02em] sm:text-sm">
                ร้านหมูชาญชัย
              </span>
              <span className="mt-0.5 block text-[6px] font-bold uppercase tracking-[0.18em] text-[#7A2027]/60 sm:text-[8px]">
                Chanchai Pork Store
              </span>
            </span>
          </motion.div>
          <motion.button
            type="button"
            onClick={() =>
              document.getElementById("seller-login")?.scrollIntoView({
                behavior: shouldReduceMotion ? "auto" : "smooth",
                block: "center",
              })
            }
            className="flex h-8 items-center gap-1.5 rounded-full bg-[#7A2027] px-3 text-[9px] font-black text-white shadow-sm transition-colors hover:bg-[#641A20] sm:h-9 sm:px-3.5 sm:text-[11px]"
            whileHover={shouldReduceMotion ? undefined : { y: -2, boxShadow: "0 9px 24px rgba(122,32,39,0.2)" }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
          >
            <LockKeyhole size={14} />
            Seller Login
          </motion.button>
        </div>
      </motion.header>

      <section className="relative z-10 mx-auto grid w-full max-w-[1240px] items-center gap-3 px-3 pb-3 pt-3 sm:gap-6 sm:px-7 sm:pb-8 sm:pt-6 lg:min-h-[calc(100dvh-65px)] lg:grid-cols-[minmax(0,1fr)_550px] lg:gap-8 lg:py-8">
        <div className="max-w-[600px]">
          <motion.div
            variants={FADE_UP}
            custom={0}
            initial={shouldReduceMotion ? false : "hidden"}
            animate="visible"
            className="mb-2.5 inline-flex items-center gap-1.5 text-[7px] font-black uppercase tracking-[0.18em] text-[#7A2027] sm:mb-4 sm:text-[10px]"
          >
            <motion.span
              className="h-[2px] bg-[#7A2027]"
              initial={shouldReduceMotion ? false : { width: 0 }}
              animate={{ width: 28 }}
              transition={{ delay: shouldReduceMotion ? 0 : 0.24, duration: shouldReduceMotion ? 0 : 0.5, ease: EASE_OUT }}
            />
            <motion.span
              className="h-1 w-1 rounded-full bg-[#7A2027]"
              animate={shouldReduceMotion ? undefined : { scale: [0.85, 1.35, 0.85], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            />
            Chanchai quality selection
          </motion.div>

          <h1 className="max-w-[610px] text-[2.35rem] font-black leading-[0.9] tracking-[-0.05em] sm:text-[clamp(3rem,6.4vw,5.8rem)] sm:leading-[0.88]">
            <span className="block overflow-hidden pb-0.5">
              <motion.span
                className="block"
                initial={shouldReduceMotion ? false : { y: "110%" }}
                animate={{ y: 0 }}
                transition={{ delay: shouldReduceMotion ? 0 : 0.16, duration: shouldReduceMotion ? 0 : 0.72, ease: EASE_OUT }}
              >
                Quality
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-1 text-[#7A2027]">
              <motion.span
                className="block"
                initial={shouldReduceMotion ? false : { y: "110%" }}
                animate={{ y: 0 }}
                transition={{ delay: shouldReduceMotion ? 0 : 0.28, duration: shouldReduceMotion ? 0 : 0.72, ease: EASE_OUT }}
              >
                Pork.
              </motion.span>
            </span>
            <span className="block overflow-hidden text-[0.52em] leading-[1.02] tracking-[-0.035em]">
              <motion.span
                className="block"
                initial={shouldReduceMotion ? false : { y: "110%" }}
                animate={{ y: 0 }}
                transition={{ delay: shouldReduceMotion ? 0 : 0.4, duration: shouldReduceMotion ? 0 : 0.72, ease: EASE_OUT }}
              >
                Made Remarkable.
              </motion.span>
            </span>
          </h1>

          <motion.div
            variants={FADE_UP}
            custom={3}
            initial={shouldReduceMotion ? false : "hidden"}
            animate="visible"
            className="relative mt-3 hidden max-w-[520px] overflow-hidden sm:block"
          >
            <AnimatePresence initial={false} mode="wait">
              <motion.blockquote
                key={currentQuote}
                initial={shouldReduceMotion ? false : { opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.5, ease: EASE_OUT }}
                className="whitespace-pre-line text-sm font-medium leading-7 text-[#2A1718]/60"
              >
                {currentQuote}
              </motion.blockquote>
            </AnimatePresence>
            <div className="mt-1.5 flex items-center gap-1.5" aria-hidden="true">
              {BRAND_QUOTES.map((quote, index) => (
                <motion.span
                  key={quote}
                  className={`block h-1 rounded-full ${activeQuote === index ? "bg-[#7A2027]" : "bg-[#7A2027]/18"}`}
                  animate={{ width: activeQuote === index ? 16 : 5 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: EASE_OUT }}
                />
              ))}
            </div>
          </motion.div>
        </div>

        <div className="relative mx-auto w-full max-w-[550px] pb-1 lg:h-[590px]">
          <motion.div
            className="absolute right-0 top-3 h-[218px] w-[91%] rounded-[28px] bg-[#7A2027] sm:top-5 sm:h-[390px] sm:rounded-[38px] lg:top-0 lg:h-[455px] lg:w-[490px] lg:rounded-[48px]"
            initial={shouldReduceMotion ? false : { opacity: 0, x: 52, scale: 0.92 }}
            animate={
              shouldReduceMotion
                ? { opacity: 1, x: 0, scale: 1, y: 0 }
                : { opacity: 1, x: 0, scale: 1, y: [0, -5, 0] }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : {
                    opacity: { delay: 0.08, duration: 0.82, ease: EASE_OUT },
                    x: { delay: 0.08, duration: 0.82, ease: EASE_OUT },
                    scale: { delay: 0.08, duration: 0.82, ease: EASE_OUT },
                    y: { delay: 1, duration: 7, repeat: Infinity, ease: "easeInOut" },
                  }
            }
          />

          <motion.div
            className="relative ml-auto mr-2 h-[228px] w-[87%] sm:mr-3 sm:h-[405px] sm:w-[92%] lg:absolute lg:right-4 lg:top-4 lg:h-[450px] lg:w-[485px]"
            initial={shouldReduceMotion ? false : { opacity: 0, x: 38, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ delay: shouldReduceMotion ? 0 : 0.14, duration: shouldReduceMotion ? 0 : 0.76, ease: EASE_OUT }}
            onMouseEnter={() => setSlideshowPaused(true)}
            onMouseLeave={() => setSlideshowPaused(false)}
            onFocusCapture={() => setSlideshowPaused(true)}
            onBlurCapture={() => setSlideshowPaused(false)}
            style={{ perspective: 1200 }}
          >
            {slides.map((slide, index) => {
              const depth = (index - activeSlide + slides.length) % slides.length;
              const positions = [
                { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 },
                { x: 10, y: 11, scale: 0.97, rotate: 1, opacity: 0.94 },
                { x: 19, y: 21, scale: 0.94, rotate: 1.8, opacity: 0.76 },
              ];
              const position = positions[depth] || {
                x: 25,
                y: 28,
                scale: 0.92,
                rotate: 2.4,
                opacity: 0,
              };
              const active = depth === 0;
              return (
                <motion.figure
                  key={slide.src}
                  className="absolute inset-0 overflow-hidden rounded-[25px] border-4 border-white bg-[#F0DDDD] shadow-[0_18px_40px_rgba(92,18,26,0.2)] sm:rounded-[38px] sm:border-[6px]"
                  style={{
                    zIndex: 30 - depth,
                    transformOrigin: "center center",
                    pointerEvents: active ? "auto" : "none",
                  }}
                  initial={false}
                  animate={position}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.68, ease: EASE_OUT }}
                  aria-hidden={!active}
                >
                  <img
                    src={slide.src}
                    alt={active ? slide.alt || "เนื้อหมูสดคัดคุณภาพ" : ""}
                    className="h-full w-full object-cover"
                    style={{ objectPosition: slide.position || "center" }}
                    decoding="async"
                    loading={depth <= 1 ? "eager" : "lazy"}
                    fetchpriority={active && activeSlide === 0 ? "high" : "auto"}
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_48%,rgba(77,16,23,0.35)_100%)]" />
                </motion.figure>
              );
            })}

            {slides.length > 1 && (
              <div className="absolute left-3 top-3 z-40 flex items-center gap-1.5 rounded-full border border-white/50 bg-white/90 px-2 py-1 text-[#7A2027] shadow-md backdrop-blur sm:left-4 sm:top-4 sm:px-3 sm:py-1.5">
                <div className="flex items-center gap-1" role="group" aria-label="เลือกภาพสินค้า">
                  {slides.map((slide, index) => (
                    <button
                      key={slide.src}
                      type="button"
                      onClick={() => setActiveSlide(index)}
                      className="flex h-4 items-center"
                      aria-label={`แสดงภาพที่ ${index + 1}`}
                      aria-pressed={activeSlide === index}
                    >
                      <motion.span
                        className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                          activeSlide === index ? "bg-[#7A2027]" : "bg-[#7A2027]/25"
                        }`}
                        animate={{ width: activeSlide === index ? 18 : 6 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: EASE_OUT }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          <motion.div
            className="absolute right-0 top-0 z-20 flex h-[58px] w-[58px] items-center justify-center rounded-full border border-white/80 bg-white/95 text-[#7A2027] shadow-lg sm:-right-2 sm:-top-2 sm:h-20 sm:w-20"
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.45, rotate: -30 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ delay: shouldReduceMotion ? 0 : 0.64, duration: shouldReduceMotion ? 0 : 0.58, ease: EASE_OUT }}
          >
            <motion.div
              className="absolute inset-1 rounded-full border border-dashed border-[#7A2027]/35 sm:inset-2"
              animate={shouldReduceMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
            />
            <div className="relative text-center">
              <motion.div
                animate={shouldReduceMotion ? undefined : { scale: [1, 1.16, 1], opacity: [0.75, 1, 0.75] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
              >
                <PiggyBank className="mx-auto h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </motion.div>
              <span className="block text-[6px] font-black uppercase tracking-[0.1em] sm:text-[8px]">
                Quality
              </span>
              <span className="block text-[5px] font-bold uppercase tracking-[0.07em] opacity-55 sm:text-[7px]">
                Every day
              </span>
            </div>
          </motion.div>

          <motion.form
            id="seller-login"
            onSubmit={submitLogin}
            className="relative z-30 mx-auto -mt-[82px] w-[calc(100%-32px)] max-w-[390px] overflow-hidden rounded-[20px] border border-[#7A2027]/10 bg-white shadow-[0_18px_46px_rgba(83,20,27,0.2)] sm:-mt-[70px] sm:w-[calc(100%-24px)] sm:rounded-[25px] lg:absolute lg:bottom-0 lg:left-0 lg:mt-0 lg:w-[390px]"
            aria-labelledby="seller-login-title"
            initial={shouldReduceMotion ? false : { opacity: 0, x: 34, y: 14 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ delay: shouldReduceMotion ? 0 : 0.52, duration: shouldReduceMotion ? 0 : 0.68, ease: EASE_OUT }}
          >
            <div className="relative overflow-hidden border-b border-[#7A2027]/10 bg-[#FBF2F2] px-3 py-2 sm:px-4 sm:py-3">
              <motion.div
                className="absolute -right-14 -top-24 h-40 w-40 rounded-full bg-[#7A2027]"
                initial={shouldReduceMotion ? false : { scale: 0.35, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: shouldReduceMotion ? 0 : 0.68, duration: shouldReduceMotion ? 0 : 0.66, ease: EASE_OUT }}
              />
              <div className="relative flex items-center justify-between">
                <div>
                  <div className="mb-0.5 flex items-center gap-1.5">
                    <motion.span
                      className="h-1.5 w-1.5 rounded-full bg-[#7A2027]"
                      animate={shouldReduceMotion ? undefined : { scale: [0.85, 1.3, 0.85], opacity: [0.55, 1, 0.55] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <p className="text-[7px] font-black uppercase tracking-[0.16em] text-[#7A2027]/65 sm:text-[9px]">
                      Chanchai access
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <h2 id="seller-login-title" className="text-sm font-black leading-tight tracking-[-0.03em] sm:text-lg">
                      Seller Login
                    </h2>
                    {syncStatus?.enabled && (
                      <motion.span
                        className={`inline-flex h-[18px] items-center gap-1 rounded-full border px-1.5 text-[7px] font-black leading-none shadow-sm ${backendSyncClassName}`}
                        title={backendSyncTitle}
                        aria-label={backendSyncTitle}
                        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: shouldReduceMotion ? 0 : 0.78, duration: shouldReduceMotion ? 0 : 0.32, ease: EASE_OUT }}
                      >
                        <motion.span
                          className={`h-1.5 w-1.5 rounded-full ${backendSyncDotClassName}`}
                          animate={syncStatus?.loading && !shouldReduceMotion ? { opacity: [0.35, 1, 0.35] } : undefined}
                          transition={{ duration: 1.15, repeat: Infinity, ease: "easeInOut" }}
                        />
                        ข้อมูล
                      </motion.span>
                    )}
                  </div>
                </div>
                <motion.div
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#7A2027] shadow-md sm:h-9 sm:w-9"
                  initial={shouldReduceMotion ? false : { rotate: -24, scale: 0 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ delay: shouldReduceMotion ? 0 : 0.8, duration: shouldReduceMotion ? 0 : 0.46, ease: EASE_OUT }}
                >
                  <LockKeyhole size={15} strokeWidth={2.3} />
                </motion.div>
              </div>
            </div>

            <div className="px-3 pb-2.5 pt-2 sm:px-4 sm:pb-4 sm:pt-3">
              <p className="mb-1 text-[8px] font-semibold text-[#2A1718]/55 sm:mb-1.5 sm:text-[11px]">
                เลือกโปรไฟล์ผู้ขาย
              </p>

              {sellers.length ? (
                <div
                  className="grid max-h-32 grid-cols-[repeat(auto-fit,minmax(72px,72px))] justify-center gap-1.5 overflow-y-auto pr-0.5 sm:max-h-36 sm:grid-cols-[repeat(auto-fit,minmax(82px,82px))]"
                  role="radiogroup"
                  aria-label="เลือกผู้ขาย"
                >
                  {sellers.map((seller) => {
                    const active = selectedSeller === seller.id;
                    return (
                      <motion.button
                        key={seller.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onSellerSelect(seller.id)}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                        className={`relative isolate aspect-square w-full min-w-0 overflow-hidden rounded-xl border px-1.5 py-1 text-center transition-colors duration-150 sm:rounded-[14px] sm:px-2 sm:py-2 ${
                          active
                            ? "border-[#7A2027] text-white"
                            : "border-[#7A2027]/10 bg-[#FFFAFA] hover:border-[#7A2027]/35"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="seller-active-background"
                            className="absolute inset-0 -z-10 bg-[#7A2027]"
                            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: EASE_OUT }}
                          />
                        )}
                        <motion.span
                          className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[8px] font-black transition-transform duration-150 sm:h-7 sm:w-7 sm:text-[10px] ${
                            active
                              ? "scale-100 bg-white/15"
                              : "scale-[0.96] bg-[#7A2027]/[0.07]"
                          }`}
                          animate={shouldReduceMotion ? undefined : { scale: active ? 1 : 0.96 }}
                          transition={{ duration: 0.16, ease: EASE_OUT }}
                        >
                          {getSellerInitials(seller.name)}
                        </motion.span>
                        <span className="mt-0.5 block truncate text-[8px] font-black sm:text-[10px]">
                          {seller.name}
                        </span>
                        <span className={`block truncate text-[6px] sm:text-[8px] ${active ? "text-white/65" : "text-[#2A1718]/40"}`}>
                          {seller.role || "Seller"}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#7A2027]/20 bg-[#FFFAFA] px-3 py-4 text-center text-xs font-semibold text-[#7A2027]/70">
                  {syncStatus?.loading ? "กำลังโหลดโปรไฟล์ผู้ขาย..." : "ไม่พบโปรไฟล์ผู้ขายที่ใช้งานได้"}
                </div>
              )}

              <div className="mt-2 sm:mt-3">
                <label htmlFor="seller-pin" className="text-[9px] font-black sm:text-[11px]">
                  รหัส PIN
                </label>
                <motion.div
                  key={shakeKey}
                  animate={
                    loginError && !shouldReduceMotion
                      ? { x: [0, -5, 5, -3, 3, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: shouldReduceMotion ? 0 : 0.32, ease: "easeInOut" }}
                  className={`mt-1 flex h-9 items-center rounded-xl border bg-[#FFFAFA] px-3 transition-colors duration-150 sm:h-10 sm:rounded-[14px] sm:px-3.5 ${
                    loginError
                      ? "border-[#B34438] ring-2 ring-[#B34438]/10"
                      : "border-[#7A2027]/10 focus-within:border-[#7A2027] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#7A2027]/10"
                  }`}
                >
                  <LockKeyhole size={15} className="mr-2.5 shrink-0 text-[#7A2027]/45 sm:mr-3" />
                  <input
                    ref={pinRef}
                    id="seller-pin"
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="current-password"
                    value={pin}
                    maxLength={12}
                    onKeyDown={handlePinKeyDown}
                    onChange={(event) => onPinChange(event.target.value.replace(/\D/g, ""))}
                    placeholder="••••"
                    className="w-full bg-transparent text-xs font-bold tracking-[0.35em] outline-none placeholder:tracking-[0.22em] placeholder:text-[#2A1718]/25 sm:text-[13px]"
                    aria-invalid={Boolean(loginError)}
                    aria-describedby="login-status"
                  />
                </motion.div>
                <div
                  id="login-status"
                  role={loginError ? "alert" : "status"}
                  aria-live={loginError ? "assertive" : "polite"}
                  className="mt-1 min-h-3.5 text-[9px] font-semibold sm:text-[10px]"
                >
                  {loginError && (
                    <motion.span
                      className="inline-block text-[#A6332A]"
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
                    >
                      {loginError}
                    </motion.span>
                  )}
                  {!loginError && loginBusy && (
                    <span className="text-[#7A2027]/65">กำลังตรวจสอบสิทธิ์ผู้ขาย...</span>
                  )}
                </div>
              </div>

              <motion.button
                type="submit"
                disabled={!canSubmit}
                aria-busy={loginBusy}
                className="mt-1 flex h-9 w-full items-center justify-between rounded-full bg-[#7A2027] px-4 text-[9px] font-black text-white shadow-[0_7px_18px_rgba(122,32,39,0.24)] transition-[background-color,opacity,transform] duration-150 hover:bg-[#641A20] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 sm:h-10 sm:px-4 sm:text-xs"
                whileHover={canSubmit && !shouldReduceMotion ? { scale: 1.012, filter: "brightness(1.06)" } : undefined}
                whileTap={canSubmit && !shouldReduceMotion ? { scale: 0.97 } : undefined}
              >
                <span>
                  {loginBusy
                    ? "กำลังเข้าสู่ระบบ..."
                    : selectedSellerRecord
                      ? `เข้าใช้งานในชื่อ ${selectedSellerRecord.name}`
                      : "เลือกผู้ขายเพื่อเข้าใช้งาน"}
                </span>
                {loginBusy ? (
                  <motion.span
                    className="h-4 w-4 rounded-full border-2 border-white/35 border-t-white"
                    animate={shouldReduceMotion ? undefined : { rotate: 360 }}
                    transition={{ duration: 0.7, repeat: Infinity, ease: "linear" }}
                  />
                ) : (
                  <motion.span
                    animate={canSubmit && !shouldReduceMotion ? { x: [0, 2, 0] } : { x: 0 }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <ArrowRight size={16} />
                  </motion.span>
                )}
              </motion.button>

              <div className="mt-2 flex items-center justify-center gap-1 text-[7px] font-semibold text-[#2A1718]/40 sm:mt-2.5 sm:text-[9px]">
                <ShieldCheck size={12} />
                <span>ยืนยันตัวตนผ่านการเชื่อมต่อที่ปลอดภัย</span>
              </div>
            </div>
          </motion.form>
        </div>
      </section>

      <motion.footer
        className="relative z-10 mx-auto flex max-w-[1240px] items-center justify-between px-3 pb-2.5 text-[6px] font-bold uppercase tracking-[0.12em] text-[#7A2027]/35 sm:px-7 sm:pb-4 sm:text-[8px]"
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: shouldReduceMotion ? 0 : 0.9, duration: shouldReduceMotion ? 0 : 0.5 }}
      >
        <span>Bangkok · Thailand</span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles size={11} /> Chanchai Pork Store 2026
        </span>
      </motion.footer>
    </main>
  );
}
