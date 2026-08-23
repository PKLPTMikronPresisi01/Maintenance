"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/records", label: "Pencatatan Harian" },
  { href: "/machines", label: "Status & Solusi" },
  { href: "/reports/weekly", label: "Laporan Mingguan" },
  { href: "/issues", label: "Top Issue" },
  { href: "/spareparts", label: "Spare Part" },
  { href: "/preventive", label: "Instruksi Preventive" },
  { href: "/admin/machines", label: "Admin Mesin" },
  { href: "/admin/users", label: "Kelola Akun" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<{ username: string; role: string; displayName: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setMe(d.user));
  }, []);

  // Tutup menu mobile otomatis setiap kali pindah halaman
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="bg-mpi-charcoal-light border-b border-mpi-line sticky top-0 z-30">
      <div className="hazard-strip" style={{ height: 4 }} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-6">
        <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
          <Image src="/logo-mpi.png" alt="Logo MPI" width={40} height={28} />
          <div className="leading-tight">
            <p className="font-display uppercase text-sm tracking-wide">PT MPI</p>
            <p className="label-tag !text-[0.6rem]">Preventive Maintenance</p>
          </div>
        </Link>

        {/* Nav links — tampil penuh di layar lebar */}
        <nav className="hidden md:flex flex-wrap gap-1 text-sm flex-1">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                "px-3 py-1.5 rounded-sm transition-colors font-medium",
                pathname === link.href
                  ? "bg-mpi-red text-white"
                  : "text-mpi-ash hover:text-mpi-paper hover:bg-mpi-steel"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0 ml-auto">
          {me && (
            <span className="label-tag !text-[0.65rem]">
              {me.displayName} &middot; {me.role === "ADMIN" ? "Admin" : me.role === "VIEWER" ? "View Only" : "Maintenance"}
            </span>
          )}
          <button onClick={handleLogout} className="btn-secondary px-3 py-1.5 rounded-sm text-sm">
            Keluar
          </button>
        </div>

        {/* Tombol hamburger — tampil di layar kecil (HP) */}
        <button
          onClick={() => setMenuOpen((o) => !o)}
          className="md:hidden ml-auto btn-secondary p-2 rounded-sm shrink-0"
          aria-label="Buka menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </div>

      {/* Menu dropdown mobile */}
      {menuOpen && (
        <nav className="md:hidden border-t border-mpi-line px-4 py-3 flex flex-col gap-1">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                "px-3 py-2.5 rounded-sm transition-colors font-medium text-sm",
                pathname === link.href
                  ? "bg-mpi-red text-white"
                  : "text-mpi-ash hover:text-mpi-paper hover:bg-mpi-steel"
              )}
            >
              {link.label}
            </Link>
          ))}
          <div className="border-t border-mpi-line mt-2 pt-3 flex items-center justify-between">
            {me && (
              <span className="label-tag !text-[0.65rem]">
                {me.displayName} &middot; {me.role === "ADMIN" ? "Admin" : me.role === "VIEWER" ? "View Only" : "Maintenance"}
              </span>
            )}
            <button onClick={handleLogout} className="btn-secondary px-3 py-1.5 rounded-sm text-sm">
              Keluar
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}

