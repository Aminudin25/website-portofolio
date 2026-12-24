// Merekam video demo Crowdfunding (GoCrowd) dengan Playwright (Microsoft Edge yang terpasang di sistem).
//
// Prasyarat (lihat demo/README.md):
//   - Data demo sudah diisi (crowdfunding/seed-demo.mjs).
//   - Backend di API_URL dan frontend di APP_URL berjalan, dengan key Midtrans SANDBOX di backend/.env.
//     Panel admin ada di frontend (/admin), login dengan akun ber-role admin (ADMIN_EMAIL / ADMIN_PASSWORD).
//   - Tunnel ke backend aktif dan Notification URL di dashboard Midtrans sandbox mengarah ke sana
//     (tanpa tunnel status tetap diperbarui lewat Status API saat halaman transaksi dibuka).
// Hasil: demo/out/crowdfunding-raw.webm + crowdfunding-cuts.json. Kompres dengan encode.mjs.
//
// Pembayaran di video sungguhan, tetapi di Midtrans SANDBOX dengan kartu uji 4811 1111 1111 1114.

import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { OVERLAY, createRecorder } from '../lib/recorder.mjs'
import { API, DEMO, SEED_CODE, recomputeTotals, signIn, sql, q } from './seed-demo.mjs'

const APP = process.env.APP_URL ?? 'http://localhost:3000'
const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@example.com', password: process.env.ADMIN_PASSWORD ?? 'password' }
const here = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(here, '../out')
const SIZE = { width: 1280, height: 720 }
const SHIFT = -0.4
const CAMPAIGN = DEMO.featuredCampaignId

// Hapus pembayaran dari rekaman sebelumnya supaya video bisa direkam ulang dengan angka yang sama.
function prepare() {
  sql(`
    DELETE t FROM transactions t JOIN users u ON u.id = t.user_id
      WHERE u.email = ${q(DEMO.backer.email)} AND t.campaign_id = ${CAMPAIGN} AND t.code NOT LIKE '${SEED_CODE}%';`)
  recomputeTotals([CAMPAIGN])
}

async function main() {
  if (!(await fetch(API + '/api/v1/campaigns').catch(() => ({ ok: false }))).ok) throw new Error(`API ${API} tidak bisa dihubungi`)
  mkdirSync(OUT, { recursive: true })
  const tmp = path.join(OUT, 'tmp-crowdfunding')
  rmSync(tmp, { recursive: true, force: true })
  prepare()
  const ownerToken = await signIn(DEMO.owner.email)
  const adminToken = await signIn(ADMIN.email, ADMIN.password)

  const browser = await chromium.launch({ channel: 'msedge' })
  // Panaskan halaman dan gambar dulu (tanpa merekam) supaya video tidak menunggu render pertama.
  {
    const warm = await browser.newPage({ viewport: SIZE })
    for (const u of ['/', '/projects', `/projects/${CAMPAIGN}`, '/login']) {
      await warm.goto(APP + u)
      await warm.waitForLoadState('networkidle')
    }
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

  // Klik yang berpindah halaman: waktu menunggu halaman baru dimuat dipotong dari video.
  async function nav(locator, url, { caption } = {}) {
    await r.moveTo(locator)
    await r.pause(180)
    await r.cut(async () => {
      await page.mouse.down()
      await page.mouse.up()
      await page.waitForURL(url, { timeout: 60000 })
      await ready()
      if (caption !== undefined) await r.caption(caption)
      await r.pause(300)
    })
  }
  async function jump(url, caption, before) {
    await r.cut(async () => {
      if (before) await before()
      await page.goto(url)
      await ready()
      await r.caption(caption)
      await r.pause(300)
    })
  }
  // Ganti akun tanpa adegan login: token disimpan seperti yang dilakukan @nuxtjs/auth.
  async function useToken(token) {
    const value = `Bearer ${token}`
    await page.evaluate((v) => {
      localStorage.setItem('auth._token.local', v)
      localStorage.setItem('auth.strategy', 'local')
    }, value)
    const { hostname } = new URL(APP)
    await context.addCookies([
      { name: 'auth._token.local', value: encodeURIComponent(value), domain: hostname, path: '/' },
      { name: 'auth.strategy', value: 'local', domain: hostname, path: '/' },
    ])
  }

  try {
    await scenes()
  } catch (err) {
    await page.screenshot({ path: path.join(OUT, 'crowdfunding-error.png') }).catch(() => {})
    await browser.close()
    throw err
  }

  async function scenes() {
  // 1. Beranda dan halaman Explore sebagai pengunjung.
  await jump(APP + '/', '1 · Jelajahi campaign')
  await r.pause(1300)
  await r.scrollBy(await page.locator('#projects').evaluate((el) => el.getBoundingClientRect().top - 40), 30)
  await r.pause(500)
  await r.moveTo(page.locator('.card-project').nth(1))
  await r.pause(900)
  await nav(page.getByRole('link', { name: 'View All' }), '**/projects')
  await r.pause(700)
  await r.type(page.getByPlaceholder('Search by name or description'), 'smart', 90)
  await r.pause(1300)
  await page.getByPlaceholder('Search by name or description').fill('')
  await r.click(page.getByRole('tab', { name: /Funded/ }), { wait: 1100 })
  await r.click(page.getByRole('tab', { name: /All/ }), { wait: 500 })
  await r.scrollBy(320)
  await r.pause(400)
  await nav(page.locator('.campaign-card').filter({ hasText: 'Kibo' }), `**/projects/${CAMPAIGN}`, { caption: '2 · Detail campaign' })

  // 2. Detail campaign: galeri, progres pendanaan, perks.
  await r.pause(800)
  await r.click(page.locator('.thumb').nth(2), { wait: 700 })
  await r.click(page.locator('.thumb').nth(1), { wait: 700 })
  await r.click(page.locator('.thumb').nth(0), { wait: 500 })
  await nav(page.getByRole('link', { name: 'Sign in to Fund' }), '**/login', { caption: '3 · Login' })

  // 3. Login sebagai backer.
  await r.pause(500)
  await r.type(page.locator('#login-email'), DEMO.backer.email)
  await r.type(page.locator('#login-password'), DEMO.password)
  await r.pause(250)
  await r.click(page.getByRole('button', { name: 'Sign In' }), { wait: 0 })
  await page.waitForURL((u) => !u.pathname.startsWith('/login'))
  await jump(APP + `/projects/${CAMPAIGN}`, '4 · Dukung lewat Midtrans (sandbox)')

  // 4. Pilih nominal, bayar di Midtrans Snap dengan kartu uji.
  await r.pause(700)
  await r.scrollBy(260)
  await r.pause(300)
  await r.click(page.getByRole('button', { name: 'Rp 250.000' }), { wait: 600 })
  await nav(page.getByRole('button', { name: 'Fund Now' }), /midtrans\.com/, { caption: '4 · Dukung lewat Midtrans (sandbox)' })
  await page.getByText('Pembayaran Kartu').waitFor()
  await r.pause(900)
  await r.click(page.getByText('Pembayaran Kartu'), { wait: 700 })
  await r.type(page.locator('input[autocomplete="cc-number"]'), '4811111111111114', 45)
  await r.type(page.locator('#card-expiry'), '1230', 70)
  await r.type(page.locator('#card-cvv'), '123', 70)
  await r.pause(400)
  await r.click(page.getByRole('button', { name: 'Bayar sekarang' }), { wait: 0 })
  await page.getByText('Pembayaran berhasil').waitFor({ timeout: 60000 })
  await r.pause(1600)
  await r.cut(async () => {
    await page.waitForURL(`${APP}/transaction/finish**`, { timeout: 60000 })
    await ready()
    await r.caption('5 · Status dari webhook Midtrans')
    await r.pause(300)
  })

  // 5. Halaman hasil, lalu riwayat transaksi: status sudah "paid" dari webhook / Status API.
  await r.pause(1800)
  await nav(page.getByRole('link', { name: 'View my transactions' }), '**/dashboard/transactions')
  await r.pause(2200)

  // 6. Dashboard pembuat campaign: dana dan backer baru langsung terlihat.
  await jump(APP + '/dashboard', '6 · Dashboard pembuat campaign', () => useToken(ownerToken))
  await r.pause(1500)
  await nav(page.locator('a').filter({ hasText: 'Kibo' }).first(), `**/dashboard/projects/${CAMPAIGN}`)
  await r.pause(1300)
  await r.scrollBy(await page.getByText('Transaction history').evaluate((el) => el.getBoundingClientRect().top - 90), 36)
  await r.pause(2200)

  // 7. Panel admin di frontend (API /api/v1/admin, role diperiksa di server).
  await jump(APP + '/admin', '7 · Panel admin', async () => {
    await useToken(adminToken)
  })
  await page.getByText('Recent transactions').waitFor()
  await page.waitForFunction(() => !document.querySelector('.admin-page-header button[disabled]'))
  await r.pause(1800)
  await r.scrollBy(await page.getByText('Recent transactions').evaluate((el) => el.getBoundingClientRect().top - 120), 30)
  await r.pause(1800)
  await r.click(page.locator('.admin-nav').getByRole('link', { name: 'Transactions' }), { wait: 0 })
  await page.waitForURL('**/admin/transactions')
  await page.locator('.admin-table').waitFor()
  await r.pause(900)
  await r.type(page.getByPlaceholder('Search order, supporter or campaign'), 'Kibo', 80)
  await r.pause(800)
  await r.click(page.locator('.admin-chip').filter({ hasText: 'Paid' }), { wait: 1800 })
  await r.caption('')
  await r.pause(500)
  }

  const video = page.video()
  await context.close()
  await browser.close()
  const raw = path.join(OUT, 'crowdfunding-raw.webm')
  renameSync(await video.path(), raw)
  rmSync(tmp, { recursive: true, force: true })
  writeFileSync(path.join(OUT, 'crowdfunding-cuts.json'), JSON.stringify(r.roundedCuts(SHIFT)))
  console.log('Video mentah:', raw)
  console.log('Potongan (detik):', JSON.stringify(r.roundedCuts(SHIFT)))
  console.log('Durasi rekaman (detik):', r.now().toFixed(1))
}

await main()
