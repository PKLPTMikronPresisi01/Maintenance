"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { useSessionUser } from "@/lib/useSessionUser";

interface Machine {
  id: string;
  code: string;
  name: string | null;
  serialNumber: string | null;
  active: boolean;
}

const emptyForm = { code: "", name: "", serialNumber: "" };

export default function AdminMachinesPage() {
  const { isManager, loading: sessionLoading } = useSessionUser();
  const [machines, setMachines] = useState<Machine[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/machines?all=1");
    setMachines(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.code.trim()) {
      setError("Nomor mesin wajib diisi.");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/machines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Gagal menambah mesin.");
      return;
    }
    setForm(emptyForm);
    load();
  }

  async function toggleActive(m: Machine) {
    await fetch(`/api/machines/${m.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: m.code, name: m.name, serialNumber: m.serialNumber, active: !m.active }),
    });
    load();
  }

  async function handleDelete(m: Machine) {
    if (
      !confirm(
        `Hapus mesin ${m.code}? Seluruh riwayat pencatatan & status mesin ini akan ikut terhapus permanen. Pertimbangkan menonaktifkan saja jika hanya ingin menyembunyikannya.`
      )
    )
      return;
    await fetch(`/api/machines/${m.id}`, { method: "DELETE" });
    load();
  }

  async function handleEdit(m: Machine) {
    const newCode = prompt("Nomor mesin:", m.code);
    if (newCode === null) return;
    const newName = prompt("Nama mesin (opsional):", m.name || "");
    if (newName === null) return;
    const newSerial = prompt("Nomor seri (opsional):", m.serialNumber || "");
    if (newSerial === null) return;

    const res = await fetch(`/api/machines/${m.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: newCode, name: newName, serialNumber: newSerial, active: m.active }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      alert(d.error || "Gagal mengubah data mesin.");
    }
    load();
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <p className="label-tag mb-1">Admin</p>
        <h1 className="font-display uppercase text-2xl tracking-wide mb-6">Kelola Daftar Mesin</h1>

        {!sessionLoading && isManager && (
          <div className="readonly-banner px-4 py-3 rounded-sm text-sm mb-6">
            Akun Manager hanya bisa melihat daftar mesin. Penambahan/perubahan mesin hanya dapat dilakukan oleh tim
            maintenance.
          </div>
        )}

        {!isManager && (
          <form onSubmit={handleAdd} className="panel p-5 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label-tag block mb-1">Nomor Mesin</label>
              <input
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="MC 40"
              />
            </div>
            <div>
              <label className="label-tag block mb-1">Nama Mesin (opsional)</label>
              <input
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="contoh: CNC Milling Makino"
              />
            </div>
            <div>
              <label className="label-tag block mb-1">Nomor Seri (opsional)</label>
              <input
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.serialNumber}
                onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                placeholder="contoh: SN-2019-00231"
              />
            </div>
            <div className="flex items-end">
              <button disabled={saving} className="btn-primary px-6 py-2 rounded-sm text-sm font-display uppercase tracking-wide w-full">
                {saving ? "Menyimpan..." : "Tambah Mesin"}
              </button>
            </div>
            {error && <span className="text-mpi-red-bright text-sm lg:col-span-4">{error}</span>}
          </form>
        )}

        <div className="panel p-4 overflow-x-auto">
          <table className="data-table w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left">Nomor Mesin</th>
                <th className="px-3 py-2 text-left">Nama Mesin</th>
                <th className="px-3 py-2 text-left">Nomor Seri</th>
                <th className="px-3 py-2 text-left">Status</th>
                {!isManager && <th className="px-3 py-2 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {machines.length === 0 && (
                <tr>
                  <td colSpan={isManager ? 4 : 5} className="px-3 py-4 text-center text-mpi-ash">
                    Belum ada mesin.
                  </td>
                </tr>
              )}
              {machines.map((m) => (
                <tr key={m.id}>
                  <td className="px-3 py-2 data-num">{m.code}</td>
                  <td className="px-3 py-2 text-mpi-ash">{m.name || "-"}</td>
                  <td className="px-3 py-2 data-num text-mpi-ash">{m.serialNumber || "-"}</td>
                  <td className="px-3 py-2">
                    <span className={m.active ? "text-mpi-green" : "text-mpi-ash"}>
                      {m.active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  {!isManager && (
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <button onClick={() => handleEdit(m)} className="text-xs btn-secondary px-2 py-1 rounded-sm mr-2">
                        Edit
                      </button>
                      <button onClick={() => toggleActive(m)} className="text-xs btn-secondary px-2 py-1 rounded-sm mr-2">
                        {m.active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                      <button onClick={() => handleDelete(m)} className="text-xs btn-primary px-2 py-1 rounded-sm">
                        Hapus
                      </button>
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
