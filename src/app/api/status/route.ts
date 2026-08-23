import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWriteAccess } from "@/lib/auth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const machineId = req.nextUrl.searchParams.get("machineId") || undefined;
  const logs = await prisma.machineStatusLog.findMany({
    where: { machineId },
    include: { machine: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(logs);
}

export async function POST(req: NextRequest) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => null);
  if (!body?.machineId || !body?.status) {
    return NextResponse.json({ error: "Mesin dan status wajib diisi." }, { status: 400 });
  }
  const log = await prisma.machineStatusLog.create({
    data: {
      machineId: body.machineId,
      status: body.status,
      problem: body.problem?.trim() || null,
      solution: body.solution?.trim() || null,
      reportedDate: body.reportedDate ? new Date(body.reportedDate) : new Date(),
      photoData: body.photoData || null,
    },
    include: { machine: true },
  });

  // Setiap kali status "Bermasalah" dicatat dengan deskripsi masalah, otomatis
  // catat juga sebagai 1 kejadian di data Top Issue / analisis Pareto — supaya
  // tidak perlu input dobel secara manual.
  if (log.status === "BERMASALAH" && log.problem) {
    const category = await prisma.issueCategory.upsert({
      where: { name: log.problem },
      update: {},
      create: { name: log.problem },
    });
    await prisma.issueOccurrence.create({
      data: {
        categoryId: category.id,
        date: log.reportedDate,
        count: 1,
        notes: `Otomatis dari log status mesin ${log.machine.code}`,
      },
    });
  }

  return NextResponse.json(log, { status: 201 });
}
