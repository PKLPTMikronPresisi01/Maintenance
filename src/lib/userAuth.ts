import crypto from "crypto";
import { promisify } from "util";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@/lib/auth";

// CATATAN: file ini boleh memakai modul Node.js penuh (crypto, Prisma) karena
// HANYA diimpor oleh route API (route.ts), yang berjalan di Node.js runtime —
// TIDAK PERNAH oleh middleware.ts (Edge Runtime). Jangan impor file ini dari
// middleware.ts atau dari src/lib/auth.ts.

const scrypt = promisify(crypto.scrypt);

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
  const storedBuffer = Buffer.from(hashHex, "hex");
  if (derivedKey.length !== storedBuffer.length) return false;
  return crypto.timingSafeEqual(derivedKey, storedBuffer);
}

export interface AuthenticatedUser {
  username: string;
  role: UserRole;
  displayName: string;
}

/**
 * Memastikan selalu ada minimal 1 akun ADMIN:
 * - Kalau tabel akun masih kosong sama sekali (deploy baru): buat akun ADMIN
 *   dan akun VIEWER awal dari environment variable.
 * - Kalau tabel sudah berisi akun tapi belum ada yang berperan ADMIN (mis.
 *   deploy lama sebelum peran ADMIN ada): otomatis naikkan akun
 *   AUTH_USER1_USERNAME (atau akun MAINTENANCE tertua) jadi ADMIN, supaya
 *   tidak perlu langkah migrasi manual apapun.
 */
async function ensureAdminExists() {
  const adminCount = await prisma.appUser.count({ where: { role: "ADMIN" } });
  if (adminCount > 0) return;

  const totalCount = await prisma.appUser.count();

  if (totalCount === 0) {
    const adminUsername = process.env.AUTH_USER1_USERNAME || "maintenance";
    const adminPassword = process.env.AUTH_USER1_PASSWORD || "mtc123";
    const viewerUsername = process.env.AUTH_USER2_USERNAME || "manager";
    const viewerPassword = process.env.AUTH_USER2_PASSWORD || "manager123";

    await prisma.appUser.create({
      data: {
        username: adminUsername,
        passwordHash: await hashPassword(adminPassword),
        role: "ADMIN",
        displayName: "Admin",
      },
    });
    await prisma.appUser.upsert({
      where: { username: viewerUsername },
      update: {},
      create: {
        username: viewerUsername,
        passwordHash: await hashPassword(viewerPassword),
        role: "VIEWER",
        displayName: "Manager",
      },
    });
    return;
  }

  // Migrasi dari deploy lama: naikkan akun AUTH_USER1_USERNAME (atau akun
  // MAINTENANCE tertua kalau tidak ketemu) jadi ADMIN.
  const preferredUsername = process.env.AUTH_USER1_USERNAME || "maintenance";
  const preferred = await prisma.appUser.findUnique({ where: { username: preferredUsername } });
  if (preferred) {
    await prisma.appUser.update({ where: { id: preferred.id }, data: { role: "ADMIN" } });
    return;
  }
  const oldestMaintenance = await prisma.appUser.findFirst({
    where: { role: "MAINTENANCE" },
    orderBy: { createdAt: "asc" },
  });
  if (oldestMaintenance) {
    await prisma.appUser.update({ where: { id: oldestMaintenance.id }, data: { role: "ADMIN" } });
  }
}

export async function checkCredentials(username: string, password: string): Promise<AuthenticatedUser | null> {
  await ensureAdminExists();

  const user = await prisma.appUser.findUnique({ where: { username } });
  if (!user) return null;

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return null;

  return { username: user.username, role: user.role as UserRole, displayName: user.displayName };
}

export async function listUsers() {
  const users = await prisma.appUser.findMany({ orderBy: { createdAt: "asc" } });
  return users.map((u) => ({
    id: u.id,
    username: u.username,
    role: u.role,
    displayName: u.displayName,
    createdAt: u.createdAt,
  }));
}

/** Hanya dipanggil dari route yang sudah melewati requireAdminAccess(). */
export async function createUser(username: string, password: string, displayName: string, role: "MAINTENANCE" | "VIEWER") {
  const passwordHash = await hashPassword(password);
  const user = await prisma.appUser.create({
    data: { username, passwordHash, role, displayName },
  });
  return { id: user.id, username: user.username, role: user.role, displayName: user.displayName };
}

export async function deleteUser(id: string) {
  const target = await prisma.appUser.findUnique({ where: { id } });
  if (!target) throw new Error("Akun tidak ditemukan.");

  if (target.role === "ADMIN") {
    const adminCount = await prisma.appUser.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) {
      throw new Error("Tidak bisa menghapus satu-satunya akun Admin yang tersisa.");
    }
  }

  await prisma.appUser.delete({ where: { id } });
}
