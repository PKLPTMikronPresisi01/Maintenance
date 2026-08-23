import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Data referensi Juli (Week 1-4) diambil dari dokumen pencatatan manual.
// Setiap baris: [nomor mesin, coolant (L), slideway (L)]
type Row = [number, number, number];

const WEEK1: Row[] = [
  [14, 0, 0], [15, 0, 0], [16, 0, 0], [17, 1, 0], [18, 0, 0], [19, 6, 1],
  [20, 4, 3], [21, 3, 2], [22, 2, 2], [23, 0, 2], [24, 4, 2], [25, 4, 3],
  [26, 0, 2], [27, 1, 2], [28, 3, 2], [29, 0, 2], [30, 2, 0], [31, 0, 3],
  [32, 3, 2], [33, 0, 0], [34, 0, 0], [35, 0, 0], [36, 3, 0], [37, 2, 0],
  [38, 3, 0], [39, 0, 0],
];

const WEEK2: Row[] = [
  [14, 0, 0], [15, 0, 0], [16, 0, 0], [17, 2, 0], [18, 0, 0], [19, 1, 0],
  [20, 0, 0], [21, 8, 0], [22, 3, 1], [23, 0, 0], [24, 7, 0], [25, 3, 0],
  [26, 11, 0], [27, 7, 0], [28, 4, 0], [29, 9, 0], [30, 0, 0], [31, 7, 0],
  [32, 8, 2], [33, 3, 0], [34, 3, 0], [35, 0, 0], [36, 6, 0], [37, 7, 0],
  [38, 6, 0], [39, 0, 0],
];

const WEEK3: Row[] = [
  [14, 0, 0], [15, 0, 0], [16, 3, 2], [17, 4, 0], [18, 0, 1], [19, 0, 1],
  [20, 3, 2], [21, 3, 2], [22, 2, 2], [23, 0, 2], [24, 4, 2], [25, 6, 2],
  [26, 3, 1], [27, 6, 2], [28, 3, 1], [29, 9, 2], [30, 0, 0], [31, 3, 2],
  [32, 9, 1], [33, 5, 0], [34, 0, 0], [35, 0, 0], [36, 5, 0], [37, 6, 0],
  [38, 3, 1], [39, 1, 0],
];

const WEEK4: Row[] = [
  [14, 0, 0], [15, 0, 0], [16, 0, 0], [17, 3, 0], [18, 0, 0], [19, 3, 1],
  [20, 3, 2], [21, 5, 2], [22, 5, 3], [23, 1, 3], [24, 0, 1], [25, 5, 3],
  [26, 5, 0], [27, 8, 3], [28, 1, 1], [29, 7, 1], [30, 0, 0], [31, 4, 3],
  [32, 3, 3], [33, 3, 0], [34, 4, 0], [35, 0, 0], [36, 3, 0], [37, 3, 0],
  [38, 1, 0], [39, 2, 0],
];

// Tanggal representatif (Rabu) di tiap minggu Senin-Minggu, Juli 2026
const WEEK_DATES = [
  new Date("2026-07-01T08:00:00.000Z"), // Week 1: 29 Jun - 5 Jul
  new Date("2026-07-08T08:00:00.000Z"), // Week 2: 6 - 12 Jul
  new Date("2026-07-15T08:00:00.000Z"), // Week 3: 13 - 19 Jul
  new Date("2026-07-22T08:00:00.000Z"), // Week 4: 20 - 26 Jul
];

const WEEKS = [WEEK1, WEEK2, WEEK3, WEEK4];

async function main() {
  console.log("Seeding database...");

  // 1. Master data mesin MC14 - MC39
  const machineByNumber = new Map<number, string>();
  for (let n = 14; n <= 39; n++) {
    const code = `MC ${n}`;
    const machine = await prisma.machine.upsert({
      where: { code },
      update: {},
      create: { code },
    });
    machineByNumber.set(n, machine.id);
  }
  console.log(`  - ${machineByNumber.size} mesin (MC14-MC39) dibuat/diperbarui.`);

  // 2. Pencatatan harian dari data referensi Juli
  let recordCount = 0;
  for (let w = 0; w < WEEKS.length; w++) {
    for (const [num, coolant, slideway] of WEEKS[w]) {
      if (coolant === 0 && slideway === 0) continue;
      const machineId = machineByNumber.get(num);
      if (!machineId) continue;
      await prisma.dailyRecord.create({
        data: {
          machineId,
          date: WEEK_DATES[w],
          coolantLiter: coolant,
          slidewayLiter: slideway,
          notes: "Data seed dari rekap Juli 2026",
        },
      });
      recordCount++;
    }
  }
  console.log(`  - ${recordCount} pencatatan harian dibuat.`);

  // 3. Contoh log status & solusi mesin
  const statusSamples: {
    num: number;
    status: "NORMAL" | "BERMASALAH";
    problem?: string;
    solution?: string;
    date: string;
  }[] = [
    {
      num: 26,
      status: "BERMASALAH",
      problem: "Topup coolant mingguan jauh di atas rata-rata, dicurigai ada kebocoran selang coolant.",
      solution: "Sudah dijadwalkan pengecekan selang & sambungan coolant oleh tim maintenance.",
      date: "2026-07-11",
    },
    {
      num: 29,
      status: "BERMASALAH",
      problem: "Konsumsi coolant tinggi berulang selama beberapa minggu berturut-turut.",
      solution: "Menunggu part pengganti seal pompa coolant.",
      date: "2026-07-18",
    },
    {
      num: 14,
      status: "NORMAL",
      date: "2026-07-20",
    },
  ];
  for (const s of statusSamples) {
    const machineId = machineByNumber.get(s.num);
    if (!machineId) continue;
    await prisma.machineStatusLog.create({
      data: {
        machineId,
        status: s.status,
        problem: s.problem,
        solution: s.solution,
        reportedDate: new Date(s.date + "T08:00:00.000Z"),
      },
    });
  }
  console.log(`  - ${statusSamples.length} log status & solusi dibuat.`);

  // 4. Contoh kategori & kejadian masalah untuk analisis Pareto
  const issueSamples: { name: string; count: number; date: string }[] = [
    { name: "Tool changer macet", count: 6, date: "2026-07-05" },
    { name: "Amplifier overload", count: 4, date: "2026-07-09" },
    { name: "Akurasi rotary tidak sesuai", count: 3, date: "2026-07-12" },
    { name: "Kabel encoder putus", count: 5, date: "2026-07-15" },
    { name: "Kebocoran oli", count: 2, date: "2026-07-17" },
    { name: "Alarm servo", count: 2, date: "2026-07-20" },
    { name: "Tool changer macet", count: 3, date: "2026-07-22" },
  ];
  for (const s of issueSamples) {
    const category = await prisma.issueCategory.upsert({
      where: { name: s.name },
      update: {},
      create: { name: s.name },
    });
    await prisma.issueOccurrence.create({
      data: {
        categoryId: category.id,
        count: s.count,
        date: new Date(s.date + "T08:00:00.000Z"),
      },
    });
  }
  console.log(`  - data kategori masalah untuk analisis Pareto dibuat.`);

  // 5. Instruksi preventive (dari papan instruksi manual — silakan cek & sesuaikan
  //    lewat halaman "Update Instruksi Preventive" kalau ada yang kurang tepat)
  const preventiveTasks: { category: "HARIAN" | "MINGGUAN" | "BULANAN"; description: string; order: number }[] = [
    { category: "HARIAN", description: "Cek kompresor, buang air sisa", order: 1 },
    { category: "HARIAN", description: "Cek setiap mesin, pastikan mesin dalam keadaan normal", order: 2 },
    { category: "HARIAN", description: "Cek juga lingkungan mesin, pastikan tidak ada oli/BBM berceceran", order: 3 },
    { category: "HARIAN", description: "Cek setiap panel MPI", order: 4 },
    { category: "HARIAN", description: "Isi check sheet preventive maintenance", order: 5 },
    { category: "MINGGUAN", description: "Tiap Sabtu wajib cek kadar coolant", order: 1 },
    { category: "MINGGUAN", description: "Bersihkan saringan udara MC & pendingin cooler", order: 2 },
    { category: "MINGGUAN", description: "Tiap Jum'at wajib jumsih pada mesin, operator & MTC", order: 3 },
    { category: "MINGGUAN", description: "Cek oil cooler", order: 4 },
  ];
  for (const t of preventiveTasks) {
    await prisma.preventiveTask.create({ data: t });
  }
  console.log(`  - ${preventiveTasks.length} instruksi preventive harian/mingguan dibuat.`);

  const oilTypes: { name: string; usage: string }[] = [
    { name: "ISO VG 32", usage: "Hidrolic — pakai Pertamax" },
    { name: "ISO VG 68", usage: "Oil Slideway — pakai Pertamax" },
    { name: "Hydraulic Oil Cooler", usage: "Pendingin sistem hidrolik — pakai NTI" },
    { name: "Oil Coolant", usage: "Cairan pendingin mesin" },
    { name: "Oil Kompresor Type", usage: "Untuk kompresor" },
  ];
  for (const o of oilTypes) {
    await prisma.oilType.create({ data: o });
  }
  console.log(`  - ${oilTypes.length} jenis oli mesin CNC dibuat.`);

  const oilArrivals: { date: string; oilName: string; quantity: string; notes?: string }[] = [
    { date: "2026-06-12", oilName: "Coolant", quantity: "3 Drum" },
    { date: "2026-07-02", oilName: "Oli Slideway", quantity: "1 Drum" },
    { date: "2026-07-26", oilName: "Service mesin", quantity: "-", notes: "Service compressor sulair" },
    { date: "2026-07-28", oilName: "Coolant", quantity: "3 Drum" },
  ];
  for (const a of oilArrivals) {
    await prisma.oilArrival.create({
      data: { date: new Date(a.date + "T08:00:00.000Z"), oilName: a.oilName, quantity: a.quantity, notes: a.notes },
    });
  }
  console.log(`  - ${oilArrivals.length} data kedatangan oli dibuat.`);

  console.log("Seeding selesai.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
