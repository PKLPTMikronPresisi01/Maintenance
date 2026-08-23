# Sistem Digitalisasi Preventive Maintenance CNC — PT Mikron Presisi Indonesia

Aplikasi web internal untuk mendigitalisasi pencatatan preventive maintenance (oli slideway & coolant) mesin CNC di Divisi Maintenance PT MPI, menggantikan pencatatan kertas manual.

## Tech stack

- Next.js 14 (App Router) + TypeScript + Tailwind CSS
- PostgreSQL via Prisma (bisa pakai database gratis dari [Neon](https://neon.tech), tidak perlu install database server sendiri)
- pdf-lib untuk export PDF, exceljs untuk export Excel multi-sheet
- Autentikasi sederhana (username/password statis, cookie sesi) untuk pemakaian internal 1 divisi

## Menjalankan secara lokal

Prasyarat:
- Node.js 18+ terpasang di komputer
- Database Postgres — cara termudah & gratis: buat 1 project di [neon.tech](https://neon.tech) (tanpa kartu kredit) dan copy connection string-nya

```bash
# 1. Masuk ke folder project
cd mpi-maintenance

# 2. Install dependency
npm install

# 3. Salin file environment
cp .env.example .env
# buka .env, isi DATABASE_URL dengan connection string Postgres/Neon kamu,
# dan (opsional) ganti AUTH_USER1_PASSWORD / AUTH_USER2_PASSWORD / SESSION_SECRET

# 4. Buat tabel-tabel di database
npx prisma generate
npx prisma db push

# 5. Isi data contoh (26 mesin MC14-MC39 + data Juli dari dokumen referensi)
npm run seed

# 6. Jalankan aplikasi
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

> **Ingin publish ke internet supaya bisa diakses dari luar kantor?** Lihat panduan lengkap di [`DEPLOYMENT.md`](./DEPLOYMENT.md) (mencakup Railway dan VPS dengan HTTPS).

**Login default** (bisa diubah di file `.env`, lihat `.env.example`) — tersedia 2 akun, keduanya punya akses penuh ke seluruh fitur (belum ada pembatasan hak akses per role):

| Akun | Username | Password |
|---|---|---|
| Tim Maintenance | `maintenance` | `mtc123` |
| Manager | `manager` | `manager123` |

Nama & role akun yang sedang login ditampilkan di pojok kanan navbar. Kalau ke depannya manager perlu dibatasi hanya bisa **melihat** laporan (tanpa bisa input/edit/hapus data), beri tahu saya — struktur role (`maintenance` / `manager`) sudah ada di `src/lib/auth.ts` sehingga tinggal menambahkan pengecekan izin di route API yang relevan.

## Struktur fitur

| Fitur | Lokasi |
|---|---|
| Halaman utama & branding | `/` |
| Login | `/login` |
| Dashboard (ringkasan, indikator status, instruksi preventive) | `/dashboard` |
| Input & edit pencatatan harian | `/records` |
| Status & solusi mesin (riwayat historis + tandai "Selesai Perbaikan" & durasi downtime, otomatis tercatat di Top Issue) | `/machines` |
| Laporan mingguan (Coolant & Slideway) + export PDF/Excel | `/reports/weekly` |
| Top 5 Issue / analisis Pareto | `/issues` |
| Pengajuan Spare Part (Admin/Maintenance bisa menambah) | `/spareparts` |
| Update Instruksi Preventive (checklist Harian/Mingguan/Bulanan, jenis oli, kedatangan oli) | `/preventive` |
| Admin data master mesin (kode, nama, nomor seri) | `/admin/machines` |
| Kelola Akun (hanya Admin) | `/admin/users` |

## Hak akses & kelola akun

- **Akun ADMIN**: akses penuh ke semua data operasional, **dan satu-satunya peran yang bisa menambah/menghapus akun** lewat halaman Kelola Akun (`/admin/users`). Akun ADMIN pertama dibuat otomatis dari `AUTH_USER1_USERNAME`/`AUTH_USER1_PASSWORD` saat aplikasi pertama kali dijalankan.
- **Akun MAINTENANCE**: bisa menambah/mengubah/menghapus semua data operasional (pencatatan, status mesin, spare part, instruksi preventive, admin mesin) — tapi **tidak bisa** mengelola akun.
- **Akun VIEWER**: hanya bisa **melihat** semua data, tidak bisa mengubah apapun sama sekali.
- **Menambah akun baru**: login sebagai ADMIN → buka **Kelola Akun** → isi username, password, nama tampilan, pilih peran (Maintenance atau View Only) → klik "Tambah Akun". Tidak ada cara membuat akun ADMIN kedua lewat UI — peran Admin sengaja dibuat eksklusif untuk pemegang kendali sistem.
- Setiap kali status mesin ditandai **"Bermasalah"** dengan deskripsi masalah, sistem otomatis mencatatnya juga sebagai 1 kejadian di halaman **Top Issue** — tidak perlu input dobel.
- Akun disimpan di database (bukan environment variable), passwordnya di-hash. Environment variable `AUTH_USER1_USERNAME`/`AUTH_USER1_PASSWORD`/`AUTH_USER2_USERNAME`/`AUTH_USER2_PASSWORD` di `.env` hanya dipakai sebagai **akun awal otomatis** (Admin & Viewer pertama) saat aplikasi pertama kali dijalankan — setelah itu, kelola akun sepenuhnya lewat `/admin/users`.

## Catatan tentang pengelompokan minggu

Fitur laporan mingguan mengelompokkan data **Senin–Minggu** sesuai permintaan awal. Perlu diketahui: dokumen referensi Juli yang dilampirkan ("28/6/26 - 4/7/26", dst.) sebenarnya menggunakan rentang **Minggu–Sabtu** (28 Juni 2026 jatuh pada hari Minggu). Data seed di `prisma/seed.ts` sudah dipetakan ke minggu Senin–Minggu terdekat agar tetap konsisten dengan logika aplikasi. Jika tim maintenance lebih memilih rentang Minggu–Sabtu seperti dokumen asli, beri tahu saya — logika pengelompokan ada satu tempat di `src/lib/week.ts` (`startOfWeekMonday`) dan mudah disesuaikan.

## Export

- **PDF** (`/reports/weekly` → "Export PDF"): mengikuti format tabel dokumen referensi (No MC, Topup Coolant Mingguan, Tanggal Topup, Topup Slideway Mingguan, Tanggal Topup), dengan logo MPI di header. Tersedia pilihan export satu minggu terpilih atau seluruh minggu (dikelompokkan WEEK 1, WEEK 2, dst).
- **Excel** (`/reports/weekly` → "Export Excel"): file `.xlsx` dengan 5 sheet — Rekap Harian, Rekap Mingguan, Status & Solusi Mesin (termasuk lama kerusakan), Ringkasan Per Mesin, Pengajuan Spare Part. Data selalu diambil langsung dari database saat tombol export diklik, jadi otomatis mengikuti data terbaru di website.

## Data & foto bukti

Untuk kesederhanaan, foto bukti (pencatatan harian & status mesin) disimpan sebagai base64 langsung di database Postgres, bukan sebagai file terpisah di disk. Ini menghindari kebutuhan setup storage tambahan. Jika volume foto besar dan database mulai berat, pertimbangkan migrasi ke penyimpanan file (mis. layanan storage seperti S3/Cloudinary) — lokasi yang perlu diubah: field `photoData` pada model `DailyRecord` & `MachineStatusLog` di `prisma/schema.prisma`, serta form upload di `src/app/records/page.tsx` dan `src/app/machines/page.tsx`.

## Pengembangan lanjutan (future work, di luar scope saat ini)

- Notifikasi otomatis via email/WhatsApp saat mesin ditandai "Bermasalah" atau saat topup melebihi ambang batas mingguan
- Sistem role/permission (mis. admin vs staf lapangan) jika suatu saat dibutuhkan multi-level akses
- Grafik tren pemakaian oli/coolant per mesin sepanjang waktu (bukan hanya rekap mingguan)
- Export laporan terjadwal otomatis (mis. setiap Senin pagi terkirim ke email atasan)

## Struktur proyek

```
mpi-maintenance/
  prisma/
    schema.prisma        # model data (Machine, DailyRecord, MachineStatusLog, IssueCategory, IssueOccurrence)
    seed.ts               # data contoh: 26 mesin + data Juli dari dokumen referensi
  public/
    logo-mpi.png
  src/
    app/
      page.tsx             # halaman utama
      login/                # login
      dashboard/            # dashboard
      records/              # pencatatan harian
      machines/              # status & solusi mesin
      reports/weekly/        # laporan mingguan
      issues/                 # top 5 issue / pareto
      admin/machines/        # admin data master mesin
      api/                    # seluruh route handler backend
    components/
      Navbar.tsx
      ParetoChart.tsx
    lib/
      prisma.ts             # Prisma client singleton
      auth.ts                # helper autentikasi sesi
      week.ts                 # utilitas pengelompokan mingguan
      reports.ts               # agregasi laporan mingguan
    middleware.ts             # proteksi halaman/API yang butuh login
```
