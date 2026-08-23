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
    const task = await prisma.preventiveTask.update({
      where: { id: params.id },
      data: {
        category: body?.category || undefined,
        description: body?.description?.trim() || undefined,
        order: body?.order !== undefined ? Number(body.order) : undefined,
      },
    });
    return NextResponse.json(task);
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui instruksi." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  try {
    await prisma.preventiveTask.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus instruksi." }, { status: 500 });
  }
}
