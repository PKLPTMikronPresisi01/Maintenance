import { NextRequest, NextResponse } from "next/server";
import { getWeeklyReport, listAvailableWeeks } from "@/lib/reports";
import { weekKey, weekLabel } from "@/lib/week";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const week = req.nextUrl.searchParams.get("week") || weekKey(new Date());
  const rows = await getWeeklyReport(week);
  const weeks = await listAvailableWeeks();
  return NextResponse.json({
    week,
    label: weekLabel(week),
    rows,
    availableWeeks: weeks.map((w) => ({ key: w, label: weekLabel(w) })),
  });
}
