"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";

interface WeeklyRow {
  machineCode: string;
  coolantLiter: number;
  coolantDateRange: string;
  slidewayLiter: number;
  slidewayDateRange: string;
}
interface WeekOption {
  key: string;
  label: string;
}

export default function WeeklyReportPage() {
  const [week, setWeek] = useState<string>("");
  const [label, setLabel] = useState("");
  const [rows, setRows] = useState<WeeklyRow[]>([]);
  const [weeks, setWeeks] = useState<WeekOption[]>([]);
  const [loading, setLoading] = useState(true);

  async function load(weekParam?: string) {
    setLoading(true);
    const url = weekParam ? `/api/reports/weekly?week=${weekParam}` : "/api/reports/weekly";
    const res = await fetch(url);
    const data = await res.json();
    setWeek(data.week);
    setLabel(data.label);
    setRows(data.rows);
    setWeeks(data.availableWeeks);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const totalCoolant = rows.reduce((s, r) => s + r.coolantLiter, 0);
  const totalSlideway = rows.reduce((s, r) => s + r.slidewayLiter, 0);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <p className="label-tag mb-1">Rekap Otomatis</p>
        <h1 className="font-display uppercase text-2xl tracking-wide mb-6">Laporan Mingguan</h1>

        <div className="panel p-5 mb-6 flex flex-wrap items-end gap-4 justify-between">
          <div>
            <label className="label-tag block mb-1">Pilih Minggu</label>
            <select
              className="panel-inset px-3 py-2 rounded-sm text-sm min-w-[220px]"
              value={week}
              onChange={(e) => load(e.target.value)}
            >
              {weeks.map((w) => (
                <option key={w.key} value={w.key}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3">
            <a
              href={`/api/reports/weekly/pdf?week=${week}`}
              className="btn-primary px-4 py-2 rounded-sm text-sm font-display uppercase tracking-wide"
            >
              Export PDF (minggu ini)
            </a>
            <a
              href={`/api/reports/weekly/pdf?all=1`}
              className="btn-secondary px-4 py-2 rounded-sm text-sm font-display uppercase tracking-wide"
            >
              Export PDF (semua minggu)
            </a>
            <a
              href={`/api/reports/export/excel`}
              className="btn-secondary px-4 py-2 rounded-sm text-sm font-display uppercase tracking-wide"
            >
              Export Excel
            </a>
          </div>
        </div>

        <div className="panel p-6">
          <div className="text-center mb-6">
            <p className="font-display uppercase text-lg tracking-wide text-mpi-red">
              Maintenance Schedule Coolant dan Slideway Preventive
            </p>
            <p className="label-tag mt-1">Periode: {label}</p>
          </div>

          {loading ? (
            <p className="text-mpi-ash text-center py-8">Memuat data...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full text-sm border-collapse">
                <thead>
                  <tr>
                    <th className="px-3 py-2">No MC</th>
                    <th className="px-3 py-2">Topup Coolant Mingguan (Liter)</th>
                    <th className="px-3 py-2">Tanggal Topup</th>
                    <th className="px-3 py-2">Topup Slideway Mingguan (Liter)</th>
                    <th className="px-3 py-2">Tanggal Topup</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.machineCode}>
                      <td className="px-3 py-2 text-center data-num">{r.machineCode}</td>
                      <td className="px-3 py-2 text-center data-num">
                        {r.coolantLiter > 0 ? `${r.coolantLiter} Liter` : "-"}
                      </td>
                      <td className="px-3 py-2 text-center text-mpi-ash">{r.coolantDateRange}</td>
                      <td className="px-3 py-2 text-center data-num">
                        {r.slidewayLiter > 0 ? `${r.slidewayLiter} Liter` : "-"}
                      </td>
                      <td className="px-3 py-2 text-center text-mpi-ash">{r.slidewayDateRange}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="font-semibold">
                    <td className="px-3 py-2 text-center">Total</td>
                    <td className="px-3 py-2 text-center data-num">{totalCoolant.toFixed(1)} Liter</td>
                    <td className="px-3 py-2" />
                    <td className="px-3 py-2 text-center data-num">{totalSlideway.toFixed(1)} Liter</td>
                    <td className="px-3 py-2" />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
