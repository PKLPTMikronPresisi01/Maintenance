import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWriteAccess } from "@/lib/auth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET() {
  const tasks = await prisma.preventiveTask.findMany({
    orderBy: [{ category: "asc" }, { order: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => null);
  if (!body?.category || !body?.description?.trim()) {
    return NextResponse.json({ error: "Kategori dan deskripsi wajib diisi." }, { status: 400 });
  }

  const task = await prisma.preventiveTask.create({
    data: {
      category: body.category,
      description: body.description.trim(),
      order: Number(body.order) || 0,
    },
  });
  return NextResponse.json(task, { status: 201 });
}
