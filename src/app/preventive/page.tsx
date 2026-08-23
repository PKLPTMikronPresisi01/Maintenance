"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { useSessionUser } from "@/lib/useSessionUser";

interface PreventiveTask {
  id: string;
  category: "HARIAN" | "MINGGUAN" | "BULANAN";
  description: string;
  order: number;
}
interface OilType {
  id: string;
  name: string;
  usage: string | null;
}
interface OilArrival {
  id: string;
  date: string;
  oilName: string;
  quantity: string;
  notes: string | null;
}

const CATEGORY_LABEL: Record<string, string> = {
  HARIAN: "Preventive Harian",
  MINGGUAN: "Preventive Perminggu",
  BULANAN: "Preventive Perbulan",
};

export default function PreventivePage() {
  const { isManager, loading: sessionLoading } = useSessionUser();
  const [tasks, setTasks] = useState<PreventiveTask[]>([]);
  const [oilTypes, setOilTypes] = useState<OilType[]>([]);
  const [arrivals, setArrivals] = useState<OilArrival[]>([]);

  const [taskForm, setTaskForm] = useState({ category: "HARIAN", description: "" });
  const [oilForm, setOilForm] = useState({ name: "", usage: "" });
  const [arrivalForm, setArrivalForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    oilName: "",
    quantity: "",
    notes: "",
  });
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");

  async function loadAll() {
    const [tRes, oRes, aRes] = await Promise.all([
      fetch("/api/preventive-tasks"),
      fetch("/api/oil-types"),
      fetch("/api/oil-arrivals"),
    ]);
    setTasks(await tRes.json());
    setOilTypes(await oRes.json());
    setArrivals(await aRes.json());
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!taskForm.description.trim()) return;
    setSaving("task");
    const res = await fetch("/api/preventive-tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(taskForm),
    });
    setSaving("");
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Gagal menambah instruksi.");
      return;
    }
    setTaskForm({ ...taskForm, description: "" });
    loadAll();
  }

  async function handleDeleteTask(id: string) {
    if (!confirm("Hapus instruksi ini?")) return;
    await fetch(`/api/preventive-tasks/${id}`, { method: "DELETE" });
    loadAll();
  }

  async function handleAddOil(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!oilForm.name.trim()) return;
    setSaving("oil");
    const res = await fetch("/api/oil-types", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(oilForm),
    });
    setSaving("");
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Gagal menambah jenis oli.");
      return;
    }
    setOilForm({ name: "", usage: "" });
    loadAll();
  }

  async function handleDeleteOil(id: string) {
    if (!confirm("Hapus jenis oli ini?")) return;
    await fetch(`/api/oil-types/${id}`, { method: "DELETE" });
    loadAll();
  }

  async function handleAddArrival(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!arrivalForm.oilName.trim() || !arrivalForm.quantity.trim()) return;
    setSaving("arrival");
    const res = await fetch("/api/oil-arrivals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(arrivalForm),
    });
    setSaving("");
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Gagal menambah data kedatangan oli.");
      return;
    }
    setArrivalForm({ date: new Date().toISOString().slice(0, 10), oilName: "", quantity: "", notes: "" });
    loadAll();
  }

  async function handleDeleteArrival(id: string) {
    if (!confirm("Hapus data kedatangan oli ini?")) return;
    await fetch(`/api/oil-arrivals/${id}`, { method: "DELETE" });
    loadAll();
  }

  const grouped = {
    HARIAN: tasks.filter((t) => t.category === "HARIAN"),
    MINGGUAN: tasks.filter((t) => t.category === "MINGGUAN"),
    BULANAN: tasks.filter((t) => t.category === "BULANAN"),
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <p className="label-tag mb-1">Papan Instruksi</p>
        <h1 className="font-display uppercase text-2xl tracking-wide mb-6">Update Instruksi Preventive</h1>

        {!sessionLoading && isManager && (
          <div className="readonly-banner px-4 py-3 rounded-sm text-sm mb-6">
            Akun ini hanya bisa melihat instruksi preventive. Penambahan/perubahan hanya dapat dilakukan oleh tim
            maintenance.
          </div>
        )}

        {error && <p className="text-mpi-red-bright text-sm mb-4">{error}</p>}

        {/* Checklist Harian / Mingguan / Bulanan */}
        <section className="panel p-5 mb-6">
          <h2 className="font-display uppercase tracking-wide text-sm text-mpi-ash mb-4">
            Checklist Preventive Harian / Mingguan / Bulanan
          </h2>

          {!isManager && (
            <form onSubmit={handleAddTask} className="flex flex-wrap gap-3 mb-5">
              <select
                className="panel-inset px-3 py-2 rounded-sm text-sm"
                value={taskForm.category}
                onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
              >
                <option value="HARIAN">Harian</option>
                <option value="MINGGUAN">Mingguan</option>
                <option value="BULANAN">Bulanan</option>
              </select>
              <input
                className="flex-1 min-w-[240px] panel-inset px-3 py-2 rounded-sm text-sm"
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                placeholder="contoh: Cek kompresor, buang air sisa"
              />
              <button
                disabled={saving === "task"}
                className="btn-primary px-4 py-2 rounded-sm text-sm font-display uppercase tracking-wide"
              >
                {saving === "task" ? "Menyimpan..." : "Tambah"}
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(["HARIAN", "MINGGUAN", "BULANAN"] as const).map((cat) => (
              <div key={cat} className="panel-inset p-4 rounded-sm">
                <p className="label-tag mb-3">{CATEGORY_LABEL[cat]}</p>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  {grouped[cat].length === 0 && <li className="list-none text-mpi-ash">Belum ada instruksi.</li>}
                  {grouped[cat].map((t) => (
                    <li key={t.id} className="flex items-start justify-between gap-2">
                      <span>{t.description}</span>
                      {!isManager && (
                        <button
                          onClick={() => handleDeleteTask(t.id)}
                          className="text-mpi-ash hover:text-mpi-red-bright text-xs shrink-0"
                        >
                          Hapus
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Oli Mesin CNC */}
          <section className="panel p-5">
            <h2 className="font-display uppercase tracking-wide text-sm text-mpi-ash mb-4">
              Oli Mesin CNC (Jenis &amp; Kegunaan)
            </h2>

            {!isManager && (
              <form onSubmit={handleAddOil} className="flex flex-col gap-3 mb-5">
                <input
                  className="panel-inset px-3 py-2 rounded-sm text-sm"
                  value={oilForm.name}
                  onChange={(e) => setOilForm({ ...oilForm, name: e.target.value })}
                  placeholder="Nama oli, contoh: ISO VG 32"
                />
                <input
                  className="panel-inset px-3 py-2 rounded-sm text-sm"
                  value={oilForm.usage}
                  onChange={(e) => setOilForm({ ...oilForm, usage: e.target.value })}
                  placeholder="Kegunaan, contoh: Hidrolic — pakai Pertamax"
                />
                <button
                  disabled={saving === "oil"}
                  className="btn-primary px-4 py-2 rounded-sm text-sm font-display uppercase tracking-wide self-start"
                >
                  {saving === "oil" ? "Menyimpan..." : "Tambah Jenis Oli"}
                </button>
              </form>
            )}

            <div className="flex flex-col gap-2">
              {oilTypes.length === 0 && <p className="text-mpi-ash text-sm">Belum ada data.</p>}
              {oilTypes.map((o) => (
                <div key={o.id} className="panel-inset p-3 rounded-sm flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{o.name}</p>
                    {o.usage && <p className="text-xs text-mpi-ash">{o.usage}</p>}
                  </div>
                  {!isManager && (
                    <button onClick={() => handleDeleteOil(o.id)} className="text-xs text-mpi-ash hover:text-mpi-red-bright shrink-0">
                      Hapus
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Kedatangan Oli */}
          <section className="panel p-5">
            <h2 className="font-display uppercase tracking-wide text-sm text-mpi-ash mb-4">Kedatangan Oli</h2>

            {!isManager && (
              <form onSubmit={handleAddArrival} className="flex flex-col gap-3 mb-5">
                <div className="flex gap-3">
                  <input
                    type="date"
                    className="panel-inset px-3 py-2 rounded-sm text-sm flex-1"
                    value={arrivalForm.date}
                    onChange={(e) => setArrivalForm({ ...arrivalForm, date: e.target.value })}
                  />
                  <input
                    className="panel-inset px-3 py-2 rounded-sm text-sm flex-1"
                    value={arrivalForm.quantity}
                    onChange={(e) => setArrivalForm({ ...arrivalForm, quantity: e.target.value })}
                    placeholder="Jumlah, contoh: 3 Drum"
                  />
                </div>
                <input
                  className="panel-inset px-3 py-2 rounded-sm text-sm"
                  value={arrivalForm.oilName}
                  onChange={(e) => setArrivalForm({ ...arrivalForm, oilName: e.target.value })}
                  placeholder="Nama oli, contoh: Coolant"
                />
                <input
                  className="panel-inset px-3 py-2 rounded-sm text-sm"
                  value={arrivalForm.notes}
                  onChange={(e) => setArrivalForm({ ...arrivalForm, notes: e.target.value })}
                  placeholder="Catatan (opsional)"
                />
                <button
                  disabled={saving === "arrival"}
                  className="btn-primary px-4 py-2 rounded-sm text-sm font-display uppercase tracking-wide self-start"
                >
                  {saving === "arrival" ? "Menyimpan..." : "Catat Kedatangan Oli"}
                </button>
              </form>
            )}

            <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
              {arrivals.length === 0 && <p className="text-mpi-ash text-sm">Belum ada data.</p>}
              {arrivals.map((a) => (
                <div key={a.id} className="panel-inset p-3 rounded-sm flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm">
                      <span className="data-num text-mpi-ash">{a.date.slice(0, 10)}</span> — {a.oilName} ({a.quantity})
                    </p>
                    {a.notes && <p className="text-xs text-mpi-ash">{a.notes}</p>}
                  </div>
                  {!isManager && (
                    <button
                      onClick={() => handleDeleteArrival(a.id)}
                      className="text-xs text-mpi-ash hover:text-mpi-red-bright shrink-0"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
