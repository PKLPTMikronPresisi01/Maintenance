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
    const machine = await prisma.machine.update({
      where: { id: params.id },
      data: {
        code: body?.code?.trim(),
        name: body?.name?.trim() || null,
        serialNumber: body?.serialNumber !== undefined ? body.serialNumber?.trim() || null : undefined,
        active: typeof body?.active === "boolean" ? body.active : undefined,
      },
    });
    return NextResponse.json(machine);
  } catch (e: any) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "Kode mesin sudah ada." }, { status: 409 });
    }
    return NextResponse.json({ error: "Gagal memperbarui mesin." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  try {
    // onDelete: Cascade di schema memastikan seluruh pencatatan harian,
    // log status, dan pengajuan spare part milik mesin ini ikut terhapus.
    await prisma.machine.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus mesin." }, { status: 500 });
  }
}
