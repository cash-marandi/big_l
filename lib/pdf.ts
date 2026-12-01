// Server-side PDF generation for quotations & invoices (pdf-lib, pure JS).
// Renders grouped structure + company logo + standard clause sections.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { readFileSync } from "fs";
import path from "path";
import type { QItem } from "@/lib/quoteTemplate";

const PAGE_W = 595.28, PAGE_H = 841.89, M = 40, CONTENT_W = PAGE_W - M * 2, BOTTOM = M + 24;
const MAROON = rgb(0.7, 0.13, 0.13);
const DARK = rgb(0.1, 0.03, 0.03);
const GRAY = rgb(0.45, 0.42, 0.42);
const LIGHT = rgb(0.96, 0.92, 0.92);
const LINE = rgb(0.85, 0.82, 0.82);
const GREEN = rgb(0.13, 0.5, 0.2);
const RED = rgb(0.8, 0.13, 0.13);
const LOGO_H = 40;

function clean(v: unknown): string {
  return String(v ?? "")
    .replace(/[\u2013\u2014]/g, "-").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...").replace(/\u2022/g, "-").replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}
function money(n: number): string {
  return "R " + new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n) || 0);
}
function dateStr(v?: string | Date | null): string {
  if (!v) return "";
  const d = typeof v === "string" ? new Date(v) : v;
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = clean(text).split(/\s+/).filter(Boolean);
  const lines: string[] = []; let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (font.widthOfTextAtSize(test, size) > maxWidth && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}
function rightText(page: PDFPage, text: string, font: PDFFont, size: number, xRight: number, y: number, color = DARK) {
  const t = clean(text);
  page.drawText(t, { x: xRight - font.widthOfTextAtSize(t, size), y, size, font, color });
}

export interface PdfCompany {
  name: string; email?: string | null; phone?: string | null; address?: string | null;
  vatNumber?: string | null; bankName?: string | null; bankAccount?: string | null; bankBranch?: string | null; paymentTerms?: string | null;
}
export interface PdfDocInput {
  type: "QUOTATION" | "INVOICE";
  number: string;
  title: string;
  dateLabel: string;
  date?: string | Date | null;
  extraLabel?: string;
  extraDate?: string | Date | null;
  client: { name: string; company?: string | null; email?: string | null; phone?: string | null; address?: string | null } | null;
  projectName?: string | null;
  services?: string | null;
  regNumber?: string | null;
  items: QItem[];
  subtotal: number; tax: number; total: number; paid?: number;
  notes?: string | null;
  exclusions?: string | null;
  indemnity?: string | null;
  paymentTerms?: string | null;
  signature?: string | null;
  company: PdfCompany;
}

export async function buildDocumentPdf(input: PdfDocInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const helv = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let page = doc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - M;
  const newPage = () => { page = doc.addPage([PAGE_W, PAGE_H]); y = PAGE_H - M; };

  // Header (logo + company details)
  let logoW = 0;
  try {
    const logoBytes = readFileSync(path.join(process.cwd(), "public", "images", "logo.png"));
    const logo = await doc.embedPng(logoBytes);
    logoW = LOGO_H * (logo.width / logo.height);
    page.drawImage(logo, { x: M, y: y - LOGO_H, width: logoW, height: LOGO_H });
  } catch {
    /* logo optional */
  }

  // Company name is inside the logo; only draw text if the logo is missing.
  if (!logoW) {
    page.drawText(clean(input.company.name), { x: M, y: y - 18, size: 18, font: bold, color: MAROON });
  }
  let leftY = logoW ? y - LOGO_H - 14 : y - 36;
  if (input.regNumber) { page.drawText(clean("Reg No: " + input.regNumber), { x: M, y: leftY, size: 8, font: helv, color: GRAY }); leftY -= 11; }
  for (const line of wrap(input.company.address || "", helv, 8, CONTENT_W * 0.6).slice(0, 3)) { page.drawText(line, { x: M, y: leftY, size: 8, font: helv, color: GRAY }); leftY -= 10; }
  const contact = [input.company.email, input.company.phone].filter(Boolean).join("   |   ");
  if (contact) { page.drawText(clean(contact), { x: M, y: leftY, size: 8, font: helv, color: GRAY }); leftY -= 10; }
  if (input.company.vatNumber) { page.drawText(clean("VAT: " + input.company.vatNumber), { x: M, y: leftY, size: 8, font: helv, color: GRAY }); leftY -= 10; }

  const xRight = PAGE_W - M;
  page.drawText(input.type, { x: xRight - bold.widthOfTextAtSize(input.type, 22), y: PAGE_H - M - 20, size: 22, font: bold, color: MAROON });
  let rightY = PAGE_H - M - 40;
  rightText(page, input.number, helv, 9, xRight, rightY, DARK); rightY -= 12;
  if (input.date) { rightText(page, `${input.dateLabel}: ${dateStr(input.date)}`, helv, 8, xRight, rightY, GRAY); rightY -= 10; }
  if (input.extraDate) { rightText(page, `${input.extraLabel || "Due"}: ${dateStr(input.extraDate)}`, helv, 8, xRight, rightY, GRAY); rightY -= 10; }

  y = Math.min(leftY, rightY) - 10;
  page.drawLine({ start: { x: M, y }, end: { x: PAGE_W - M, y }, thickness: 2, color: MAROON });
  y -= 18;

  // To / project
  if (input.client) {
    page.drawText(clean(input.client.company || input.client.name), { x: M, y, size: 11, font: bold, color: DARK }); y -= 13;
    const addr = input.client.address || [input.client.email, input.client.phone].filter(Boolean).join("  |  ");
    if (addr) { for (const l of wrap(addr, helv, 8, CONTENT_W * 0.6)) { page.drawText(l, { x: M, y, size: 8, font: helv, color: GRAY }); y -= 10; } }
  } else { page.drawText("To: Client", { x: M, y, size: 10, font: helv, color: GRAY }); y -= 14; }
  if (input.projectName) { page.drawText(clean("Project: " + input.projectName), { x: M, y, size: 9, font: helv, color: DARK }); y -= 12; }
  if (input.services) { page.drawText(clean("Services: " + input.services), { x: M, y, size: 9, font: helv, color: GRAY }); y -= 12; }
  y -= 6;

  // Table header
  const descX = M + 4, descW = 250, unitX = M + 300, qtyX = M + 350, rateRightX = M + 440, amtRightX = PAGE_W - M;
  const tableHeader = () => {
    page.drawRectangle({ x: M, y: y - 5, width: CONTENT_W, height: 16, color: LIGHT });
    page.drawText("ITEM", { x: M + 4, y, size: 7, font: bold, color: DARK });
    page.drawText("DESCRIPTION", { x: descX + 30, y, size: 7, font: bold, color: DARK });
    page.drawText("UNIT", { x: unitX - 14, y, size: 7, font: bold, color: DARK });
    page.drawText("QTY", { x: qtyX - 8, y, size: 7, font: bold, color: DARK });
    rightText(page, "RATE", bold, 7, rateRightX, y, DARK);
    rightText(page, "TOTAL", bold, 7, amtRightX, y, DARK);
    y -= 20;
  };
  tableHeader();

  for (const it of input.items || []) {
    if (it.kind === "GROUP") {
      if (y - 20 < BOTTOM) { newPage(); tableHeader(); }
      page.drawRectangle({ x: M, y: y - 4, width: CONTENT_W, height: 16, color: LIGHT });
      page.drawText(clean(it.number || ""), { x: M + 4, y, size: 8, font: bold, color: MAROON });
      page.drawText(clean(it.description.toUpperCase()), { x: descX + 30, y, size: 8, font: bold, color: DARK });
      y -= 20;
      continue;
    }
    const descLines = wrap(it.description, helv, 8, descW);
    const incLines: string[] = [];
    if (it.includes && it.includes.length) for (const inc of it.includes) incLines.push(...wrap("- " + inc, helv, 7, descW - 10));
    const rowH = Math.max(descLines.length * 10 + incLines.length * 9, 16) + 6;
    if (y - rowH < BOTTOM) { newPage(); tableHeader(); }
    let ly = y;
    page.drawText(clean(it.number || ""), { x: M + 4, y: ly, size: 8, font: helv, color: GRAY });
    for (const dl of descLines) { page.drawText(dl, { x: descX + 30, y: ly, size: 8, font: helv, color: DARK }); ly -= 10; }
    for (const il of incLines) { page.drawText(il, { x: descX + 40, y: ly, size: 7, font: helv, color: GRAY }); ly -= 9; }
    page.drawText(clean(it.unit || "ea"), { x: unitX - 14, y, size: 8, font: helv, color: GRAY });
    page.drawText(String(it.quantity ?? ""), { x: qtyX - 8, y, size: 8, font: helv, color: GRAY });
    rightText(page, money(it.unitPrice || 0), helv, 8, rateRightX, y, GRAY);
    if (it.rateOnly) rightText(page, "RATE ONLY", bold, 7, amtRightX, y, MAROON);
    else rightText(page, money((it.quantity || 0) * (it.unitPrice || 0)), bold, 8, amtRightX, y, DARK);
    y -= rowH;
    page.drawLine({ start: { x: M, y: y + 4 }, end: { x: PAGE_W - M, y: y + 4 }, thickness: 0.4, color: LINE });
  }

  // Totals
  y -= 10;
  if (y < BOTTOM + 90) newPage();
  const boxW = 220, boxX = PAGE_W - M - boxW;
  page.drawText("SUBTOTAL", { x: boxX, y, size: 9, font: helv, color: GRAY }); rightText(page, money(input.subtotal), helv, 9, PAGE_W - M, y, DARK); y -= 14;
  page.drawText("VAT", { x: boxX, y, size: 9, font: helv, color: GRAY }); rightText(page, money(input.tax), helv, 9, PAGE_W - M, y, DARK); y -= 8;
  page.drawLine({ start: { x: boxX, y: y + 5 }, end: { x: PAGE_W - M, y: y + 5 }, thickness: 0.8, color: LINE }); y -= 8;
  page.drawText("TOTAL", { x: boxX, y, size: 12, font: bold, color: DARK }); rightText(page, money(input.total), bold, 12, PAGE_W - M, y, MAROON); y -= 16;
  if (input.type === "INVOICE" && input.paid !== undefined) {
    const bal = Math.max(0, input.total - (input.paid || 0));
    page.drawText("Paid", { x: boxX, y, size: 9, font: helv, color: GREEN }); rightText(page, money(input.paid || 0), helv, 9, PAGE_W - M, y, GREEN); y -= 13;
    page.drawText("Balance due", { x: boxX, y, size: 10, font: bold, color: DARK }); rightText(page, money(bal), bold, 10, PAGE_W - M, y, RED); y -= 16;
  }
  y -= 6;

  // Clauses
  const section = (title: string, body?: string | null) => {
    if (!body) return;
    if (y < BOTTOM + 40) newPage();
    page.drawText(title, { x: M, y, size: 8, font: bold, color: MAROON }); y -= 12;
    for (const line of wrap(body, helv, 7.5, CONTENT_W)) {
      if (y < BOTTOM) newPage();
      page.drawText(line, { x: M, y, size: 7.5, font: helv, color: GRAY }); y -= 9.5;
    }
    y -= 6;
  };
  section("INFORMATION REQUIRED (NOT COVERED)", input.exclusions);
  section("PROFESSIONAL INDEMNITY INSURANCE", input.indemnity);
  section("PAYMENT TERMS", input.paymentTerms);

  if (input.company.bankName) {
    if (y < BOTTOM + 40) newPage();
    page.drawText("BANKING DETAILS", { x: M, y, size: 8, font: bold, color: MAROON }); y -= 12;
    const bank = `${input.company.bankName}  |  Acc: ${input.company.bankAccount || "-"}  |  Branch: ${input.company.bankBranch || "-"}`;
    for (const l of wrap(bank, helv, 8, CONTENT_W)) { page.drawText(l, { x: M, y, size: 8, font: helv, color: GRAY }); y -= 10; }
    y -= 6;
  }

  if (input.signature) {
    if (y < BOTTOM + 30) newPage();
    page.drawText(clean(input.signature), { x: M, y, size: 8.5, font: helv, color: DARK }); y -= 14;
    page.drawText("Signature: ______________________     Date: " + dateStr(new Date()), { x: M, y, size: 8, font: helv, color: GRAY });
  }

  // Footer
  const pages = doc.getPages();
  pages.forEach((pg, i) => {
    pg.drawLine({ start: { x: M, y: M + 12 }, end: { x: PAGE_W - M, y: M + 12 }, thickness: 0.4, color: LINE });
    const pn = `Page ${i + 1} of ${pages.length}`;
    pg.drawText(pn, { x: PAGE_W - M - helv.widthOfTextAtSize(pn, 7), y: M, size: 7, font: helv, color: GRAY });
  });

  return doc.save();
}