import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { getWeeklyReport, listAvailableWeeks } from "@/lib/reports";
import { weekLabel } from "@/lib/week";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Sistem Digitalisasi Preventive Maintenance MPI";
  workbook.created = new Date();

  const headerFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFC41E2A" },
  };
  const headerFont: Partial<ExcelJS.Font> = { bold: true, color: { argb: "FFFFFFFF" } };

  // ---------- Sheet 1: Rekap Harian ----------
  const records = await prisma.dailyRecord.findMany({
    include: { machine: true },
    orderBy: [{ date: "asc" }],
  });
  const sheet1 = workbook.addWorksheet("Rekap Harian");
  sheet1.columns = [
    { header: "Tanggal", key: "date", width: 14 },
    { header: "No MC", key: "machine", width: 12 },
    { header: "Coolant (Liter)", key: "coolant", width: 16 },
    { header: "Slideway (Liter)", key: "slideway", width: 16 },
    { header: "Catatan", key: "notes", width: 40 },
  ];
  sheet1.getRow(1).eachCell((c) => {
    c.fill = headerFill;
    c.font = headerFont;
  });
  for (const r of records) {
    sheet1.addRow({
      date: r.date.toISOString().slice(0, 10),
      machine: r.machine.code,
      coolant: r.coolantLiter,
      slideway: r.slidewayLiter,
      notes: r.notes || "",
    });
  }

  // ---------- Sheet 2: Rekap Mingguan ----------
  const sheet2 = workbook.addWorksheet("Rekap Mingguan");
  sheet2.columns = [
    { header: "Minggu", key: "week", width: 22 },
    { header: "No MC", key: "machine", width: 12 },
    { header: "Topup Coolant Mingguan (Liter)", key: "coolant", width: 26 },
    { header: "Tanggal Topup", key: "coolantDate", width: 18 },
    { header: "Topup Slideway Mingguan (Liter)", key: "slideway", width: 26 },
    { header: "Tanggal Topup", key: "slidewayDate", width: 18 },
  ];
  sheet2.getRow(1).eachCell((c) => {
    c.fill = headerFill;
    c.font = headerFont;
  });
  const weeks = (await listAvailableWeeks()).sort();
  for (const wk of weeks) {
    const rows = await getWeeklyReport(wk);
    for (const row of rows) {
      sheet2.addRow({
        week: weekLabel(wk),
        machine: row.machineCode,
        coolant: row.coolantLiter || "",
        coolantDate: row.coolantDateRange,
        slideway: row.slidewayLiter || "",
        slidewayDate: row.slidewayDateRange,
      });
    }
  }

  // ---------- Sheet 3: Status & Solusi Mesin ----------
  const logs = await prisma.machineStatusLog.findMany({
    include: { machine: true },
    orderBy: [{ createdAt: "desc" }],
  });
  const sheet3 = workbook.addWorksheet("Status & Solusi Mesin");
  sheet3.columns = [
    { header: "No MC", key: "machine", width: 12 },
    { header: "Status", key: "status", width: 14 },
    { header: "Tanggal Dilaporkan", key: "date", width: 18 },
    { header: "Tanggal Selesai", key: "resolvedDate", width: 18 },
    { header: "Lama Kerusakan (hari)", key: "duration", width: 20 },
    { header: "Deskripsi Masalah", key: "problem", width: 36 },
    { header: "Solusi Penanganan", key: "solution", width: 36 },
  ];
  sheet3.getRow(1).eachCell((c) => {
    c.fill = headerFill;
    c.font = headerFont;
  });
  for (const l of logs) {
    const durationDays = l.resolvedDate
      ? ((l.resolvedDate.getTime() - l.reportedDate.getTime()) / (1000 * 60 * 60 * 24)).toFixed(1)
      : l.status === "BERMASALAH"
      ? `Masih berlangsung (${((Date.now() - l.reportedDate.getTime()) / (1000 * 60 * 60 * 24)).toFixed(1)} hari)`
      : "";
    sheet3.addRow({
      machine: l.machine.code,
      status: l.status === "NORMAL" ? "Normal" : "Bermasalah",
      date: l.reportedDate.toISOString().slice(0, 10),
      resolvedDate: l.resolvedDate ? l.resolvedDate.toISOString().slice(0, 10) : "",
      duration: durationDays,
      problem: l.problem || "",
      solution: l.solution || "",
    });
  }

  // ---------- Sheet 4: Ringkasan Per Mesin ----------
  const machines = await prisma.machine.findMany({ orderBy: { code: "asc" } });
  const sheet4 = workbook.addWorksheet("Ringkasan Per Mesin");
  sheet4.columns = [
    { header: "No MC", key: "machine", width: 12 },
    { header: "Nama Mesin", key: "name", width: 24 },
    { header: "Nomor Seri", key: "serial", width: 20 },
    { header: "Total Coolant (Liter)", key: "coolant", width: 20 },
    { header: "Total Slideway (Liter)", key: "slideway", width: 20 },
    { header: "Jumlah Pencatatan", key: "count", width: 18 },
    { header: "Status Terkini", key: "status", width: 16 },
  ];
  sheet4.getRow(1).eachCell((c) => {
    c.fill = headerFill;
    c.font = headerFont;
  });
  for (const m of machines) {
    const mRecords = records.filter((r) => r.machineId === m.id);
    const totalCoolant = mRecords.reduce((s, r) => s + r.coolantLiter, 0);
    const totalSlideway = mRecords.reduce((s, r) => s + r.slidewayLiter, 0);
    const latestLog = logs.find((l) => l.machineId === m.id);
    sheet4.addRow({
      machine: m.code,
      name: m.name || "",
      serial: m.serialNumber || "",
      coolant: totalCoolant,
      slideway: totalSlideway,
      count: mRecords.length,
      status: latestLog ? (latestLog.status === "NORMAL" ? "Normal" : "Bermasalah") : "Normal",
    });
  }

  // ---------- Sheet 5: Pengajuan Spare Part ----------
  const spareParts = await prisma.sparePartRequest.findMany({
    include: { machine: true },
    orderBy: { requestDate: "desc" },
  });
  const sheet5 = workbook.addWorksheet("Pengajuan Spare Part");
  sheet5.columns = [
    { header: "Tanggal Pengajuan", key: "date", width: 18 },
    { header: "Nama Spare Part", key: "part", width: 28 },
    { header: "Jumlah", key: "qty", width: 10 },
    { header: "Satuan", key: "unit", width: 10 },
    { header: "No MC", key: "machine", width: 12 },
    { header: "Alasan/Catatan", key: "reason", width: 36 },
    { header: "Status", key: "status", width: 14 },
    { header: "Diajukan Oleh", key: "requestedBy", width: 18 },
  ];
  sheet5.getRow(1).eachCell((c) => {
    c.fill = headerFill;
    c.font = headerFont;
  });
  const sparePartStatusLabel: Record<string, string> = {
    DIAJUKAN: "Diajukan",
    DIPROSES: "Diproses",
    SELESAI: "Selesai",
  };
  for (const s of spareParts) {
    sheet5.addRow({
      date: s.requestDate.toISOString().slice(0, 10),
      part: s.partName,
      qty: s.quantity,
      unit: s.unit,
      machine: s.machine?.code || "-",
      reason: s.reason || "",
      status: sparePartStatusLabel[s.status] || s.status,
      requestedBy: s.requestedBy || "-",
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Rekap-Preventive-Maintenance-MPI.xlsx"`,
    },
  });
}
