import { NextRequest, NextResponse } from "next/server";
import { requireAdminAccess, getSession } from "@/lib/auth";
import { listUsers, createUser } from "@/lib/userAuth";

// Route ini selalu membaca/menulis data terbaru dari database — jangan
// di-cache statis oleh Vercel/Next.js, supaya perubahan data langsung terlihat.
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Belum login." }, { status: 401 });

  const users = await listUsers();
  return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
  const denied = await requireAdminAccess();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const body = await req.json().catch(() => null);
  const username = body?.username?.trim();
  const password = body?.password;
  const displayName = body?.displayName?.trim() || username;
  const role = body?.role === "MAINTENANCE" ? "MAINTENANCE" : "VIEWER";

  if (!username || !password) {
    return NextResponse.json({ error: "Username dan password wajib diisi." }, { status: 400 });
  }
  if (password.length < 4) {
    return NextResponse.json({ error: "Password minimal 4 karakter." }, { status: 400 });
  }

  try {
    const user = await createUser(username, password, displayName, role);
    return NextResponse.json(user, { status: 201 });
  } catch (e: any) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "Username sudah dipakai." }, { status: 409 });
    }
    return NextResponse.json({ error: "Gagal membuat akun." }, { status: 500 });
  }
}
