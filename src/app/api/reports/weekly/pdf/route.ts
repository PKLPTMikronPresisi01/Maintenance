import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fs from "fs/promises";
import path from "path";
import { getWeeklyReport, listAvailableWeeks } from "@/lib/reports";
import { weekKey, weekLabel } from "@/lib/week";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 48;
const COL_WIDTHS = [70, 108, 100, 108, 100];
const TABLE_WIDTH = COL_WIDTHS.reduce((a, b) => a + b, 0);
const ROW_H = 20;
const HEADER_H = 28;

const RED = rgb(0.769, 0.118, 0.165); // #C41E2A
const CHARCOAL = rgb(0.106, 0.11, 0.118);
const GRID = rgb(0.6, 0.6, 0.6);

export async function GET(req: NextRequest) {
  const weekParam = req.nextUrl.searchParams.get("week");
  const all = req.nextUrl.searchParams.get("all") === "1";

  const weeksToExport = all
    ? (await listAvailableWeeks()).sort() // ascending untuk urutan WEEK 1..N
    : [weekParam || weekKey(new Date())];

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  let logoImage;
  try {
    const logoBytes = await fs.readFile(path.join(process.cwd(), "public", "logo-mpi.png"));
    logoImage = await doc.embedPng(logoBytes);
  } catch {
    logoImage = null;
  }

  let weekIndex = 0;
  for (const wk of weeksToExport) {
    weekIndex++;
    const rows = await getWeeklyReport(wk);
    let page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    let y = PAGE_HEIGHT - MARGIN;

    y = drawHeader(page, font, fontBold, logoImage, y, all ? `WEEK ${weekIndex}` : weekLabel(wk), wk);
    y = drawTableHeader(page, fontBold, y);

    for (const row of rows) {
      if (y < MARGIN + ROW_H) {
        page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
        y = PAGE_HEIGHT - MARGIN;
        y = drawHeader(page, font, fontBold, logoImage, y, all ? `WEEK ${weekIndex} (lanjutan)` : weekLabel(wk), wk, true);
        y = drawTableHeader(page, fontBold, y);
      }
      y = drawRow(page, font, y, row);
    }

    // garis penutup tabel
    drawHLine(page, MARGIN, y, MARGIN + TABLE_WIDTH, GRID);
  }

  const pdfBytes = await doc.save();
  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Laporan-Mingguan-Coolant-Slideway-MPI.pdf"`,
    },
  });
}

function drawHeader(
  page: any,
  font: any,
  fontBold: any,
  logoImage: any,
  y: number,
  weekTag: string,
  wk: string,
  compact = false
) {
  if (!compact) {
    if (logoImage) {
      const logoDims = logoImage.scale(28 / logoImage.height);
      page.drawImage(logoImage, {
        x: MARGIN,
        y: y - logoDims.height,
        width: logoDims.width,
        height: logoDims.height,
      });
    }
    page.drawText("PT MIKRON PRESISI INDONESIA", {
      x: MARGIN + 40,
      y: y - 10,
      size: 9,
      font: fontBold,
      color: CHARCOAL,
    });
    page.drawText("Precision. Competence. Creativity.", {
      x: MARGIN + 40,
      y: y - 21,
      size: 7,
      font,
      color: GRID,
    });
    y -= 40;

    page.drawText("MAINTENANCE SCHEDULE COOLANT DAN SLIDEWAY PREVENTIVE", {
      x: MARGIN,
      y,
      size: 13,
      font: fontBold,
      color: RED,
    });
    y -= 20;
  }

  page.drawText(`${weekTag}`, {
    x: MARGIN,
    y,
    size: 10,
    font: fontBold,
    color: CHARCOAL,
  });
  page.drawText(`Periode: ${weekLabel(wk)}`, {
    x: MARGIN + 120,
    y,
    size: 9,
    font,
    color: GRID,
  });
  y -= 16;
  return y;
}

function drawTableHeader(page: any, fontBold: any, y: number) {
  const headers = [
    "No MC",
    "Topup Coolant\nMingguan (L)",
    "Tanggal Topup",
    "Topup Slideway\nMingguan (L)",
    "Tanggal Topup",
  ];
  let x = MARGIN;
  page.drawRectangle({
    x: MARGIN,
    y: y - HEADER_H,
    width: TABLE_WIDTH,
    height: HEADER_H,
    color: rgb(0.94, 0.94, 0.94),
    borderColor: GRID,
    borderWidth: 0.75,
  });
  for (let i = 0; i < headers.length; i++) {
    const lines = headers[i].split("\n");
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: x + 4,
        y: y - 11 - li * 9,
        size: 7,
        font: fontBold,
        color: CHARCOAL,
      });
    });
    if (i > 0) drawVLine(page, x, y - HEADER_H, y, GRID);
    x += COL_WIDTHS[i];
  }
  drawVLine(page, x, y - HEADER_H, y, GRID);
  return y - HEADER_H;
}

function drawRow(page: any, font: any, y: number, row: { machineCode: string; coolantLiter: number; coolantDateRange: string; slidewayLiter: number; slidewayDateRange: string }) {
  const values = [
    row.machineCode,
    row.coolantLiter > 0 ? `${row.coolantLiter} Liter` : "-",
    row.coolantDateRange,
    row.slidewayLiter > 0 ? `${row.slidewayLiter} Liter` : "-",
    row.slidewayDateRange,
  ];
  let x = MARGIN;
  page.drawRectangle({
    x: MARGIN,
    y: y - ROW_H,
    width: TABLE_WIDTH,
    height: ROW_H,
    borderColor: GRID,
    borderWidth: 0.5,
  });
  for (let i = 0; i < values.length; i++) {
    page.drawText(String(values[i]), {
      x: x + 4,
      y: y - 13,
      size: 8,
      font,
      color: CHARCOAL,
    });
    if (i > 0) drawVLine(page, x, y - ROW_H, y, GRID);
    x += COL_WIDTHS[i];
  }
  drawVLine(page, x, y - ROW_H, y, GRID);
  return y - ROW_H;
}

function drawHLine(page: any, x1: number, y: number, x2: number, color: any) {
  page.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness: 0.75, color });
}
function drawVLine(page: any, x: number, y1: number, y2: number, color: any) {
  page.drawLine({ start: { x, y: y1 }, end: { x, y: y2 }, thickness: 0.5, color });
}
