const MAX_CANVAS_PIXELS = 18_000_000;
const MAX_CANVAS_SIDE = 16_000;
const PAGE_OVERFLOW_TOLERANCE_MM = 1;
const STAGE_MESSAGES = {
  "PDF-01": "ข้อมูลบิลไม่พร้อม",
  "PDF-02": "ไม่พบพื้นที่บิลสำหรับสร้าง PDF",
  "PDF-03": "ฟอนต์หรือรูปภาพในบิลยังไม่พร้อม",
  "PDF-04": "จับภาพบิลไม่สำเร็จ",
  "PDF-05": "แปลงภาพบิลไม่สำเร็จ",
  "PDF-06": "สร้างหรือดาวน์โหลดไฟล์ PDF ไม่สำเร็จ",
};

function nextPaint() {
  return new Promise((resolve) => window.requestAnimationFrame(resolve));
}

function pdfError(code, message, cause) {
  const error = new Error(message || STAGE_MESSAGES[code] || "สร้าง PDF ไม่สำเร็จ");
  error.pdfCode = code;
  if (cause) error.cause = cause;
  return error;
}

function formatError(error, fallbackCode) {
  const code = error?.pdfCode || fallbackCode || "PDF-06";
  let message = error?.message || "";
  if (!message && typeof error === "string") message = error;
  if (!message && error != null) {
    try { message = JSON.stringify(error); } catch { message = String(error); }
  }
  return `[${code}] ${message || STAGE_MESSAGES[code] || "สร้าง PDF ไม่สำเร็จ"}`;
}

async function waitForFonts(timeoutMs = 5000) {
  if (!document.fonts?.ready) return true;
  let timedOut = false;
  await Promise.race([
    document.fonts.ready,
    new Promise((resolve) => window.setTimeout(() => { timedOut = true; resolve(); }, timeoutMs)),
  ]);
  return !timedOut;
}

async function waitForImages(root) {
  await Promise.all(Array.from(root.querySelectorAll("img")).map(async (image) => {
    if (image.complete && image.naturalWidth > 0) return;
    if (typeof image.decode === "function") {
      try { await image.decode(); return; } catch { /* wait for browser events below */ }
    }
    await new Promise((resolve) => {
      image.addEventListener("load", resolve, { once: true });
      image.addEventListener("error", resolve, { once: true });
    });
  }));
}

function fileName(documentId) {
  const safe = String(documentId || "receipt").trim().replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-").replace(/\.+$/g, "");
  return `${safe || "receipt"}.pdf`;
}

export function getReceiptPdfDocumentId(receipt = {}) {
  return String(receipt.orderId || receipt.mergedBillId || receipt.receiptId || "").trim();
}

export function getReceiptPdfFileName(receipt = {}) {
  return fileName(getReceiptPdfDocumentId(receipt));
}

// Thermal PDFs retain the printer's 76 mm width and grow with the receipt.
// Extremely long rolls are split at content boundaries, never halfway through an item.
export function getReceiptPdfPages({ widthPx, heightPx, roll = false, breakpoints = [] }) {
  if (!(widthPx > 0) || !(heightPx > 0) || !Number.isFinite(widthPx + heightPx)) throw new Error("Invalid receipt dimensions");
  const widthMm = roll ? 76 : 210;
  const maxHeightMm = roll ? 1500 : 297;
  const pixelsPerMm = widthPx / widthMm;
  const pagePixels = Math.max(1, Math.floor(maxHeightMm * pixelsPerMm));
  const pages = [];
  for (let startPx = 0; startPx < heightPx;) {
    let endPx = Math.min(heightPx, startPx + pagePixels);
    if (roll && endPx < heightPx) {
      const candidates = breakpoints.filter((point) => point > startPx && point <= endPx);
      if (candidates.length) endPx = Math.max(...candidates);
    }
    if (!roll && heightPx - endPx <= PAGE_OVERFLOW_TOLERANCE_MM * pixelsPerMm) endPx = heightPx;
    const height = endPx - startPx;
    pages.push({ startPx, heightPx: height, widthMm, heightMm: roll ? Math.max(widthMm, height / pixelsPerMm) : maxHeightMm });
    startPx = endPx;
  }
  return pages;
}

function download(blob, name) {
  if (!(blob instanceof Blob) || blob.size === 0) throw pdfError("PDF-06", "ไฟล์ PDF ที่สร้างได้ไม่มีข้อมูล");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function exportReceiptElementPdf({ receipt, rootElement }) {
  let stage = "PDF-01";
  let documentId = "";
  try {
    documentId = getReceiptPdfDocumentId(receipt);
    if (!receipt || !documentId) throw pdfError("PDF-01", "ข้อมูลเลขบิลไม่ครบ");
    await nextPaint();
    await nextPaint();
    stage = "PDF-02";
    if (!rootElement) throw pdfError("PDF-02");
    rootElement.dataset.pdfCapturing = "true";
    await nextPaint();
    const paper = rootElement.querySelector(".receipt-roll-paper, .receipt-paper");
    if (!paper) throw pdfError("PDF-02", "ไม่พบเนื้อหาใบเสร็จในพื้นที่สร้าง PDF");
    stage = "PDF-03";
    if (!(await waitForFonts())) console.warn("[ReceiptPDF][PDF-03] โหลดฟอนต์เกิน 5 วินาที จึงใช้ฟอนต์สำรอง");
    await waitForImages(paper);
    await nextPaint();
    const rect = paper.getBoundingClientRect();
    const width = Math.ceil(Math.max(paper.scrollWidth, rect.width));
    const height = Math.ceil(Math.max(paper.scrollHeight, rect.height));
    const style = window.getComputedStyle(paper);
    if (width < 1 || height < 1 || style.display === "none" || style.visibility === "hidden") throw pdfError("PDF-02", `พื้นที่บิลไม่พร้อม (${width}x${height}, ${style.display}/${style.visibility})`);
    stage = "PDF-04";
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
    const roll = paper.classList.contains("receipt-roll-paper");
    const scale = Math.min(2, Math.sqrt(MAX_CANVAS_PIXELS / (width * height)), MAX_CANVAS_SIDE / Math.max(width, height));
    const canvas = await html2canvas(paper, {
      backgroundColor: "#ffffff", scale, useCORS: true, allowTaint: false, logging: false,
      width, height,
      windowWidth: Math.max(document.documentElement.clientWidth, width),
      windowHeight: Math.max(document.documentElement.clientHeight, height),
      scrollX: 0, scrollY: -window.scrollY,
      onclone: (documentClone) => {
        const clone = documentClone.querySelector('[data-receipt-pdf-root="true"]');
        if (clone) Object.assign(clone.style, { position: "absolute", left: "0", top: "0", zIndex: "1", visibility: "visible", opacity: "1", transform: "none" });
      },
    });
    if (!canvas.width || !canvas.height) throw pdfError("PDF-04", "Canvas ของใบเสร็จไม่มีข้อมูล");
    stage = "PDF-05";
    const breakpoints = Array.from(paper.querySelectorAll(".receipt-roll-item, .receipt-roll-meta > div, .receipt-roll-summary > div, .receipt-roll-payment > div, .receipt-roll-footer p"))
      .map((element) => Math.ceil((element.getBoundingClientRect().bottom - rect.top) * canvas.height / height));
    const pages = getReceiptPdfPages({ widthPx: canvas.width, heightPx: canvas.height, roll, breakpoints });
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [pages[0].widthMm, pages[0].heightMm], compress: true });
    for (const [index, page] of pages.entries()) {
      stage = "PDF-05";
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = page.heightPx;
      const context = slice.getContext("2d");
      if (!context) throw pdfError("PDF-05", "ไม่สามารถเตรียมหน้า PDF ได้");
      context.drawImage(canvas, 0, page.startPx, canvas.width, page.heightPx, 0, 0, slice.width, slice.height);
      const imageData = slice.toDataURL("image/png");
      if (!imageData.startsWith("data:image/png")) throw pdfError("PDF-05", "ข้อมูลรูปภาพใบเสร็จไม่ถูกต้อง");
      stage = "PDF-06";
      if (index > 0) pdf.addPage([page.widthMm, page.heightMm], "portrait");
      pdf.addImage(imageData, "PNG", 0, 0, page.widthMm, page.heightPx * page.widthMm / canvas.width, `receipt-page-${index}`, "FAST");
    }
    download(pdf.output("blob"), getReceiptPdfFileName(receipt));
  } catch (error) {
    const formatted = formatError(error, stage);
    console.error("[ReceiptPDF]", { stage, message: formatted, error, documentId });
    throw new Error(formatted);
  } finally {
    if (rootElement) delete rootElement.dataset.pdfCapturing;
  }
}
