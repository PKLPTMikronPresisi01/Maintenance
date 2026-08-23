import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWriteAccess } from "@/lib/auth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const includeInactive = req.nextUrl.searchParams.get("all") === "1";
  const machines = await prisma.machine.findMany({
    where: includeInactive ? {} : { active: true },
    orderBy: { code: "asc" },
  });
  return NextResponse.json(machines);
}

export async function POST(req: NextRequest) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => null);
  const code = body?.code?.trim();
  if (!code) {
    return NextResponse.json({ error: "Kode mesin wajib diisi." }, { status: 400 });
  }
  try {
    const machine = await prisma.machine.create({
      data: {
        code,
        name: body?.name?.trim() || null,
        serialNumber: body?.serialNumber?.trim() || null,
      },
    });
    return NextResponse.json(machine, { status: 201 });
  } catch (e: any) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "Kode mesin sudah ada." }, { status: 409 });
    }
    return NextResponse.json({ error: "Gagal menambah mesin." }, { status: 500 });
  }
}
