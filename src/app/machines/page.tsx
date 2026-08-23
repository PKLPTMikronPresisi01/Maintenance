"use client";

import { useEffect, useMemo, useState } from "react";
import Navbar from "@/components/Navbar";
import { useSessionUser } from "@/lib/useSessionUser";

interface Machine {
  id: string;
  code: string;
  name: string | null;
}
interface StatusLog {
  id: string;
  machineId: string;
  machine: Machine;
  status: "NORMAL" | "BERMASALAH";
  problem: string | null;
  solution: string | null;
  reportedDate: string;
  resolvedDate: string | null;
  photoData: string | null;
  createdAt: string;
}

function formatDuration(startIso: string, endIso: string) {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  const days = ms / (1000 * 60 * 60 * 24);
  if (days < 1) {
    const hours = Math.max(1, Math.round(days * 24));
    return `${hours} jam`;
  }
  return `${days.toFixed(1)} hari`;
}

export default function MachinesPage() {
  const { isManager, loading: sessionLoading } = useSessionUser();
  const [machines, setMachines] = useState<Machine[]>([]);
  const [logs, setLogs] = useState<StatusLog[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [status, setStatus] = useState<"NORMAL" | "BERMASALAH">("BERMASALAH");
  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [reportedDate, setReportedDate] = useState(new Date().toISOString().slice(0, 10));
  const [photoData, setPhotoData] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  async function loadAll() {
    const [mRes, lRes] = await Promise.all([fetch("/api/machines"), fetch("/api/status")]);
    const m = await mRes.json();
    setMachines(m);
    setLogs(await lRes.json());
    if (!selected && m.length) setSelected(m[0].id);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const latestByMachine = useMemo(() => {
    const map = new Map<string, StatusLog>();
    for (const l of logs) {
      if (!map.has(l.machineId)) map.set(l.machineId, l);
    }
    return map;
  }, [logs]);

  const selectedLogs = logs.filter((l) => l.machineId === selected);

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoData(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!selected) {
      setError("Pilih mesin terlebih dahulu.");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        machineId: selected,
        status,
        problem: status === "BERMASALAH" ? problem : null,
        solution: status === "BERMASALAH" ? solution : null,
        reportedDate,
        photoData,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Gagal menyimpan status.");
      return;
    }
    setProblem("");
    setSolution("");
    setPhotoData("");
    loadAll();
  }

  async function handleResolve(id: string) {
    setResolvingId(id);
    const res = await fetch(`/api/status/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: "{}" });
    setResolvingId(null);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      alert(d.error || "Gagal menandai perbaikan selesai.");
      return;
    }
    loadAll();
  }

  async function handleDeleteLog(id: string) {
    if (!confirm("Hapus log ini?")) return;
    await fetch(`/api/status/${id}`, { method: "DELETE" });
    loadAll();
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <p className="label-tag mb-1">Status &amp; Riwayat</p>
        <h1 className="font-display uppercase text-2xl tracking-wide mb-6">Status &amp; Solusi Mesin</h1>

        {!sessionLoading && isManager && (
          <div className="readonly-banner px-4 py-3 rounded-sm text-sm mb-6">
            Akun Manager hanya bisa melihat status &amp; riwayat mesin. Penambahan status baru hanya dapat dilakukan
            oleh tim maintenance.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
          <div className="panel p-4 h-fit">
            <p className="label-tag mb-3">Pilih Mesin</p>
            <div className="flex flex-col gap-1 max-h-[520px] overflow-y-auto pr-1">
              {machines.map((m) => {
                const log = latestByMachine.get(m.id);
                const isProblem = log?.status === "BERMASALAH";
                return (
                  <button
                    key={m.id}
                    onClick={() => setSelected(m.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-sm text-sm text-left transition ${
                      selected === m.id ? "bg-mpi-red text-white" : "hover:bg-mpi-steel text-mpi-paper"
                    }`}
                  >
                    <span className={`led ${isProblem ? "led-red" : "led-green"}`} />
                    <span className="flex flex-col items-start leading-tight">
                      <span className="data-num">{m.code}</span>
                      {m.name && <span className="text-[0.7rem] opacity-80">{m.name}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-6">
            {!isManager && (
              <form onSubmit={handleSubmit} className="panel p-5">
                <p className="label-tag mb-3">
                  Tandai Status — <span className="text-mpi-paper">{machines.find((m) => m.id === selected)?.code}</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="label-tag block mb-1">Status</label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setStatus("NORMAL")}
                        className={`flex-1 py-2 rounded-sm text-sm font-medium border ${
                          status === "NORMAL" ? "bg-mpi-green/20 border-mpi-green text-mpi-green" : "border-mpi-line text-mpi-ash"
                        }`}
                      >
                        Normal
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatus("BERMASALAH")}
                        className={`flex-1 py-2 rounded-sm text-sm font-medium border ${
                          status === "BERMASALAH"
                            ? "bg-mpi-red/20 border-mpi-red text-mpi-red-bright"
                            : "border-mpi-line text-mpi-ash"
                        }`}
                      >
                        Bermasalah
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="label-tag block mb-1">Tanggal Dilaporkan</label>
                    <input
                      type="date"
                      className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                      value={reportedDate}
                      onChange={(e) => setReportedDate(e.target.value)}
                    />
                  </div>
                </div>

                {status === "BERMASALAH" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="label-tag block mb-1">Deskripsi Masalah</label>
                      <textarea
                        className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                        rows={3}
                        value={problem}
                        onChange={(e) => setProblem(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label-tag block mb-1">Solusi Penanganan</label>
                      <textarea
                        className="w-full panel-inset px-3 py-2 rounded-sm text-sm"
                        rows={3}
                        value={solution}
                        onChange={(e) => setSolution(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="mb-4">
                  <label className="label-tag block mb-1">Foto Bukti (opsional)</label>
                  <input type="file" accept="image/*" onChange={handlePhoto} className="text-xs" />
                </div>

                {error && <p className="text-mpi-red-bright text-sm mb-3">{error}</p>}

                <button disabled={saving} type="submit" className="btn-primary px-6 py-2 rounded-sm text-sm font-display uppercase tracking-wide">
                  {saving ? "Menyimpan..." : "Simpan Log Status"}
                </button>
              </form>
            )}

            <div className="panel p-5">
              <p className="label-tag mb-3">Riwayat Status &amp; Solusi</p>
              <div className="flex flex-col gap-3">
                {selectedLogs.length === 0 && <p className="text-mpi-ash text-sm">Belum ada riwayat untuk mesin ini.</p>}
                {selectedLogs.map((l) => {
                  const ongoing = l.status === "BERMASALAH" && !l.resolvedDate;
                  const resolved = l.status === "BERMASALAH" && !!l.resolvedDate;
                  return (
                    <div key={l.id} className="panel-inset p-4 rounded-sm">
                      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                        <span className="flex items-center gap-2 text-sm">
                          <span className={`led ${l.status === "NORMAL" ? "led-green" : "led-red"}`} />
                          <span className="font-medium">{l.status === "NORMAL" ? "Normal" : "Bermasalah"}</span>
                        </span>
                        <span className="data-num text-xs text-mpi-ash">{l.reportedDate.slice(0, 10)}</span>
                      </div>
                      {l.problem && <p className="text-sm mb-1"><span className="text-mpi-ash">Masalah:</span> {l.problem}</p>}
                      {l.solution && <p className="text-sm mb-1"><span className="text-mpi-ash">Solusi:</span> {l.solution}</p>}

                      {ongoing && (
                        <p className="text-sm mb-1 text-mpi-red-bright">
                          Sedang berlangsung — sudah {formatDuration(l.reportedDate, new Date().toISOString())} sejak dilaporkan
                        </p>
                      )}
                      {resolved && (
                        <p className="text-sm mb-1 text-mpi-green">
                          Selesai diperbaiki {l.resolvedDate!.slice(0, 10)} — lama kerusakan {formatDuration(l.reportedDate, l.resolvedDate!)}
                        </p>
                      )}

                      {l.photoData && (
                        <a href={l.photoData} target="_blank" rel="noreferrer" className="text-mpi-red-bright underline text-xs">
                          Lihat foto bukti
                        </a>
                      )}

                      {!isManager && (
                        <div className="flex items-center justify-end gap-3 mt-2">
                          {ongoing && (
                            <button
                              onClick={() => handleResolve(l.id)}
                              disabled={resolvingId === l.id}
                              className="text-xs btn-primary px-2 py-1 rounded-sm"
                            >
                              {resolvingId === l.id ? "Menyimpan..." : "Selesai Perbaikan"}
                            </button>
                          )}
                          <button onClick={() => handleDeleteLog(l.id)} className="text-xs text-mpi-ash hover:text-mpi-red-bright">
                            Hapus
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
