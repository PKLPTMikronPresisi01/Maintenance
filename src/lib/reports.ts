import { prisma } from "@/lib/prisma";
import { weekKey, formatWeekRange, startOfWeekMonday, endOfWeekSunday } from "@/lib/week";

export interface WeeklyRow {
  machineCode: string;
  coolantLiter: number;
  coolantDateRange: string;
  slidewayLiter: number;
  slidewayDateRange: string;
}

export async function getWeeklyReport(weekKeyStr: string): Promise<WeeklyRow[]> {
  const monday = new Date(weekKeyStr + "T00:00:00.000Z");
  const sunday = endOfWeekSunday(monday);
  const rangeLabel = formatWeekRange(weekKeyStr);

  const machines = await prisma.machine.findMany({
    where: { active: true },
    orderBy: { code: "asc" },
  });

  const records = await prisma.dailyRecord.findMany({
    where: {
      date: {
        gte: monday,
        lte: new Date(sunday.getTime() + 24 * 60 * 60 * 1000 - 1),
      },
    },
  });

  const totals = new Map<string, { coolant: number; slideway: number }>();
  for (const r of records) {
    const entry = totals.get(r.machineId) || { coolant: 0, slideway: 0 };
    entry.coolant += r.coolantLiter;
    entry.slideway += r.slidewayLiter;
    totals.set(r.machineId, entry);
  }

  return machines.map((m) => {
    const t = totals.get(m.id) || { coolant: 0, slideway: 0 };
    return {
      machineCode: m.code,
      coolantLiter: t.coolant,
      coolantDateRange: rangeLabel,
      slidewayLiter: t.slideway,
      slidewayDateRange: rangeLabel,
    };
  });
}

/** Daftar minggu (terbaru dulu) yang punya minimal satu pencatatan, ditambah minggu berjalan. */
export async function listAvailableWeeks(): Promise<string[]> {
  const records = await prisma.dailyRecord.findMany({ select: { date: true } });
  const weeks = new Set<string>();
  weeks.add(weekKey(new Date()));
  for (const r of records) {
    weeks.add(weekKey(r.date));
  }
  return Array.from(weeks).sort((a, b) => (a < b ? 1 : -1));
}
