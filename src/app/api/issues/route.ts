import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWriteAccess } from "@/lib/auth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET() {
  const occurrences = await prisma.issueOccurrence.findMany({
    include: { category: true },
    orderBy: { date: "desc" },
  });
  return NextResponse.json(occurrences);
}

export async function POST(req: NextRequest) {
  const denied = await requireWriteAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => null);
  const categoryName = body?.categoryName?.trim();
  if (!categoryName) {
    return NextResponse.json({ error: "Kategori masalah wajib diisi." }, { status: 400 });
  }

  const category = await prisma.issueCategory.upsert({
    where: { name: categoryName },
    update: {},
    create: { name: categoryName },
  });

  const occurrence = await prisma.issueOccurrence.create({
    data: {
      categoryId: category.id,
      date: body.date ? new Date(body.date) : new Date(),
      count: Number(body.count) || 1,
      notes: body.notes?.trim() || null,
    },
    include: { category: true },
  });

  return NextResponse.json(occurrence, { status: 201 });
}
