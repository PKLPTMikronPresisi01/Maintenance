import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { startOfWeekMonday, endOfWeekSunday } from "@/lib/week";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET() {
  const monday = startOfWeekMonday(new Date());
  const sunday = endOfWeekSunday(monday);
  const sundayEnd = new Date(sunday.getTime() + 24 * 60 * 60 * 1000 - 1);

  const machines = await prisma.machine.findMany({
    where: { active: true },
    orderBy: { code: "asc" },
  });

  // Status terkini per mesin = log status terbaru
  const latestLogs = await prisma.machineStatusLog.findMany({
    orderBy: { createdAt: "desc" },
  });
  const latestByMachine = new Map<string, (typeof latestLogs)[number]>();
  for (const log of latestLogs) {
    if (!latestByMachine.has(log.machineId)) latestByMachine.set(log.machineId, log);
  }

  const statusGrid = machines.map((m) => {
    const log = latestByMachine.get(m.id);
    return {
      id: m.id,
      code: m.code,
      status: log?.status ?? "NORMAL",
      problem: log?.problem ?? null,
      reportedDate: log?.reportedDate ?? null,
    };
  });

  const bermasalahCount = statusGrid.filter((m) => m.status === "BERMASALAH").length;

  const weekRecords = await prisma.dailyRecord.findMany({
    where: { date: { gte: monday, lte: sundayEnd } },
  });
  const weeklyCoolant = weekRecords.reduce((sum, r) => sum + r.coolantLiter, 0);
  const weeklySlideway = weekRecords.reduce((sum, r) => sum + r.slidewayLiter, 0);

  const latestRecords = await prisma.dailyRecord.findMany({
    include: { machine: true },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: 8,
  });

  return NextResponse.json({
    totalMachines: machines.length,
    bermasalahCount,
    weeklyCoolant,
    weeklySlideway,
    statusGrid,
    latestRecords,
  });
}
