import { cookies } from "next/headers";

export const SESSION_COOKIE = "mpi_session";
const MAX_AGE_SECONDS = 60 * 60 * 12; // 12 jam

// CATATAN PENTING: file ini diimpor oleh middleware.ts, yang berjalan di
// Edge Runtime — lingkungan terbatas yang TIDAK mendukung modul Node.js
// seperti "crypto" atau Prisma Client. Jangan tambahkan import semacam itu
// di file ini. Semua yang butuh Node.js penuh (hash password, query
// database) ditaruh di src/lib/userAuth.ts, yang HANYA diimpor oleh route
// API (berjalan di Node.js runtime), tidak pernah oleh middleware.

export type UserRole = "ADMIN" | "MAINTENANCE" | "VIEWER";

export interface SessionUserInput {
  username: string;
  role: UserRole;
  displayName: string;
}

export interface SessionPayload {
  u: string;
  r: UserRole;
  n: string;
  t: number;
}

function getSecret() {
  return process.env.SESSION_SECRET || "dev-only-secret-change-me";
}

async function getHmacKey() {
  const keyData = new TextEncoder().encode(getSecret());
  return crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function bytesToHex(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substring(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function sign(value: string): Promise<string> {
  const key = await getHmacKey();
  const signatureBuffer = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return bytesToHex(signatureBuffer);
}

async function verify(value: string, signatureHex: string): Promise<boolean> {
  try {
    const key = await getHmacKey();
    const signatureBytes = hexToBytes(signatureHex);
    return await crypto.subtle.verify("HMAC", key, signatureBytes, new TextEncoder().encode(value));
  } catch {
    return false;
  }
}

function base64UrlEncode(str: string) {
  const base64 = btoa(unescape(encodeURIComponent(str)));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(str: string) {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return decodeURIComponent(escape(atob(padded)));
}

/** Membuat token sesi "payload.signature" untuk user yang berhasil login. */
export async function createSessionToken(user: SessionUserInput): Promise<string> {
  const payload = JSON.stringify({
    u: user.username,
    r: user.role,
    n: user.displayName,
    t: Date.now(),
  });
  const encoded = base64UrlEncode(payload);
  const signature = await sign(encoded);
  return `${encoded}.${signature}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const isValid = await verify(encoded, signature);
  if (!isValid) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(encoded));
    const ageSeconds = (Date.now() - payload.t) / 1000;
    if (ageSeconds > MAX_AGE_SECONDS) return null;
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

/**
 * Dipakai di route API yang mengubah DATA operasional (pencatatan, status
 * mesin, spare part, dsb — POST/PUT/DELETE/PATCH). Akun ADMIN dan MAINTENANCE
 * boleh menulis data; akun VIEWER hanya boleh melihat. Mengembalikan objek
 * error kalau ditolak, atau null kalau boleh lanjut.
 */
export async function requireWriteAccess() {
  const session = await getSession();
  if (!session) {
    return { error: "Belum login.", status: 401 as const };
  }
  if (session.r === "VIEWER") {
    return {
      error: "Akun ini hanya memiliki akses lihat data, tidak bisa menambah/mengubah/menghapus.",
      status: 403 as const,
    };
  }
  return null;
}

/**
 * Dipakai khusus di route API pengelolaan AKUN (/api/users). Hanya akun ADMIN
 * yang boleh menambah/menghapus akun lain — akun MAINTENANCE sekalipun tidak
 * diberi akses ini, supaya kelola akun tetap eksklusif milik satu pemegang
 * kendali (pemilik/penanggung jawab sistem).
 */
export async function requireAdminAccess() {
  const session = await getSession();
  if (!session) {
    return { error: "Belum login.", status: 401 as const };
  }
  if (session.r !== "ADMIN") {
    return { error: "Hanya akun Admin yang bisa mengelola akun.", status: 403 as const };
  }
  return null;
}

export const SESSION_MAX_AGE = MAX_AGE_SECONDS;
