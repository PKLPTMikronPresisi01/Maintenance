"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import Link from "next/link";

interface StatusItem {
  id: string;
  code: string;
  status: "NORMAL" | "BERMASALAH";
  problem: string | null;
  reportedDate: string | null;
}

interface DashboardData {
  totalMachines: number;
  bermasalahCount: number;
  weeklyCoolant: number;
  weeklySlideway: number;
  statusGrid: StatusItem[];
  latestRecords: any[];
}

interface PreventiveTask {
  id: string;
  category: "HARIAN" | "MINGGUAN" | "BULANAN";
  description: string;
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

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<PreventiveTask[]>([]);
  const [oilTypes, setOilTypes] = useState<OilType[]>([]);
  const [arrivals, setArrivals] = useState<OilArrival[]>([]);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      });
    fetch("/api/preventive-tasks")
      .then((r) => r.json())
      .then(setTasks);
    fetch("/api/oil-types")
      .then((r) => r.json())
      .then(setOilTypes);
    fetch("/api/oil-arrivals")
      .then((r) => r.json())
      .then((d) => setArrivals(d.slice(0, 6)));
  }, []);

  const grouped = {
    HARIAN: tasks.filter((t) => t.category === "HARIAN"),
    MINGGUAN: tasks.filter((t) => t.category === "MINGGUAN"),
    BULANAN: tasks.filter((t) => t.category === "BULANAN"),
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <p className="label-tag mb-1">Ringkasan Sistem</p>
            <h1 className="font-display uppercase text-2xl tracking-wide">Dashboard</h1>
          </div>
        </div>

        {loading || !data ? (
          <p className="text-mpi-ash">Memuat data...</p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <SummaryCard label="Total Mesin" value={data.totalMachines} unit="unit" />
              <SummaryCard
                label="Mesin Bermasalah"
                value={data.bermasalahCount}
                unit="unit"
                accent={data.bermasalahCount > 0 ? "red" : "green"}
              />
              <SummaryCard label="Coolant Minggu Ini" value={data.weeklyCoolant.toFixed(1)} unit="liter" />
              <SummaryCard label="Slideway Minggu Ini" value={data.weeklySlideway.toFixed(1)} unit="liter" />
            </div>

            <section className="panel p-5 mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display uppercase tracking-wide text-sm text-mpi-ash">
                  Panel Indikator Status Mesin
                </h2>
                <div className="flex items-center gap-4 text-xs text-mpi-ash">
                  <span className="flex items-center gap-1.5">
                    <span className="led led-green" /> Normal
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="led led-red" /> Bermasalah
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 gap-3">
                {data.statusGrid.map((m) => (
                  <Link
                    href="/machines"
                    key={m.id}
                    className="panel-inset flex flex-col items-center justify-center py-3 rounded-sm hover:border-mpi-red/60 border border-transparent transition"
                    title={m.problem || "Normal"}
                  >
                    <span className={`led ${m.status === "NORMAL" ? "led-green" : "led-red"} mb-2`} />
                    <span className="data-num text-xs">{m.code}</span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="panel p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display uppercase tracking-wide text-sm text-mpi-ash">
                  Instruksi Preventive Maintenance
                </h2>
                <Link href="/preventive" className="text-xs text-mpi-red hover:underline">
                  Update data →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                {(["HARIAN", "MINGGUAN", "BULANAN"] as const).map((cat) => (
                  <div key={cat} className="panel-inset p-4 rounded-sm">
                    <p className="label-tag mb-3">{CATEGORY_LABEL[cat]}</p>
                    <ol className="list-decimal list-inside space-y-1.5 text-sm">
                      {grouped[cat].length === 0 && <li className="list-none text-mpi-ash">Belum ada instruksi.</li>}
                      {grouped[cat].map((t) => (
                        <li key={t.id}>{t.description}</li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="panel-inset p-4 rounded-sm">
                  <p className="label-tag mb-3">Oli Mesin CNC (Jenis &amp; Kegunaan)</p>
                  <div className="flex flex-col gap-2 text-sm">
                    {oilTypes.length === 0 && <p className="text-mpi-ash">Belum ada data.</p>}
                    {oilTypes.map((o) => (
                      <div key={o.id}>
                        <span className="font-medium">{o.name}</span>
                        {o.usage && <span className="text-mpi-ash"> — {o.usage}</span>}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="panel-inset p-4 rounded-sm">
                  <p className="label-tag mb-3">Kedatangan Oli Terbaru</p>
                  <div className="flex flex-col gap-2 text-sm">
                    {arrivals.length === 0 && <p className="text-mpi-ash">Belum ada data.</p>}
                    {arrivals.map((a) => (
                      <div key={a.id}>
                        <span className="data-num text-mpi-ash">{a.date.slice(0, 10)}</span> — {a.oilName} (
                        {a.quantity})
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  unit,
  accent,
}: {
  label: string;
  value: string | number;
  unit: string;
  accent?: "red" | "green";
}) {
  return (
    <div className="panel p-5">
      <p className="label-tag mb-2">{label}</p>
      <p
        className={`data-num text-3xl font-semibold ${
          accent === "red" ? "text-mpi-red-bright" : accent === "green" ? "text-mpi-green" : "text-mpi-paper"
        }`}
      >
        {value}
        <span className="text-sm text-mpi-ash ml-1 font-body">{unit}</span>
      </p>
    </div>
  );
}

