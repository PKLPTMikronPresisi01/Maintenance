"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { useSessionUser } from "@/lib/useSessionUser";

interface Machine {
  id: string;
  code: string;
  name: string | null;
}
interface SparePartRequestItem {
  id: string;
  partName: string;
  quantity: number;
  unit: string;
  machineId: string | null;
  machine: Machine | null;
  reason: string | null;
  status: "DIAJUKAN" | "DIPROSES" | "SELESAI";
  requestedBy: string | null;
  requestDate: string;
}

const STATUS_LABEL: Record<string, string> = {
  DIAJUKAN: "Diajukan",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
};

const emptyForm = {
  partName: "",
  quantity: "1",
  unit: "pcs",
  machineId: "",
  reason: "",
};

export default function SparePartsPage() {
  const { isManager, loading: sessionLoading } = useSessionUser();
  const [machines, setMachines] = useState<Machine[]>([]);
  const [requests, setRequests] = useState<SparePartRequestItem[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadAll() {
    const [mRes, rRes] = await Promise.all([fetch("/api/machines"), fetch("/api/spareparts")]);
    setMachines(await mRes.json());
    setRequests(await rRes.json());
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.partName.trim()) {
      setError("Nama spare part wajib diisi.");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/spareparts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Gagal menambah pengajuan.");
      return;
    }
    setForm(emptyForm);
    loadAll();
  }

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/spareparts/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadAll();
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus pengajuan spare part ini?")) return;
    await fetch(`/api/spareparts/${id}`, { method: "DELETE" });
    loadAll();
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <p className="label-tag mb-1">Kebutuhan Sparepart</p>
        <h1 className="font-display uppercase text-2xl tracking-wide mb-6">Pengajuan Spare Part</h1>

        {!sessionLoading && isManager && (
          <div className="readonly-banner px-4 py-3 rounded-sm text-sm mb-6">
            Akun Manager hanya bisa melihat daftar pengajuan spare part. Penambahan hanya dapat dilakukan oleh tim
            maintenance.
          </div>
        )}

        {!isManager && (
          <form
            onSubmit={handleSubmit}
            className="panel p-5 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
          >
            <div className="lg:col-span-2">
              <label className="label-tag block mb-1">Nama Spare Part</label>
              <input
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.partName}
                onChange={(e) => setForm({ ...form, partName: e.target.value })}
                placeholder="contoh: Seal pompa coolant"
                required
              />
            </div>
            <div>
              <label className="label-tag block mb-1">Jumlah</label>
              <input
                type="number"
                min="1"
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm data-num"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </div>
            <div>
              <label className="label-tag block mb-1">Satuan</label>
              <input
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="pcs / liter / set"
              />
            </div>
            <div>
              <label className="label-tag block mb-1">Untuk Mesin (opsional)</label>
              <select
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.machineId}
                onChange={(e) => setForm({ ...form, machineId: e.target.value })}
              >
                <option value="">Umum / tidak spesifik</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code}{m.name ? ` — ${m.name}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-5">
              <label className="label-tag block mb-1">Alasan/Catatan (opsional)</label>
              <input
                className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="contoh: seal lama sudah aus dan bocor"
              />
            </div>
            <div className="lg:col-span-5">
              <button
                disabled={saving}
                className="btn-primary px-6 py-2 rounded-sm text-sm font-display uppercase tracking-wide"
              >
                {saving ? "Menyimpan..." : "Ajukan Spare Part"}
              </button>
              {error && <span className="text-mpi-red-bright text-sm ml-3">{error}</span>}
            </div>
          </form>
        )}

        <div className="panel p-4 overflow-x-auto">
          <table className="data-table w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left">Tanggal</th>
                <th className="px-3 py-2 text-left">Nama Part</th>
                <th className="px-3 py-2 text-right">Jumlah</th>
                <th className="px-3 py-2 text-left">Mesin</th>
                <th className="px-3 py-2 text-left">Catatan</th>
                <th className="px-3 py-2 text-left">Diajukan Oleh</th>
                <th className="px-3 py-2 text-left">Status</th>
                {!isManager && <th className="px-3 py-2 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 && (
                <tr>
                  <td colSpan={isManager ? 7 : 8} className="px-3 py-4 text-center text-mpi-ash">
                    Belum ada pengajuan spare part.
                  </td>
                </tr>
              )}
              {requests.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 data-num">{r.requestDate.slice(0, 10)}</td>
                  <td className="px-3 py-2">{r.partName}</td>
                  <td className="px-3 py-2 text-right data-num">
                    {r.quantity} {r.unit}
                  </td>
                  <td className="px-3 py-2 data-num">{r.machine?.code || "-"}</td>
                  <td className="px-3 py-2 text-mpi-ash">{r.reason || "-"}</td>
                  <td className="px-3 py-2 text-mpi-ash">{r.requestedBy || "-"}</td>
                  <td className="px-3 py-2">
                    {isManager ? (
                      <span>{STATUS_LABEL[r.status]}</span>
                    ) : (
                      <select
                        value={r.status}
                        onChange={(e) => updateStatus(r.id, e.target.value)}
                        className="panel-inset px-2 py-1 rounded-sm text-xs"
                      >
                        <option value="DIAJUKAN">Diajukan</option>
                        <option value="DIPROSES">Diproses</option>
                        <option value="SELESAI">Selesai</option>
                      </select>
                    )}
                  </td>
                  {!isManager && (
                    <td className="px-3 py-2 text-right">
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
