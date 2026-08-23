import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWriteAccess } from "@/lib/auth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET() {
  const oilTypes = await prisma.oilType.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json(oilTypes);
}

export async function POST(req: NextRequest) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => null);
  if (!body?.name?.trim()) {
    return NextResponse.json({ error: "Nama oli wajib diisi." }, { status: 400 });
  }

  const oilType = await prisma.oilType.create({
    data: { name: body.name.trim(), usage: body.usage?.trim() || null },
  });
  return NextResponse.json(oilType, { status: 201 });
}
