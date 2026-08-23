"use client";

import { useEffect, useState } from "react";

export interface SessionUser {
  username: string;
  role: "ADMIN" | "MAINTENANCE" | "VIEWER";
  displayName: string;
}

/**
 * Ambil info user yang sedang login.
 * - isManager = true kalau read-only (akun VIEWER) — dipakai di halaman data operasional.
 * - isAdmin = true khusus akun ADMIN — dipakai di halaman Kelola Akun.
 */
export function useSessionUser() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setUser(d.user);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return {
    user,
    isManager: user?.role === "VIEWER",
    isAdmin: user?.role === "ADMIN",
    loading,
  };
}
