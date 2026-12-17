// Merekam video demo Booking Sport dengan Playwright (Microsoft Edge yang terpasang di sistem).
//
// Prasyarat: data demo sudah dibuat (seed-demo.mjs), backend demo di API_URL dan frontend di APP_URL berjalan.
// Hasil: demo/out/booking-sport-raw.webm (mentah). Kompres dengan demo/encode.ps1.

import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { DEMO, jakartaDate, sql } from './seed-demo.mjs'

// Kembalikan kondisi yang diubah oleh rekaman sebelumnya supaya bisa direkam ulang kapan saja:
// slot booking di video dikosongkan lagi, dan pengajuan venue Cimahi kembali "pending".
function prepare() {
  const date = jakartaDate(1)
  sql(`
    DELETE FROM bookings b USING fields f, users u
      WHERE b.field_id = f.id AND b.user_id = u.id AND f.name = '${DEMO.recordSlot.fieldName}'
        AND u.email = '${DEMO.customer.email}' AND b.booking_date = '${date}';
    UPDATE venues SET status = 'pending', reviewed_at = NULL, reviewed_by = NULL, status_reason = ''
      WHERE name = 'Cimahi Mini Soccer Park';
    DELETE FROM venue_status_logs l USING venues v
      WHERE l.venue_id = v.id AND v.name = 'Cimahi Mini Soccer Park' AND l.to_status <> 'pending';`)
}

const APP = process.env.APP_URL ?? 'http://localhost:5190'
const API = process.env.API_URL ?? 'http://localhost:8090'
const here = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(here, '../out')
const SIZE = { width: 1280, height: 720 }

// Kursor tiruan + keterangan adegan, karena video headless tidak menampilkan kursor.
const OVERLAY = () => {
  const install = () => {
    if (document.getElementById('__demo_cursor')) return
    const style = document.createElement('style')
    style.textContent = `
      #__demo_cursor{position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;
        transform:translate(-3px,-2px);transition:transform .08s}
      #__demo_cursor.down{transform:translate(-3px,-2px) scale(.82)}
      .__demo_ripple{position:fixed;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;z-index:2147483646;
        pointer-events:none;border:3px solid rgba(34,120,80,.75);animation:__r .5s ease-out forwards}
      @keyframes __r{from{transform:scale(.3);opacity:1}to{transform:scale(1.4);opacity:0}}
      #__demo_caption{position:fixed;left:24px;bottom:22px;z-index:2147483645;pointer-events:none;
        font:700 15px/1 "Segoe UI",system-ui,sans-serif;color:#fff;background:rgba(17,24,20,.82);
        padding:11px 16px;border-radius:999px;letter-spacing:.2px;box-shadow:0 6px 20px rgba(0,0,0,.18)}
      #__demo_caption:empty{display:none}`
    document.head.appendChild(style)
    const cursor = document.createElement('div')
    cursor.id = '__demo_cursor'
    cursor.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.4L20 11z"
      fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`
    const caption = document.createElement('div')
    caption.id = '__demo_caption'
    caption.textContent = sessionStorage.getItem('__demo_caption') ?? ''
    document.body.append(cursor, caption)
    const pos = JSON.parse(sessionStorage.getItem('__demo_pos') ?? '[640,360]')
    cursor.style.left = pos[0] + 'px'
    cursor.style.top = pos[1] + 'px'
    addEventListener('mousemove', (e) => {
      cursor.style.left = e.clientX + 'px'
      cursor.style.top = e.clientY + 'px'
      sessionStorage.setItem('__demo_pos', JSON.stringify([e.clientX, e.clientY]))
    }, true)
    addEventListener('mousedown', (e) => {
      cursor.classList.add('down')
      const r = document.createElement('div')
      r.className = '__demo_ripple'
      r.style.left = e.clientX + 'px'
      r.style.top = e.clientY + 'px'
      document.body.appendChild(r)
      setTimeout(() => r.remove(), 600)
    }, true)
    addEventListener('mouseup', () => cursor.classList.remove('down'), true)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install)
  else install()
}

const pause = (page, ms) => page.waitForTimeout(ms)
let mouse = { x: 640, y: 360 }

async function moveTo(page, locator) {
  await locator.scrollIntoViewIfNeeded()
  const box = await locator.boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const dist = Math.hypot(x - mouse.x, y - mouse.y)
  await page.mouse.move(x, y, { steps: Math.max(12, Math.min(40, Math.round(dist / 18))) })
  mouse = { x, y }
}

async function click(page, locator, { wait = 450 } = {}) {
  await moveTo(page, locator)
  await pause(page, 180)
  await page.mouse.down()
  await page.mouse.up()
  await pause(page, wait)
}

async function type(page, locator, text) {
  await click(page, locator, { wait: 150 })
  await locator.pressSequentially(text, { delay: 55 })
}

async function scrollBy(page, dy, steps = 18) {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, dy / steps)
    await pause(page, 16)
  }
}

async function caption(page, text) {
  await page.evaluate((t) => {
    sessionStorage.setItem('__demo_caption', t)
    const el = document.getElementById('__demo_caption')
    if (el) el.textContent = t
  }, text)
}

async function sessionFor(email, password) {
  const res = await fetch(`${API}/signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const { data } = await res.json()
  const { access_token, ...user } = data
  return { token: access_token, user }
}

// Bagian video yang nanti dipotong saat encode (layar putih ketika ganti akun dan halaman dimuat ulang).
const cuts = []
let t0 = 0
const now = () => (Date.now() - t0) / 1000

async function switchUser(page, session, url, text) {
  const start = now()
  await page.evaluate(([s, t]) => {
    localStorage.setItem('booksport.session', JSON.stringify(s))
    sessionStorage.setItem('__demo_caption', t)
  }, [session, text])
  await page.goto(APP + url)
  await page.waitForLoadState('networkidle')
  await pause(page, 250)
  cuts.push([start, now()])
}

async function main() {
  mkdirSync(OUT, { recursive: true })
  const tmp = path.join(OUT, 'tmp-booking')
  rmSync(tmp, { recursive: true, force: true })
  prepare()

  const mitra = await sessionFor(DEMO.owner.email, DEMO.owner.password)
  const admin = await sessionFor(DEMO.admin.email, DEMO.admin.password)

  const browser = await chromium.launch({ channel: 'msedge' })
  const context = await browser.newContext({
    viewport: SIZE,
    recordVideo: { dir: tmp, size: SIZE },
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
  })
  await context.addInitScript(OVERLAY)
  const page = await context.newPage()
  t0 = Date.now()
  page.on('dialog', (d) => d.accept())

  // 1. Beranda: daftar lapangan dan filter.
  await page.goto(APP + '/')
  await page.waitForLoadState('networkidle')
  await caption(page, '1 · Cari lapangan')
  await pause(page, 200)
  cuts.push([0, now()])
  await pause(page, 1200)
  await scrollBy(page, 560)
  await pause(page, 500)
  await click(page, page.getByRole('button', { name: 'Futsal', exact: true }), { wait: 1000 })
  await click(page, page.getByRole('button', { name: 'Semua', exact: true }), { wait: 800 })
  const card = page.locator('article, a, div').filter({ hasText: DEMO.recordSlot.fieldName }).filter({ hasText: 'Pilih jam' }).last()
  await click(page, card.getByText('Pilih jam'), { wait: 300 })
  await page.waitForLoadState('networkidle')

  // 2. Detail lapangan: pilih tanggal (besok) dan jam.
  await caption(page, '2 · Pilih tanggal & jam')
  await pause(page, 700)
  const pickSlot = async () => {
    await click(page, page.locator('.grid-cols-7 button').nth(1), { wait: 700 })
    await scrollBy(page, 160, 10)
    for (let h = DEMO.recordSlot.start; h < DEMO.recordSlot.end; h++) {
      await click(page, page.getByRole('button', { name: `${String(h).padStart(2, '0')}.00`, exact: true }), { wait: 350 })
    }
  }
  await pickSlot()
  await pause(page, 600)
  await click(page, page.getByRole('button', { name: 'Masuk untuk booking' }), { wait: 300 })
  await page.waitForURL('**/masuk')

  // 3. Login customer, booking, lalu lihat di "Booking saya".
  await caption(page, '3 · Login & booking')
  await pause(page, 500)
  await type(page, page.getByPlaceholder('nama@email.com'), DEMO.customer.email)
  await type(page, page.getByPlaceholder('Minimal 8 karakter'), DEMO.password)
  await click(page, page.locator('form button[type=submit]'), { wait: 300 })
  await page.waitForURL('**/lapangan/**')
  await page.waitForLoadState('networkidle')
  await pause(page, 500)
  if (await page.getByRole('button', { name: 'Pilih jam dulu' }).isVisible()) await pickSlot()
  await type(page, page.getByPlaceholder('Contoh: tim kantor'), 'Futsal kantor')
  await pause(page, 300)
  await click(page, page.getByRole('button', { name: 'Booking sekarang' }), { wait: 300 })
  await page.waitForURL(/\/booking\/\d+/)
  await page.waitForLoadState('networkidle')
  await pause(page, 1800)
  await click(page, page.getByRole('link', { name: 'Booking saya' }).first(), { wait: 300 })
  await page.waitForLoadState('networkidle')
  await pause(page, 1600)

  // 4. Panel mitra: konfirmasi booking yang baru masuk.
  await switchUser(page, mitra, '/mitra/venue/1/booking', '4 · Panel mitra: konfirmasi booking')
  await pause(page, 900)
  await click(page, page.getByRole('button', { name: /Menunggu konfirmasi/ }), { wait: 1000 })
  const row = page.locator('tr').filter({ hasText: DEMO.customer.name }).filter({ hasText: DEMO.recordSlot.fieldName }).first()
  await moveTo(page, row)
  await pause(page, 500)
  await click(page, row.getByRole('button', { name: 'Konfirmasi' }), { wait: 1600 })

  // 5. Dashboard venue: pendapatan, okupansi, grafik.
  await click(page, page.getByRole('link', { name: 'Dashboard' }).first(), { wait: 200 })
  await page.waitForLoadState('networkidle')
  await caption(page, '5 · Dashboard venue')
  await pause(page, 1500)
  await scrollBy(page, 420)
  await pause(page, 1300)
  await scrollBy(page, 420)
  await pause(page, 1300)

  // 6. Admin: verifikasi pengajuan mitra baru (KYC).
  await switchUser(page, admin, '/admin/venue', '6 · Admin: verifikasi mitra (KYC)')
  await pause(page, 1000)
  const venueRow = page.locator('tr, li, article').filter({ hasText: 'Cimahi Mini Soccer Park' }).first()
  await click(page, venueRow.getByRole('link').last(), { wait: 300 })
  await page.waitForLoadState('networkidle')
  await pause(page, 1000)
  await scrollBy(page, 380)
  await pause(page, 700)
  const reveal = page.getByRole('button', { name: /Tampilkan|Lihat/ }).first()
  if (await reveal.isVisible().catch(() => false)) await click(page, reveal, { wait: 900 })
  await click(page, page.getByRole('button', { name: 'Setujui venue' }), { wait: 1800 })
  await caption(page, '')
  await pause(page, 600)

  const video = page.video()
  await context.close()
  await browser.close()
  const raw = path.join(OUT, 'booking-sport-raw.webm')
  renameSync(await video.path(), raw)
  rmSync(tmp, { recursive: true, force: true })
  writeFileSync(path.join(OUT, 'booking-sport-cuts.json'), JSON.stringify(cuts.map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)])))
  console.log('Video mentah:', raw)
  console.log('Potongan (detik):', JSON.stringify(cuts))
}

await main()
