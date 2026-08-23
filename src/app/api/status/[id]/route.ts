import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWriteAccess } from "@/lib/auth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

/**
 * Menandai sebuah log "Bermasalah" sebagai selesai diperbaiki:
 * 1. Mengisi resolvedDate pada log tersebut (dipakai menghitung lama downtime).
 * 2. Membuat log baru berstatus NORMAL untuk mesin yang sama, supaya status
 *    terkini mesin (dashboard, panel indikator) langsung kembali hijau.
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => ({}));

  try {
    const existing = await prisma.machineStatusLog.findUnique({ where: { id: params.id } });
    if (!existing) {
      return NextResponse.json({ error: "Log tidak ditemukan." }, { status: 404 });
    }
    if (existing.status !== "BERMASALAH") {
      return NextResponse.json({ error: "Log ini bukan status Bermasalah." }, { status: 400 });
    }
    if (existing.resolvedDate) {
      return NextResponse.json({ error: "Log ini sudah ditandai selesai sebelumnya." }, { status: 400 });
    }

    const resolvedDate = body?.resolvedDate ? new Date(body.resolvedDate) : new Date();

    const [resolvedLog] = await prisma.$transaction([
      prisma.machineStatusLog.update({
        where: { id: params.id },
        data: { resolvedDate },
        include: { machine: true },
      }),
      prisma.machineStatusLog.create({
        data: {
          machineId: existing.machineId,
          status: "NORMAL",
          reportedDate: resolvedDate,
          solution: body?.note?.trim() || existing.solution || null,
        },
      }),
    ]);

    return NextResponse.json(resolvedLog);
  } catch {
    return NextResponse.json({ error: "Gagal menandai perbaikan selesai." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  try {
    await prisma.machineStatusLog.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus log status." }, { status: 500 });
  }
}
