/**
 * Utilitas pengelompokan mingguan (Senin - Minggu) untuk rekap Coolant & Slideway.
 */

export function startOfWeekMonday(date: Date): Date {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay(); // 0 = Minggu, 1 = Senin, ...
  const diff = day === 0 ? -6 : 1 - day; // mundur ke Senin
  d.setUTCDate(d.getUTCDate() + diff);
  return d;
}

export function endOfWeekSunday(mondayStart: Date): Date {
  const d = new Date(mondayStart);
  d.setUTCDate(d.getUTCDate() + 6);
  return d;
}

/** Kunci unik minggu, contoh: "2026-07-06" (tanggal Senin awal minggu). */
export function weekKey(date: Date): string {
  const monday = startOfWeekMonday(date);
  return monday.toISOString().slice(0, 10);
}

/** Format tanggal pendek ala dokumen referensi: 28/6/26 */
export function formatShortDate(date: Date): string {
  const d = date.getUTCDate();
  const m = date.getUTCMonth() + 1;
  const y = date.getUTCFullYear() % 100;
  return `${d}/${m}/${y}`;
}

/** Format rentang tanggal ala dokumen referensi: "28/6/26 - 4/7/26" */
export function formatWeekRange(weekKeyStr: string): string {
  const monday = new Date(weekKeyStr + "T00:00:00.000Z");
  const sunday = endOfWeekSunday(monday);
  return `${formatShortDate(monday)} - ${formatShortDate(sunday)}`;
}

export function formatDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export interface WeekOption {
  key: string;
  label: string; // "6 - 12 Jul 2026"
  range: string; // "6/7/26 - 12/7/26"
}

const MONTHS_ID = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

export function weekLabel(weekKeyStr: string): string {
  const monday = new Date(weekKeyStr + "T00:00:00.000Z");
  const sunday = endOfWeekSunday(monday);
  const sameMonth = monday.getUTCMonth() === sunday.getUTCMonth();
  const startStr = `${monday.getUTCDate()}`;
  const endStr = `${sunday.getUTCDate()} ${MONTHS_ID[sunday.getUTCMonth()]} ${sunday.getUTCFullYear()}`;
  if (sameMonth) {
    return `${startStr} - ${endStr}`;
  }
  return `${startStr} ${MONTHS_ID[monday.getUTCMonth()]} - ${endStr}`;
}
