import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWriteAccess, getSession } from "@/lib/auth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET() {
  const requests = await prisma.sparePartRequest.findMany({
    include: { machine: true },
    orderBy: { requestDate: "desc" },
  });
  return NextResponse.json(requests);
}

export async function POST(req: NextRequest) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => null);
  if (!body?.partName?.trim()) {
    return NextResponse.json({ error: "Nama spare part wajib diisi." }, { status: 400 });
  }

  const session = await getSession();

  const request = await prisma.sparePartRequest.create({
    data: {
      partName: body.partName.trim(),
      quantity: Number(body.quantity) || 1,
      unit: body.unit?.trim() || "pcs",
      machineId: body.machineId || null,
      reason: body.reason?.trim() || null,
      requestedBy: session?.n || session?.u || null,
      requestDate: body.requestDate ? new Date(body.requestDate) : new Date(),
    },
    include: { machine: true },
  });

  return NextResponse.json(request, { status: 201 });
}
