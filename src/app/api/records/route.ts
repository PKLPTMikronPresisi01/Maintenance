import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWriteAccess } from "@/lib/auth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const machineId = req.nextUrl.searchParams.get("machineId") || undefined;
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");

  const records = await prisma.dailyRecord.findMany({
    where: {
      machineId,
      date: {
        gte: from ? new Date(from) : undefined,
        lte: to ? new Date(to + "T23:59:59.999Z") : undefined,
      },
    },
    include: { machine: true },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(records);
}

export async function POST(req: NextRequest) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => null);
  if (!body?.machineId || !body?.date) {
    return NextResponse.json({ error: "Mesin dan tanggal wajib diisi." }, { status: 400 });
  }
  const record = await prisma.dailyRecord.create({
    data: {
      machineId: body.machineId,
      date: new Date(body.date),
      slidewayLiter: Number(body.slidewayLiter) || 0,
      coolantLiter: Number(body.coolantLiter) || 0,
      notes: body.notes?.trim() || null,
      photoData: body.photoData || null,
    },
    include: { machine: true },
  });
  return NextResponse.json(record, { status: 201 });
}
