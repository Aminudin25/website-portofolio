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

Helper kursor, keterangan adegan, dan pencatat potongan ada di `lib/recorder.mjs`.

## Encode

`encode.mjs` membuang bagian layar kosong (dicatat `record.mjs` di `out/<nama>-cuts.json`),
mempercepat video 1,15×, lalu mengompres ke H.264 CRF 28 (±1 MB untuk 40 detik) dengan `+faststart`.
