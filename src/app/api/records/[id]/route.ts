import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWriteAccess } from "@/lib/auth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => null);
  try {
    const record = await prisma.dailyRecord.update({
      where: { id: params.id },
      data: {
        machineId: body?.machineId,
        date: body?.date ? new Date(body.date) : undefined,
        slidewayLiter: body?.slidewayLiter !== undefined ? Number(body.slidewayLiter) : undefined,
        coolantLiter: body?.coolantLiter !== undefined ? Number(body.coolantLiter) : undefined,
        notes: body?.notes?.trim() || null,
        photoData: body?.photoData !== undefined ? body.photoData || null : undefined,
      },
      include: { machine: true },
    });
    return NextResponse.json(record);
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui pencatatan." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  try {
    await prisma.dailyRecord.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus pencatatan." }, { status: 500 });
  }
}
