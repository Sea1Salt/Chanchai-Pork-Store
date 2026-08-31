const MAX_CANVAS_PIXELS = 18_000_000;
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
    const paper = rootElement.querySelector(".receipt-paper");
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
    const scale = Math.max(1, Math.min(2, Math.sqrt(MAX_CANVAS_PIXELS / (width * height))));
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
    let imageData;
    try { imageData = canvas.toDataURL("image/png"); } catch (error) { throw pdfError("PDF-05", error?.message || "Canvas ถูก browser ปฏิเสธการแปลงเป็นรูป", error); }
    if (!imageData.startsWith("data:image/png")) throw pdfError("PDF-05", "ข้อมูลรูปภาพใบเสร็จไม่ถูกต้อง");
    stage = "PDF-06";
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imageHeight = (canvas.height * pageWidth) / canvas.width;
    const pages = Math.max(1, Math.ceil((imageHeight - PAGE_OVERFLOW_TOLERANCE_MM) / pageHeight));
    for (let index = 0; index < pages; index += 1) {
      if (index > 0) pdf.addPage("a4", "portrait");
      pdf.addImage(imageData, "PNG", 0, -(pageHeight * index), pageWidth, imageHeight, "receipt-image", "FAST");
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
