"use client";

import { useEffect, useMemo, useState } from "react";
import Navbar from "@/components/Navbar";
import ParetoChart from "@/components/ParetoChart";
import { useSessionUser } from "@/lib/useSessionUser";

interface Occurrence {
  id: string;
  category: { id: string; name: string };
  date: string;
  count: number;
  notes: string | null;
}

const COMMON_CATEGORIES = [
  "Tool changer macet",
  "Amplifier overload",
  "Akurasi rotary tidak sesuai",
  "Kabel encoder putus",
  "Kebocoran oli",
  "Alarm servo",
];

export default function IssuesPage() {
  const { isManager, loading: sessionLoading } = useSessionUser();
  const [occurrences, setOccurrences] = useState<Occurrence[]>([]);
  const [categoryName, setCategoryName] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [count, setCount] = useState("1");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/issues");
    setOccurrences(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of occurrences) {
      map.set(o.category.name, (map.get(o.category.name) || 0) + o.count);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [occurrences]);

  const top5 = useMemo(() => [...chartData].sort((a, b) => b.count - a.count).slice(0, 5), [chartData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryName.trim()) return;
    setSaving(true);
    await fetch("/api/issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryName, date, count, notes }),
    });
    setSaving(false);
    setCategoryName("");
    setCount("1");
    setNotes("");
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus catatan ini?")) return;
    await fetch(`/api/issues/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <p className="label-tag mb-1">Analisis Pareto</p>
        <h1 className="font-display uppercase text-2xl tracking-wide mb-6">Top 5 Issue Mesin</h1>

        {!sessionLoading && isManager && (
          <div className="readonly-banner px-4 py-3 rounded-sm text-sm mb-6">
            Akun Manager hanya bisa melihat data analisis masalah. Pencatatan kejadian baru hanya dapat dilakukan
            oleh tim maintenance.
          </div>
        )}

        {!isManager && (
        <form onSubmit={handleSubmit} className="panel p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label className="label-tag block mb-1">Kategori Masalah</label>
            <input
              className="w-full panel-inset px-3 py-2 rounded-sm text-sm mb-1"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="contoh: Tool changer macet"
              list="common-categories"
              required
            />
            <datalist id="common-categories">
              {COMMON_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label-tag block mb-1">Tanggal</label>
            <input
              type="date"
              className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="label-tag block mb-1">Jumlah Kejadian</label>
            <input
              type="number"
              min="1"
              className="w-full panel-inset px-3 py-2 rounded-sm text-sm data-num"
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </div>
          <div>
            <label className="label-tag block mb-1">Catatan</label>
            <input
              className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="opsional"
            />
          </div>
          <div className="lg:col-span-5">
            <button disabled={saving} className="btn-primary px-6 py-2 rounded-sm text-sm font-display uppercase tracking-wide">
              {saving ? "Menyimpan..." : "Catat Kejadian"}
            </button>
          </div>
        </form>
        )}

        <section className="panel p-5 mb-6">
          <h2 className="font-display uppercase tracking-wide text-sm text-mpi-ash mb-4">Diagram Pareto</h2>
          <ParetoChart data={chartData} />
        </section>

        <section className="panel p-5 mb-6">
          <h2 className="font-display uppercase tracking-wide text-sm text-mpi-ash mb-4">Top 5 Issue Prioritas</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {top5.map((t, i) => (
              <li key={t.name} className="panel-inset p-4 rounded-sm">
                <p className="data-num text-mpi-red-bright text-2xl font-semibold mb-1">#{i + 1}</p>
                <p className="text-sm">{t.name}</p>
                <p className="label-tag mt-1">{t.count} kejadian</p>
              </li>
            ))}
            {top5.length === 0 && <p className="text-mpi-ash text-sm">Belum ada data.</p>}
          </ol>
        </section>

        <section className="panel p-5">
          <h2 className="font-display uppercase tracking-wide text-sm text-mpi-ash mb-4">Riwayat Pencatatan Masalah</h2>
          <div className="overflow-x-auto">
            <table className="data-table w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left">Tanggal</th>
                  <th className="px-3 py-2 text-left">Kategori</th>
                  <th className="px-3 py-2 text-right">Jumlah</th>
                  <th className="px-3 py-2 text-left">Catatan</th>
                  {!isManager && <th className="px-3 py-2 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {occurrences.length === 0 && (
                  <tr>
                    <td colSpan={isManager ? 4 : 5} className="px-3 py-4 text-center text-mpi-ash">
                      Belum ada data.
                    </td>
                  </tr>
                )}
                {occurrences.map((o) => (
                  <tr key={o.id}>
                    <td className="px-3 py-2 data-num">{o.date.slice(0, 10)}</td>
                    <td className="px-3 py-2">{o.category.name}</td>
                    <td className="px-3 py-2 text-right data-num">{o.count}</td>
                    <td className="px-3 py-2 text-mpi-ash">{o.notes || "-"}</td>
                    {!isManager && (
                      <td className="px-3 py-2 text-right">
                        <button onClick={() => handleDelete(o.id)} className="text-xs btn-primary px-2 py-1 rounded-sm">
                          Hapus
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
