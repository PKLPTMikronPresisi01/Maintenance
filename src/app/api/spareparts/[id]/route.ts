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
    const updated = await prisma.sparePartRequest.update({
      where: { id: params.id },
      data: {
        partName: body?.partName?.trim(),
        quantity: body?.quantity !== undefined ? Number(body.quantity) : undefined,
        unit: body?.unit?.trim() || undefined,
        machineId: body?.machineId !== undefined ? body.machineId || null : undefined,
        reason: body?.reason !== undefined ? body.reason?.trim() || null : undefined,
        status: body?.status || undefined,
      },
      include: { machine: true },
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui pengajuan." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  try {
    await prisma.sparePartRequest.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus pengajuan." }, { status: 500 });
  }
}
