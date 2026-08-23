"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { useSessionUser } from "@/lib/useSessionUser";

interface AppUserItem {
  id: string;
  username: string;
  role: "ADMIN" | "MAINTENANCE" | "VIEWER";
  displayName: string;
  createdAt: string;
}

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Admin (akses penuh + kelola akun)",
  MAINTENANCE: "Maintenance (bisa edit data)",
  VIEWER: "View Only",
};

const emptyForm = { username: "", password: "", displayName: "", role: "VIEWER" as "MAINTENANCE" | "VIEWER" };

export default function AdminUsersPage() {
  const { isAdmin, loading: sessionLoading } = useSessionUser();
  const [users, setUsers] = useState<AppUserItem[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/users");
    if (res.ok) setUsers(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.username.trim() || !form.password) {
      setError("Username dan password wajib diisi.");
      return;
    }
    if (form.password.length < 4) {
      setError("Password minimal 4 karakter.");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Gagal membuat akun.");
      return;
    }
    setForm(emptyForm);
    load();
  }

  async function handleDelete(u: AppUserItem) {
    if (!confirm(`Hapus akun "${u.username}"? Akun ini tidak akan bisa login lagi.`)) return;
    const res = await fetch(`/api/users/${u.id}`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      alert(d.error || "Gagal menghapus akun.");
      return;
    }
    load();
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <p className="label-tag mb-1">Admin</p>
        <h1 className="font-display uppercase text-2xl tracking-wide mb-6">Kelola Akun</h1>

        {!sessionLoading && !isAdmin && (
          <div className="readonly-banner px-4 py-3 rounded-sm text-sm mb-6">
            Hanya akun Admin yang bisa menambah/menghapus akun. Kamu bisa melihat daftar akun di bawah ini.
          </div>
        )}

        {isAdmin && (
          <form onSubmit={handleAdd} className="panel p-5 mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-tag block mb-1">Username</label>
              <input
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="contoh: supervisor"
              />
            </div>
            <div>
              <label className="label-tag block mb-1">Password</label>
              <input
                type="text"
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="minimal 4 karakter"
              />
            </div>
            <div>
              <label className="label-tag block mb-1">Nama Tampilan (opsional)</label>
              <input
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                placeholder="contoh: Pak Budi"
              />
            </div>
            <div>
              <label className="label-tag block mb-1">Peran</label>
              <select
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as "MAINTENANCE" | "VIEWER" })}
              >
                <option value="VIEWER">View Only — hanya bisa melihat</option>
                <option value="MAINTENANCE">Maintenance — bisa tambah/ubah/hapus data</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <p className="label-tag mb-2 !text-mpi-ash">
                Catatan: peran Admin tidak bisa dibuat lewat form ini — hanya kamu (Admin) yang memegang akses
                pengelolaan akun.
              </p>
              <button disabled={saving} className="btn-primary px-6 py-2 rounded-sm text-sm font-display uppercase tracking-wide">
                {saving ? "Menyimpan..." : "Tambah Akun"}
              </button>
              {error && <span className="text-mpi-red-bright text-sm ml-3">{error}</span>}
            </div>
          </form>
        )}

        <div className="panel p-4 overflow-x-auto">
          <table className="data-table w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left">Username</th>
                <th className="px-3 py-2 text-left">Nama Tampilan</th>
                <th className="px-3 py-2 text-left">Peran</th>
                <th className="px-3 py-2 text-left">Dibuat</th>
                {isAdmin && <th className="px-3 py-2 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-3 py-2 data-num">{u.username}</td>
                  <td className="px-3 py-2 text-mpi-ash">{u.displayName}</td>
                  <td className="px-3 py-2">
                    <span className={u.role === "ADMIN" ? "text-mpi-red font-medium" : "text-mpi-ash"}>
                      {ROLE_LABEL[u.role] || u.role}
                    </span>
                  </td>
                  <td className="px-3 py-2 data-num text-mpi-ash">{u.createdAt.slice(0, 10)}</td>
                  {isAdmin && (
                    <td className="px-3 py-2 text-right">
                      {u.role !== "ADMIN" && (
                        <button onClick={() => handleDelete(u)} className="text-xs btn-primary px-2 py-1 rounded-sm">
                          Hapus
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
