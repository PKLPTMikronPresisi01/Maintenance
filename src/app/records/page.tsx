"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { useSessionUser } from "@/lib/useSessionUser";

interface Machine {
  id: string;
  code: string;
  name: string | null;
}
interface Record {
  id: string;
  machineId: string;
  machine: Machine;
  date: string;
  slidewayLiter: number;
  coolantLiter: number;
  notes: string | null;
  photoData: string | null;
}

const emptyForm = {
  id: "",
  machineId: "",
  date: new Date().toISOString().slice(0, 10),
  slidewayLiter: "",
  coolantLiter: "",
  notes: "",
  photoData: "",
};

export default function RecordsPage() {
  const { isManager, loading: sessionLoading } = useSessionUser();
  const [machines, setMachines] = useState<Machine[]>([]);
  const [records, setRecords] = useState<Record[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [filterMachine, setFilterMachine] = useState("");

  async function loadAll() {
    const [mRes, rRes] = await Promise.all([fetch("/api/machines"), fetch("/api/records")]);
    setMachines(await mRes.json());
    setRecords(await rRes.json());
  }

  useEffect(() => {
    loadAll();
  }, []);

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, photoData: reader.result as string }));
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.machineId) {
      setError("Pilih mesin terlebih dahulu.");
      return;
    }
    setSaving(true);
    const payload = {
      machineId: form.machineId,
      date: form.date,
      slidewayLiter: form.slidewayLiter || 0,
      coolantLiter: form.coolantLiter || 0,
      notes: form.notes,
      photoData: form.photoData,
    };
    const url = editing ? `/api/records/${form.id}` : "/api/records";
    const method = editing ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Gagal menyimpan pencatatan.");
      return;
    }
    setForm(emptyForm);
    setEditing(false);
    loadAll();
  }

  function startEdit(r: Record) {
    setEditing(true);
    setForm({
      id: r.id,
      machineId: r.machineId,
      date: r.date.slice(0, 10),
      slidewayLiter: String(r.slidewayLiter),
      coolantLiter: String(r.coolantLiter),
      notes: r.notes || "",
      photoData: r.photoData || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus pencatatan ini?")) return;
    await fetch(`/api/records/${id}`, { method: "DELETE" });
    loadAll();
  }

  const filtered = filterMachine ? records.filter((r) => r.machineId === filterMachine) : records;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <p className="label-tag mb-1">Input &amp; Edit</p>
        <h1 className="font-display uppercase text-2xl tracking-wide mb-6">Pencatatan Harian</h1>

        {!sessionLoading && isManager && (
          <div className="readonly-banner px-4 py-3 rounded-sm text-sm mb-6">
            Akun Manager hanya bisa melihat data pencatatan. Penambahan/perubahan hanya dapat dilakukan oleh tim
            maintenance.
          </div>
        )}

        {!isManager && (
        <form onSubmit={handleSubmit} className="panel p-5 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div>
            <label className="label-tag block mb-1">Mesin</label>
            <select
              className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
              value={form.machineId}
              onChange={(e) => setForm({ ...form, machineId: e.target.value })}
              required
            >
              <option value="">Pilih mesin</option>
              {machines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code}{m.name ? ` — ${m.name}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-tag block mb-1">Tanggal</label>
            <input
              type="date"
              className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="label-tag block mb-1">Oli Slideway (L)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              className="w-full panel-inset px-3 py-2 rounded-sm text-sm data-num"
              value={form.slidewayLiter}
              onChange={(e) => setForm({ ...form, slidewayLiter: e.target.value })}
            />
          </div>
          <div>
            <label className="label-tag block mb-1">Coolant (L)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              className="w-full panel-inset px-3 py-2 rounded-sm text-sm data-num"
              value={form.coolantLiter}
              onChange={(e) => setForm({ ...form, coolantLiter: e.target.value })}
            />
          </div>
          <div className="lg:col-span-1">
            <label className="label-tag block mb-1">Foto Bukti</label>
            <input type="file" accept="image/*" onChange={handlePhoto} className="text-xs w-full" />
          </div>
          <div>
            <label className="label-tag block mb-1">Catatan</label>
            <input
              className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="opsional"
            />
          </div>

          <div className="lg:col-span-6 flex items-center gap-3">
            <button type="submit" disabled={saving} className="btn-primary px-6 py-2 rounded-sm text-sm font-display uppercase tracking-wide">
              {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah Pencatatan"}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setForm(emptyForm);
                }}
                className="btn-secondary px-4 py-2 rounded-sm text-sm"
              >
                Batal
              </button>
            )}
            {error && <span className="text-mpi-red-bright text-sm">{error}</span>}
          </div>
        </form>
        )}

        <div className="flex items-center justify-between mb-3 flex-wrap gap-3">
          <h2 className="font-display uppercase tracking-wide text-sm text-mpi-ash">Semua Pencatatan</h2>
          <select
            className="panel-inset px-3 py-1.5 rounded-sm text-sm"
            value={filterMachine}
            onChange={(e) => setFilterMachine(e.target.value)}
          >
            <option value="">Semua mesin</option>
            {machines.map((m) => (
              <option key={m.id} value={m.id}>
                {m.code}{m.name ? ` — ${m.name}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="panel p-4 overflow-x-auto">
          <table className="data-table w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left">Tanggal</th>
                <th className="px-3 py-2 text-left">No MC</th>
                <th className="px-3 py-2 text-right">Slideway (L)</th>
                <th className="px-3 py-2 text-right">Coolant (L)</th>
                <th className="px-3 py-2 text-left">Catatan</th>
                <th className="px-3 py-2 text-left">Foto</th>
                {!isManager && <th className="px-3 py-2 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={isManager ? 6 : 7} className="px-3 py-4 text-center text-mpi-ash">
                    Belum ada pencatatan.
                  </td>
                </tr>
              )}
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 data-num">{r.date.slice(0, 10)}</td>
                  <td className="px-3 py-2 data-num">{r.machine.code}</td>
                  <td className="px-3 py-2 text-right data-num">{r.slidewayLiter}</td>
                  <td className="px-3 py-2 text-right data-num">{r.coolantLiter}</td>
                  <td className="px-3 py-2 text-mpi-ash">{r.notes || "-"}</td>
                  <td className="px-3 py-2">
                    {r.photoData ? (
                      <a href={r.photoData} target="_blank" rel="noreferrer" className="text-mpi-red-bright underline text-xs">
                        Lihat
                      </a>
                    ) : (
                      <span className="text-mpi-ash text-xs">-</span>
                    )}
                  </td>
                  {!isManager && (
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <button onClick={() => startEdit(r)} className="text-xs btn-secondary px-2 py-1 rounded-sm mr-2">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(r.id)} className="text-xs btn-primary px-2 py-1 rounded-sm">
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
