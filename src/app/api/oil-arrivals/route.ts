import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWriteAccess } from "@/lib/auth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET() {
  const arrivals = await prisma.oilArrival.findMany({ orderBy: { date: "desc" } });
  return NextResponse.json(arrivals);
}

export async function POST(req: NextRequest) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => null);
  if (!body?.oilName?.trim() || !body?.quantity?.trim()) {
    return NextResponse.json({ error: "Nama oli dan jumlah wajib diisi." }, { status: 400 });
  }

  const arrival = await prisma.oilArrival.create({
    data: {
      date: body.date ? new Date(body.date) : new Date(),
      oilName: body.oilName.trim(),
      quantity: body.quantity.trim(),
      notes: body.notes?.trim() || null,
    },
  });
  return NextResponse.json(arrival, { status: 201 });
}
