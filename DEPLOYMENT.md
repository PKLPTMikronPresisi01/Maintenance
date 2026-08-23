# Panduan Publish ke Internet

Aplikasi ini pakai database Postgres (lewat Prisma), jadi bisa dihosting di platform mana saja yang bisa menyambung ke database Postgres eksternal — termasuk platform gratis.

**Baru pertama kali deploy web? Mulai dari Opsi 0 di bawah** — ini jalur paling gampang, 100% gratis, tidak perlu kartu kredit, dan tidak perlu beli domain.

---

## Opsi 0 — Gratis untuk Pemula: Neon + Render (tanpa domain, tanpa kartu kredit)

Kombinasi ini pakai 2 layanan gratis:
- **[Neon](https://neon.tech)** — database Postgres, gratis selamanya, tanpa kartu kredit
- **[Render](https://render.com)** — hosting aplikasi, gratis, tanpa kartu kredit, otomatis dapat alamat web `https://nama-app-kamu.onrender.com` dengan HTTPS (jadi tidak perlu beli domain)

**Konsekuensi paket gratis Render**: aplikasi akan "tidur" kalau tidak ada yang membuka selama 15 menit, lalu otomatis bangun lagi (~30–60 detik loading) begitu ada yang akses. Untuk tool internal skala kecil seperti ini, biasanya tidak masalah.

Kamu butuh: akun email, akun [GitHub](https://github.com) (gratis, untuk menyimpan kode), dan project `mpi-maintenance` yang sudah saya buatkan.

### Langkah 1 — Upload kode ke GitHub

1. Buat akun di [github.com](https://github.com) kalau belum punya.
2. Klik tombol **+** di kanan atas → **New repository**. Beri nama misalnya `mpi-maintenance`, biarkan **Private**, klik **Create repository**.
3. Di halaman repo kosong tadi, klik link **uploading an existing file**.
4. Ekstrak file zip `mpi-maintenance` yang saya berikan, lalu **drag & drop seluruh isi folder** (bukan folder zip-nya, tapi isi di dalamnya) ke halaman upload GitHub tadi.
5. Scroll ke bawah, klik **Commit changes**.

> Kalau lebih nyaman pakai command line dan sudah punya Git terpasang, alternatifnya:
> ```bash
> cd mpi-maintenance
> git init
> git add .
> git commit -m "Initial commit"
> git branch -M main
> git remote add origin https://github.com/USERNAME/mpi-maintenance.git
> git push -u origin main
> ```

### Langkah 2 — Buat database gratis di Neon

1. Buka [neon.tech](https://neon.tech) → **Sign up** (bisa pakai akun GitHub, tidak perlu kartu kredit).
2. Setelah masuk, klik **Create a project**. Beri nama `mpi-maintenance`, pilih region terdekat (misalnya Singapore), klik **Create**.
3. Neon akan menampilkan **Connection string**, contohnya:
   ```
   postgresql://namauser:password@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
   **Copy connection string ini** — akan dipakai di langkah berikutnya.

### Langkah 3 — Deploy aplikasi di Render

1. Buka [render.com](https://render.com) → **Sign up** (bisa pakai akun GitHub, tidak perlu kartu kredit).
2. Klik **New** → **Web Service**.
3. Pilih **Build and deploy from a Git repository**, hubungkan akun GitHub kamu, lalu pilih repo `mpi-maintenance` yang tadi dibuat.
4. Isi konfigurasi berikut:
   - **Name**: `mpi-maintenance` (ini akan jadi bagian dari URL kamu)
   - **Region**: pilih terdekat (misalnya Singapore)
   - **Branch**: `main`
   - **Build Command**:
     ```
     npm install && npx prisma generate && npx prisma db push && npm run build
     ```
   - **Start Command**:
     ```
     npm start
     ```
   - **Instance Type**: pilih **Free**
5. Scroll ke bagian **Environment Variables**, klik **Add Environment Variable** dan isi satu per satu:
   ```
   DATABASE_URL       = (paste connection string dari Neon, langkah 2)
   AUTH_USER1_USERNAME = maintenance
   AUTH_USER1_PASSWORD = (ganti dengan password baru yang kuat)
   AUTH_USER2_USERNAME = manager
   AUTH_USER2_PASSWORD = (ganti dengan password baru yang kuat)
   SESSION_SECRET      = (string acak panjang, lihat cara generate di bawah)
   NODE_ENV            = production
   ```
6. Klik **Create Web Service**. Render akan mulai build & deploy — tunggu beberapa menit (bisa dilihat progressnya di tab **Logs**).
7. Setelah selesai dan statusnya **Live**, aplikasi kamu bisa diakses di `https://mpi-maintenance-xxxx.onrender.com` (URL persisnya ditampilkan di halaman dashboard Render).

### Langkah 4 — Isi data contoh (opsional)

Setelah deploy berhasil, kalau mau isi 26 mesin + data contoh Juli:

1. Di dashboard Render, buka tab **Shell** pada web service kamu.
2. Jalankan:
   ```bash
   npm run seed
   ```

Kalau tidak dijalankan, aplikasi tetap bisa dipakai — hanya mulai dari data kosong (tinggal tambah mesin sendiri lewat halaman **Admin Mesin**).

### Setelah ini: setiap kali kamu ubah kode

Update file di GitHub (upload ulang / `git push`) → Render otomatis mendeteksi perubahan dan build ulang sendiri. Tidak perlu langkah manual tambahan.

---

Generate `SESSION_SECRET` acak (jalankan di terminal komputer kamu, butuh Node.js terpasang):
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Kalau tidak ada Node.js di komputer, bisa juga pakai [generator string acak online](https://www.uuidgenerator.net/) — ambil string apa saja yang panjang (32+ karakter).

---

## Opsi lain (kalau nanti butuh lebih dari paket gratis)

Dua opsi di bawah ini cocok kalau ke depannya butuh performa lebih stabil (tidak "tidur"), custom domain sendiri, atau kontrol server penuh — biasanya berbayar mulai beberapa dolar/bulan.

- **Opsi A — Railway** (mirip Render, sedikit lebih mahal tapi setup lebih simpel untuk aplikasi yang butuh selalu aktif)
- **Opsi B — VPS** (DigitalOcean, Contabo, dll — kontrol penuh, cocok kalau sudah terbiasa Linux)

---

## ⚠️ Checklist keamanan (berlaku untuk semua opsi)

Karena akan diakses dari internet publik (bukan cuma jaringan kantor), lakukan dulu:

1. **Ganti password default.** Jangan pakai `mtc123` / `manager123` untuk publik — ganti lewat environment variable saat setup.
2. **Ganti `SESSION_SECRET`** dengan string acak panjang (cara generate ada di atas).
3. **Pastikan HTTPS aktif** — Render, Railway, dan VPS dengan Certbot di panduan ini semuanya sudah mencakup HTTPS otomatis.
4. Pertimbangkan apakah data ini memang perlu bisa diakses siapa saja di internet, atau cukup dibatasi lewat VPN/IP allowlist kalau datanya sensitif.

---

## Opsi A — Railway

1. Push folder project ini ke repository GitHub (baru atau existing).
2. Buka [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** → pilih repo tadi.
3. Railway akan otomatis mendeteksi Next.js. Sebelum deploy pertama, buka tab **Settings**:
   - **Build Command**: `npm install && npx prisma generate && npx prisma db push && npm run build`
   - **Start Command**: `npm start`
4. Tambahkan database Postgres: klik **New** → **Database** → **Add PostgreSQL**. Railway otomatis membuatkan variabel `DATABASE_URL` yang bisa dipakai (tinggal reference, tidak perlu isi manual). Atau tetap pakai Neon seperti di Opsi 0 kalau mau database terpisah dari Railway.
5. Buka tab **Variables** pada service aplikasi, tambahkan:
   ```
   AUTH_USER1_USERNAME=maintenance
   AUTH_USER1_PASSWORD=<ganti-password-kuat>
   AUTH_USER2_USERNAME=manager
   AUTH_USER2_PASSWORD=<ganti-password-kuat>
   SESSION_SECRET=<hasil-generate-di-atas>
   NODE_ENV=production
   ```
6. Deploy. Setelah berhasil jalan sekali, buka tab **Shell** (atau via Railway CLI `railway run`) lalu jalankan sekali untuk isi data contoh (opsional, boleh dilewati kalau mau mulai kosong):
   ```bash
   npm run seed
   ```
7. Railway otomatis kasih URL publik dengan HTTPS (`https://namaproyek.up.railway.app`). Bisa dihubungkan ke domain sendiri lewat tab **Settings → Domains**.

> Platform sejenis (Render Starter, Fly.io) pakai alur yang mirip: build command sama, tinggal sambungkan ke database Postgres (Railway/Render Postgres, atau Neon).

---

## Opsi B — VPS (DigitalOcean / Contabo / server sendiri)

Asumsi: VPS Ubuntu 22.04 baru, sudah bisa SSH sebagai root/sudo user, domain (misal `maintenance.mpi.co.id`) sudah diarahkan (DNS A record) ke IP VPS, dan sudah punya database Postgres (bisa pakai Neon gratis seperti Opsi 0, atau install Postgres sendiri di VPS).

### 1. Install Node.js & tools dasar
```bash
sudo apt update && sudo apt install -y curl git nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

### 2. Upload & build project
```bash
# di komputer lokal: kirim project ke server (contoh pakai scp)
scp -r mpi-maintenance user@IP_VPS:/home/user/

# di server
cd /home/user/mpi-maintenance
cp .env.example .env
nano .env   # isi password kuat, SESSION_SECRET, dan DATABASE_URL (connection string Postgres)

npm install
npx prisma generate
npx prisma db push
npm run seed        # opsional, isi data contoh
npm run build
```

### 3. Jalankan dengan PM2 (supaya tetap hidup & auto-restart)
```bash
pm2 start npm --name "mpi-maintenance" -- start
pm2 save
pm2 startup   # ikuti instruksi yang muncul, supaya PM2 auto-start saat server reboot
```
Aplikasi sekarang jalan di `http://localhost:3000` di dalam server.

### 4. Reverse proxy dengan Nginx
```bash
sudo nano /etc/nginx/sites-available/mpi-maintenance
```
Isi:
```nginx
server {
    listen 80;
    server_name maintenance.mpi.co.id;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/mpi-maintenance /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 5. Aktifkan HTTPS gratis (Let's Encrypt)
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d maintenance.mpi.co.id
```
Certbot otomatis mengubah konfigurasi Nginx untuk redirect HTTP → HTTPS dan memperbarui sertifikat otomatis.

Sekarang web bisa diakses di `https://maintenance.mpi.co.id`.

### Update aplikasi di kemudian hari
```bash
cd /home/user/mpi-maintenance
git pull   # atau scp ulang file yang berubah
npm install
npx prisma db push
npm run build
pm2 restart mpi-maintenance
```

### Backup database
Karena data disimpan di Postgres (bukan file lokal), backup dilakukan lewat database-nya:
- **Neon**: sudah otomatis punya snapshot/point-in-time restore bawaan (cek tab **Backups** di dashboard Neon).
- **Postgres sendiri di VPS**: jadwalkan `pg_dump` rutin lewat cron, contoh:
  ```bash
  pg_dump "$DATABASE_URL" > backup/db-$(date +%F).sql
  ```
Simpan salinannya di tempat lain (bukan cuma di VPS yang sama).

---

## Catatan kalau ingin pakai Vercel

Karena aplikasi sekarang sudah pakai Postgres (bukan SQLite lagi), Vercel sebenarnya bisa dipakai juga — filesystem sementara Vercel tidak lagi jadi masalah karena semua data tersimpan di database eksternal (Neon/dsb), bukan di disk. Kalau mau coba:
1. Import repo GitHub kamu di [vercel.com](https://vercel.com).
2. Set environment variable `DATABASE_URL` (connection string Neon), `AUTH_USER1_USERNAME`, `AUTH_USER1_PASSWORD`, `AUTH_USER2_USERNAME`, `AUTH_USER2_PASSWORD`, `SESSION_SECRET`.
3. Set **Build Command** ke `npx prisma generate && npx prisma db push && npm run build`.
4. Deploy — Vercel otomatis kasih HTTPS dan URL gratis `https://nama-app.vercel.app`.

Vercel free tier juga tidak perlu kartu kredit, jadi ini alternatif lain dari Opsi 0 kalau mau coba.
