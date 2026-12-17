// Merekam video demo Silsilah Keluarga dengan Playwright (Microsoft Edge yang terpasang di sistem).
//
// Prasyarat (lihat demo/README.md):
//   1. Supabase lokal berjalan dan berisi keluarga fiktif (silsilah/seed-demo.mjs).
//   2. Aplikasi berjalan di APP_URL (silsilah/run-app.mjs).
// Hasil: demo/out/silsilah-keluarga-raw.webm + silsilah-keluarga-cuts.json. Kompres dengan encode.mjs.
//
// Semua data di video fiktif. Login memakai kode OTP sungguhan yang diambil dari Mailpit lokal.

import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { OVERLAY, createRecorder } from '../lib/recorder.mjs'
import { latestOtp } from './otp.mjs'
import { DEMO, localSupabase } from './seed-demo.mjs'

const APP = process.env.APP_URL ?? 'http://127.0.0.1:3100'
const here = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(here, '../out')
const SIZE = { width: 1280, height: 720 }
// Timeline video sekitar 0,3 detik lebih awal dari jam perekam (diukur dari frame mentah).
const SHIFT = -0.4

async function main() {
  const sb = localSupabase()
  mkdirSync(OUT, { recursive: true })
  const tmp = path.join(OUT, 'tmp-silsilah')
  rmSync(tmp, { recursive: true, force: true })

  const browser = await chromium.launch({ channel: 'msedge' })

  // Panaskan dulu semua halaman (tanpa merekam) supaya video tidak menunggu render pertama.
  {
    const warm = await browser.newPage()
    for (const u of ['/login']) await warm.goto(APP + u)
    await warm.close()
  }

  const context = await browser.newContext({
    viewport: SIZE,
    recordVideo: { dir: tmp, size: SIZE },
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
  })
  await context.addInitScript(OVERLAY)
  const page = await context.newPage()
  const r = createRecorder(page)
  const ready = () => page.waitForLoadState('networkidle')
  async function nav(locator, url, extra) {
    await r.moveTo(locator)
    await r.pause(180)
    await r.cut(async () => {
      await page.mouse.down()
      await page.mouse.up()
      await page.waitForURL(url, { timeout: 60000 })
      await ready()
      await page.waitForFunction(() => !document.querySelector('.animate-pulse, [aria-label="Memuat"]'), null, { timeout: 15000 })
      if (extra) await extra()
      await r.pause(300)
    })
  }

  // 1. Login tanpa kata sandi: kode sekali pakai lewat email.
  await r.cut(async () => {
    await page.goto(APP + '/login')
    await ready()
    await r.caption('1 · Masuk dengan kode OTP lewat email')
    await r.pause(200)
  })
  await r.pause(900)
  await r.type(page.getByPlaceholder('nama@email.com'), DEMO.superAdmin.email, 45)
  const since = Date.now() - 1000
  await r.click(page.getByRole('button', { name: 'Kirim kode' }), { wait: 300 })
  const code = await latestOtp(sb.mailpit, DEMO.superAdmin.email, since)
  const codeInput = page.locator('#kode')
  await codeInput.waitFor()
  await r.pause(500)
  await r.type(codeInput, code, 110)
  await r.pause(250)
  await nav(page.locator('form button[type=submit]'), APP + '/')

  // 2. Beranda: ringkasan keluarga.
  await r.caption('2 · Beranda: ringkasan 4 generasi')
  await r.pause(1600)
  await r.scrollBy(520)
  await r.pause(1500)
  await r.scrollBy(-520, 12)

  // 3. Daftar orang: filter generasi dan pencarian.
  await r.caption('3 · Daftar orang: filter & pencarian')
  await nav(page.getByRole('link', { name: 'Daftar orang', exact: true }), /\/orang$/)
  await r.pause(900)
  await nav(page.getByRole('link', { name: 'Gen 2', exact: true }), /gen=2/)
  await r.pause(1000)
  await r.type(page.getByPlaceholder('Cari nama atau panggilan…'), 'Bambang', 70)
  await nav(page.getByRole('button', { name: 'Cari', exact: true }), /q=Bambang/)
  await r.pause(900)

  // 4. Profil: relasi keluarga dan data pribadi yang hanya terlihat oleh keluarga.
  await r.caption('4 · Profil: relasi keluarga & data pribadi')
  await nav(page.getByRole('link', { name: /Bambang Wiryadi/ }).first(), /\/orang\/[^/?]+$/)
  await r.pause(1300)
  await r.moveTo(page.getByText('Hanya keluarga'))
  await r.pause(1000)
  await r.scrollBy(430)
  await r.pause(1500)
  await r.scrollBy(-430, 12)
  await r.pause(300)

  // 5. Pohon visual: pindah fokus, zoom, lihat semua.
  await r.caption('5 · Pohon silsilah interaktif')
  const tree = page.locator('.ft-box')
  await nav(page.getByRole('link', { name: 'Lihat di pohon' }), /\/pohon/, () => tree.locator('.ft-card').first().waitFor())
  await r.pause(1500)
  await r.click(tree.locator('.ft-card', { hasText: 'Soedarmo Wiryadi' }), { wait: 1600 })
  await r.click(tree.locator('.ft-card', { hasText: 'Siti Rahayu' }).first(), { wait: 1600 })
  await r.click(page.getByRole('button', { name: 'Perkecil' }), { wait: 500 })
  await r.click(page.getByRole('button', { name: 'Lihat semua' }), { wait: 1800 })

  // 6. Super admin: akun dan peran.
  await r.caption('6 · Super admin: kelola akun & peran')
  await nav(page.getByRole('link', { name: 'Beranda', exact: true }), APP + '/')
  await r.pause(400)
  await nav(page.getByRole('link', { name: /Kelola anggota/ }), /\/anggota/)
  await r.pause(900)
  await r.moveTo(page.getByRole('combobox').first())
  await r.pause(700)
  await r.scrollBy(500)
  await r.pause(1300)
  await r.moveTo(page.getByText('Admin cabang', { exact: true }))
  await r.pause(1500)
  await r.caption('')
  await r.pause(500)

  const video = page.video()
  await context.close()
  await browser.close()
  const raw = path.join(OUT, 'silsilah-keluarga-raw.webm')
  renameSync(await video.path(), raw)
  rmSync(tmp, { recursive: true, force: true })
  writeFileSync(path.join(OUT, 'silsilah-keluarga-cuts.json'), JSON.stringify(r.roundedCuts(SHIFT)))
  console.log('Video mentah:', raw)
  console.log('Potongan (detik):', JSON.stringify(r.roundedCuts(SHIFT)))
}

await main()
