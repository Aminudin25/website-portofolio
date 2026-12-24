# Demo recorder

Script Playwright untuk merekam video demo project di bagian **Project** portofolio.
Hasil akhirnya masuk ke `public/videos/` (MP4) dan `public/images/projects/` (poster WebP).
Rekaman mentah ada di `demo/out/` dan tidak ikut git.

Playwright memakai **Microsoft Edge** yang sudah terpasang (`channel: 'msedge'`), dan ffmpeg diambil dari paket `ffmpeg-static`.

```bash
cd demo
npm install
```

## Booking Sport

Semua data di video **fiktif** dan berada di database terpisah `book_sport_demo`, jadi database development tidak tersentuh.

```bash
# 1. Postgres + Redis (dari repo book-sport)
cd ../../book-sport && docker compose up -d

# 2. Database demo baru: drop, migrate, seed bawaan
cd ../portfolio/demo && node booking-sport/seed-demo.mjs --reset

# 3. Backend demo di port 8090 (terminal lain, dari book-sport/backend)
DATABASE_NAME=book_sport_demo APP_PORT=8090 go run . start

# 4. Frontend demo di port 5190 (terminal lain, dari book-sport/frontend)
VITE_API_URL=http://localhost:8090 npx vite --port 5190

# 5. Isi data demo (venue, customer, ±1.000 riwayat booking, pengajuan mitra pending)
node booking-sport/seed-demo.mjs

# 6. Rekam, lalu kompres
node booking-sport/record.mjs
node encode.mjs booking-sport 0.3      # 0.3 = detik untuk gambar poster
```

`record.mjs` bisa dijalankan berulang kali: sebelum merekam, slot booking di video dikosongkan lagi
dan pengajuan venue Cimahi dikembalikan ke status pending.

Akun demo: customer `andi@demo.local` / `demo12345`, mitra `mitra@demo.local` / `mitra12345`,
admin `superadmin@admin.com` / `admin123`.

## Silsilah Keluarga

Direkam dari **Supabase lokal** (Docker) berisi keluarga fiktif 4 generasi, bukan dari situs live.
`run-app.mjs` mengisi env Supabase secara eksplisit dan `localSupabase()` menolak URL selain localhost,
jadi aplikasi tidak mungkin tersambung ke Supabase production. Kode OTP login diambil dari Mailpit lokal.

Aplikasinya butuh Next.js ≥ 16.5.3: versi 16.4.3 punya celah keamanan dan Next.js menolak menjalankannya.

```bash
# 1. Supabase lokal (migrasi di silsilah/supabase/migrations adalah salinan dari repo Silsilah-Keluarga)
cd silsilah && npx supabase start -x realtime,studio,edge-runtime,logflare,vector,supavisor,imgproxy,postgres-meta && cd ..

# 2. Keluarga fiktif + 5 akun (dimas@example.com = super admin)
node silsilah/seed-demo.mjs

# 3. Build + start aplikasi di http://127.0.0.1:3100 (terminal lain)
node silsilah/run-app.mjs              # SILSILAH_DIR=<path> untuk repo/worktree lain

# 4. Rekam, lalu kompres
node silsilah/record.mjs
node encode.mjs silsilah-keluarga 19.2

# 5. Matikan Supabase lokal
cd silsilah && npx supabase stop
```

## Crowdfunding (GoCrowd)

Direkam dari backend dan frontend Crowdfunding yang berjalan di lokal, memakai database dev (`DB_NAME` di
`Crowdfunding/backend/.env`). Semua campaign, akun, dan riwayat transaksi di video **fiktif**. Akun demo memakai
domain `@demo.local`, dan dua campaign contoh bawaan seed (id 1 dan 2) diganti isinya menjadi campaign demo.
Gambar campaign diambil dari aset template di `Crowdfunding/frontend/static`.

Pembayaran di video sungguhan, tetapi di **Midtrans sandbox** dengan kartu uji `4811 1111 1111 1114`.
Statusnya diperbarui oleh webhook lewat tunnel, atau lewat Status API Midtrans saat halaman transaksi dibuka.

```bash
# 1. MySQL, backend (:8081), frontend (:3000), dan tunnel Cloudflare ke backend berjalan
#    (lihat Crowdfunding/README.md dan Crowdfunding/backend/README.md bagian Midtrans)

# 2. Isi data demo: 6 campaign, ±35 akun, ±570 transaksi. --reset untuk membuat ulang.
node crowdfunding/seed-demo.mjs

# 3. Rekam, lalu kompres
node crowdfunding/record.mjs           # APP_URL / API_URL untuk port lain
node encode.mjs crowdfunding 12.6
```

`record.mjs` bisa dijalankan berulang kali: sebelum merekam, pembayaran dari rekaman sebelumnya dihapus
dan dana campaign dihitung ulang. Seed membaca `DB_NAME` dan `DB_PASSWORD` dari `Crowdfunding/backend/.env`
dan menjalankan SQL lewat container `mysql-local` (ganti dengan `MYSQL_CONTAINER`).

Akun demo (password `demo12345`): backer `andi@demo.local`, pembuat campaign `raka@demo.local`.
Adegan panel admin (`/admin` di frontend) memakai akun seed bawaan `admin@example.com` / `password`;
ganti dengan `ADMIN_EMAIL` / `ADMIN_PASSWORD` kalau akunnya berbeda.

Helper kursor, keterangan adegan, dan pencatat potongan ada di `lib/recorder.mjs`.

## Encode

`encode.mjs` membuang bagian layar kosong (dicatat `record.mjs` di `out/<nama>-cuts.json`),
mempercepat video 1,15×, lalu mengompres ke H.264 CRF 28 (±1 MB untuk 40 detik) dengan `+faststart`.
