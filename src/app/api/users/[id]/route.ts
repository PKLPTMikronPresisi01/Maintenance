import { NextRequest, NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/auth";
import { deleteUser } from "@/lib/userAuth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireAdminAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  try {
    await deleteUser(params.id);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Gagal menghapus akun." }, { status: 400 });
  }
}
