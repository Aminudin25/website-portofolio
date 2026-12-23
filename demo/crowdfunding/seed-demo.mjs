// Mengisi database Crowdfunding (GoCrowd) dengan data FIKTIF untuk perekaman video portofolio.
//
// Prasyarat (lihat demo/README.md):
//   - MySQL dan backend Crowdfunding berjalan (API_URL, default http://localhost:8081).
//   - Konfigurasi database dibaca dari <CROWDFUNDING_DIR>/backend/.env (DB_NAME, DB_PASSWORD).
//
// Pemakaian:
//   node crowdfunding/seed-demo.mjs           isi data demo (dilewati kalau sudah pernah diisi)
//   node crowdfunding/seed-demo.mjs --reset   hapus data demo lama, lalu isi ulang
//
// User dan campaign dibuat lewat API (jadi melewati validasi, bcrypt, dan pembuatan slug aplikasi).
// Riwayat transaksi dimasukkan lewat SQL karena pembayaran sungguhan hanya bisa lewat Midtrans.
// Dua campaign contoh bawaan seed (id 1 dan 2) diganti isinya menjadi campaign demo.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
export const CROWDFUNDING_DIR = process.env.CROWDFUNDING_DIR ?? path.resolve(here, '../../../Crowdfunding')
export const API = process.env.API_URL ?? 'http://localhost:8081'
const MYSQL_CONTAINER = process.env.MYSQL_CONTAINER ?? 'mysql-local'
const STATIC = path.join(CROWDFUNDING_DIR, 'frontend/static')

function readEnv(file) {
  if (!existsSync(file)) return {}
  return Object.fromEntries(
    readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/))
      .filter(Boolean)
      .map((m) => [m[1], m[2]]),
  )
}
const env = readEnv(path.join(CROWDFUNDING_DIR, 'backend/.env'))
const DB = process.env.DB_NAME ?? env.DB_NAME ?? 'crowdfunding'
const DB_PASSWORD = process.env.DB_PASSWORD ?? env.DB_PASSWORD ?? ''

// Penanda transaksi hasil seed. Transaksi lain milik akun demo dibuat saat rekaman (lewat Midtrans sandbox).
export const SEED_CODE = 'CF-DEMO-'

export const DEMO = {
  password: 'demo12345',
  backer: { name: 'Andi Wijaya', occupation: 'Product Designer', email: 'andi@demo.local' },
  owner: { name: 'Raka Pratama', occupation: 'Hardware Founder', email: 'raka@demo.local' },
  // Campaign yang didukung di video, dan nominalnya.
  featuredCampaignId: 1,
  fundAmount: 250000,
}

const CREATORS = [
  DEMO.owner,
  { name: 'Nadia Putri', occupation: 'Agritech Engineer', email: 'nadia@demo.local' },
  { name: 'Bima Santoso', occupation: 'Biomedical Engineer', email: 'bima@demo.local' },
  { name: 'Sari Lestari', occupation: 'IoT Developer', email: 'sari@demo.local' },
  { name: 'Dimas Haryanto', occupation: 'Audio Engineer', email: 'dimas@demo.local' },
]

const BACKER_NAMES = [
  'Putri Anggraini', 'Fajar Nugroho', 'Rina Kartika', 'Yoga Prasetyo', 'Dewi Maharani', 'Arif Setiawan',
  'Maya Salsabila', 'Hendra Kusuma', 'Intan Permata', 'Rizky Ramadhan', 'Laras Wulandari', 'Bayu Saputra',
  'Citra Ayuningtyas', 'Galih Firmansyah', 'Nurul Hidayah', 'Teguh Wibowo', 'Ayu Lestari', 'Reza Mahendra',
  'Siti Rahmawati', 'Wahyu Hidayat', 'Anisa Fitriani', 'Doni Kurniawan', 'Melati Sukma', 'Iqbal Maulana',
  'Fitri Handayani', 'Agus Susanto', 'Vina Oktaviani', 'Ilham Akbar',
]

// goal dan raised dipilih supaya persentase di beranda (current / goal * 100, tanpa pembulatan) tampil bulat.
const CAMPAIGNS = [
  {
    id: 1,
    creator: 'raka@demo.local',
    name: 'Kibo: Wireless Mechanical Keyboard',
    short: 'A compact 75% mechanical keyboard, designed and assembled in Bandung.',
    description:
      'Kibo is a hot-swappable 75% wireless keyboard built for people who type all day.\n\n' +
      'We spent 14 months prototyping the case, the gasket mount and the firmware. ' +
      'Every unit is assembled and tested by our small team in Bandung, using switches and keycaps from local suppliers.\n\n' +
      'Your support pays for the first production run of 1,000 units and the tooling for the aluminium case.',
    perks: 'Early-bird price for Kibo, Your name engraved on the case, Exclusive keycap set',
    goal: 60000000,
    raised: 42000000,
    images: ['project-image.jpg', 'project-slider-2.jpg', 'project-slider-3.jpg', 'project-slider-4.jpg'],
  },
  {
    id: 2,
    creator: 'nadia@demo.local',
    name: 'Sky Tani: Mapping Drones for Smallholder Farms',
    short: 'Affordable drone mapping that helps small rice farmers spot problems early.',
    description:
      'Sky Tani flies over rice fields and turns the photos into a simple health map that farmers can read on their phone.\n\n' +
      'Farmer groups share one drone, so each family pays less than a sack of fertiliser per season.\n\n' +
      'Funds go to 10 drones, pilot training and a six-month trial with farmer groups in West Java.',
    perks: 'Field report from the pilot villages, Name on the Sky Tani drone, Visit a mapping flight',
    goal: 150000000,
    raised: 60000000,
    images: ['project-thumbnail-2.jpg'],
  },
  {
    creator: 'bima@demo.local',
    name: 'Lengan: An Affordable Bionic Arm',
    short: 'A 3D-printed bionic arm that costs a tenth of an imported one.',
    description:
      'Lengan is a muscle-controlled prosthetic arm made from 3D-printed parts and off-the-shelf sensors.\n\n' +
      'Imported bionic arms cost hundreds of millions of rupiah. We want to bring that below Rp 15 million, ' +
      'and fit the first 20 arms free of charge through partner clinics.',
    perks: 'Thank-you video from the first users, Progress updates every month, Open-source design files',
    goal: 80000000,
    raised: 84000000,
    images: ['project-thumbnail-1.jpg'],
  },
  {
    creator: 'sari@demo.local',
    name: 'Ruang: Smart Thermostat for Tropical Homes',
    short: 'Cuts air-conditioning bills by learning when your rooms are actually used.',
    description:
      'Ruang learns your daily routine and switches the air conditioner on only when it is needed.\n\n' +
      'In our test homes it reduced electricity use by up to 30%. It works with most split AC units through infrared.',
    perks: 'One Ruang thermostat at backer price, Free mobile app premium for a year',
    goal: 45000000,
    raised: 13500000,
    images: ['project-thumbnail-5.jpg'],
  },
  {
    creator: 'raka@demo.local',
    name: 'KunciKos: Smart Lock for Boarding Houses',
    short: 'Keyless entry for boarding houses, managed from one phone app.',
    description:
      'KunciKos lets boarding house owners give and revoke access to rooms from their phone, without copying keys.\n\n' +
      'Tenants open their door with the app or a PIN. Owners see who came in and when.',
    perks: 'One KunciKos lock at backer price, Free installation in Bandung',
    goal: 35000000,
    raised: 21000000,
    images: ['project-thumbnail-6.jpg'],
  },
  {
    creator: 'dimas@demo.local',
    name: 'Dengar: Sweat-proof Earbuds for Riders',
    short: 'Earbuds that stay put and keep you aware of traffic on a motorbike.',
    description:
      'Dengar earbuds have a traffic-aware mode that lets outside sounds through, so riders and runners stay safe.\n\n' +
      'They are sweat-proof, fit under a helmet and last 10 hours on one charge.',
    perks: 'One pair of Dengar earbuds, Custom colour of your choice',
    goal: 50000000,
    raised: 7500000,
    images: ['project-thumbnail-4.jpg'],
  },
]

// ---------- util ----------

let seed = 20261223
function rand() {
  // mulberry32: deterministik supaya data demo sama setiap kali dibuat ulang.
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)]

export function sql(query) {
  return execFileSync(
    'docker',
    ['exec', '-i', '-e', `MYSQL_PWD=${DB_PASSWORD}`, MYSQL_CONTAINER, 'mysql', '-uroot', '--default-character-set=utf8mb4', '-N', '-B', DB],
    { input: query, encoding: 'utf8' },
  ).trim()
}
export const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`

// Waktu lokal Asia/Jakarta, sama seperti yang ditulis GORM (loc=Local).
const jakarta = (ms) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 19).replace('T', ' ')

async function api(method, url, { token, body, form } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body) headers['Content-Type'] = 'application/json'
  const res = await fetch(API + url, { method, headers, body: form ?? (body ? JSON.stringify(body) : undefined) })
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${JSON.stringify(json?.meta ?? json)}`)
  return json?.data
}

export async function signIn(email, password = DEMO.password) {
  return (await api('POST', '/api/v1/sessions', { body: { email, password } })).token
}

async function ensureUser({ name, occupation, email }) {
  const available = (await api('POST', '/api/v1/email_checkers', { body: { email } })).is_available
  if (available) await api('POST', '/api/v1/users', { body: { name, occupation, email, password: DEMO.password } })
  return Number(sql(`SELECT id FROM users WHERE email = ${q(email)};`))
}

async function uploadImage(token, campaignId, file, isPrimary) {
  const form = new FormData()
  form.append('campaign_id', String(campaignId))
  form.append('is_primary', String(isPrimary))
  const bytes = readFileSync(path.join(STATIC, file))
  form.append('file', new Blob([bytes], { type: 'image/jpeg' }), `gocrowd-demo-${campaignId}-${file}`)
  await api('POST', '/api/v1/campaign-images', { token, form })
}

// Kembalikan total dana dan jumlah backer campaign sesuai transaksi "paid", seperti yang dilakukan webhook.
export function recomputeTotals(ids) {
  sql(`
    UPDATE campaigns c SET
      current_amount = (SELECT COALESCE(SUM(amount), 0) FROM transactions t WHERE t.campaign_id = c.id AND t.status = 'paid'),
      backer_count   = (SELECT COUNT(*) FROM transactions t WHERE t.campaign_id = c.id AND t.status = 'paid')
    WHERE c.id IN (${ids.join(',')});`)
}

function resetDemo() {
  sql(`
    DELETE t FROM transactions t JOIN users u ON u.id = t.user_id WHERE u.email LIKE '%@demo.local';
    DELETE t FROM transactions t JOIN campaigns c ON c.id = t.campaign_id JOIN users u ON u.id = c.user_id
      WHERE u.email LIKE '%@demo.local' AND c.id NOT IN (1, 2);
    DELETE i FROM campaign_images i JOIN campaigns c ON c.id = i.campaign_id JOIN users u ON u.id = c.user_id
      WHERE u.email LIKE '%@demo.local' AND c.id NOT IN (1, 2);
    DELETE c FROM campaigns c JOIN users u ON u.id = c.user_id WHERE u.email LIKE '%@demo.local' AND c.id NOT IN (1, 2);
    DELETE FROM campaign_images WHERE campaign_id IN (1, 2) AND file_name LIKE '%gocrowd-demo-%';`)
}

// ---------- isi data ----------

async function main() {
  const reset = process.argv.includes('--reset')
  const already = sql(`SELECT COUNT(*) FROM campaigns WHERE name = ${q(CAMPAIGNS[0].name)};`) !== '0'
  if (already && !reset) {
    console.log('Data demo sudah ada. Pakai --reset untuk membuat ulang.')
    return
  }
  if (reset) resetDemo()

  // Akun pembuat campaign, akun yang dipakai di video, dan para backer.
  const users = {}
  for (const u of [...CREATORS, DEMO.backer]) users[u.email] = await ensureUser(u)
  const backerIds = []
  for (const name of BACKER_NAMES) {
    const email = name.toLowerCase().replace(/[^a-z]+/g, '.') + '@demo.local'
    backerIds.push(await ensureUser({ name, occupation: 'Supporter', email }))
  }
  const tokens = {}
  for (const u of CREATORS) tokens[u.email] = await signIn(u.email)

  // Campaign: id 1 dan 2 diambil alih dari data contoh, sisanya dibuat lewat API.
  const campaignIds = []
  for (const c of CAMPAIGNS) {
    let id = c.id
    if (id) {
      sql(`
        UPDATE campaigns SET user_id = ${users[c.creator]}, name = ${q(c.name)}, short_description = ${q(c.short)},
          description = ${q(c.description)}, perks = ${q(c.perks)}, goal_amount = ${c.goal},
          slug = ${q(c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + users[c.creator])},
          updated_at = NOW()
        WHERE id = ${id};
        UPDATE campaign_images SET is_primary = 0 WHERE campaign_id = ${id};`)
    } else {
      id = (await api('POST', '/api/v1/campaigns', {
        token: tokens[c.creator],
        body: { name: c.name, short_description: c.short, description: c.description, goal_amount: c.goal, perks: c.perks },
      })).id
    }
    // Gambar utama diunggah pertama. Unggahan is_primary=true menjadi gambar utama di daftar campaign,
    // sedangkan halaman detail memakai gambar campaign yang paling awal diunggah.
    const [primary, ...rest] = c.images
    await uploadImage(tokens[c.creator], id, primary, true)
    for (const file of rest) await uploadImage(tokens[c.creator], id, file, false)
    c.id = id
    campaignIds.push(id)
  }
  // Gambar lama (contoh bawaan seed) untuk campaign 1 dan 2 tidak dipakai lagi.
  sql(`DELETE FROM campaign_images WHERE campaign_id IN (1, 2) AND file_name NOT LIKE '%gocrowd-demo-%';`)

  // Riwayat transaksi 45 hari terakhir. Transaksi lama yang sudah ada (bukan demo) tetap dihitung.
  const amounts = [50000, 50000, 100000, 100000, 100000, 150000, 250000, 250000, 500000, 500000, 750000, 1000000, 2000000]
  const rows = []
  let n = 0
  const now = Date.now()
  const addRow = (campaignId, userId, amount, status, ago) => {
    n++
    const at = jakarta(now - ago)
    rows.push(`(${campaignId}, ${userId}, ${amount}, '${status}', '${SEED_CODE}${n}', '', '${at}', '${at}')`)
  }
  const DAY = 86400_000
  for (const c of CAMPAIGNS) {
    const existing = Number(sql(`SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE campaign_id = ${c.id} AND status = 'paid';`))
    let remaining = c.raised - existing
    while (remaining > 0) {
      let amount = Math.min(pick(amounts), remaining)
      if (remaining - amount > 0 && remaining - amount < 50000) amount = remaining
      remaining -= amount
      addRow(c.id, pick(backerIds), amount, 'paid', 3 * 3600_000 + rand() * 45 * DAY)
    }
    // Beberapa pembayaran yang dibatalkan atau kedaluwarsa, supaya riwayat terlihat wajar.
    for (let i = 0; i < 3; i++) addRow(c.id, pick(backerIds), pick(amounts), 'cancelled', 2 * DAY + rand() * 40 * DAY)
  }
  // Riwayat milik akun di video: sudah pernah mendukung beberapa campaign lain.
  const andi = users[DEMO.backer.email]
  addRow(CAMPAIGNS[2].id, andi, 500000, 'paid', 31 * DAY)
  addRow(CAMPAIGNS[4].id, andi, 250000, 'paid', 12 * DAY)
  addRow(CAMPAIGNS[1].id, andi, 100000, 'cancelled', 6 * DAY)
  addRow(CAMPAIGNS[3].id, andi, 150000, 'paid', 2 * DAY)
  // Akun di video ikut menambah dana; kurangi dari transaksi backer lain di campaign yang sama supaya target tetap pas.
  for (const [ci, amount] of [[2, 500000], [4, 250000], [3, 150000]]) {
    const c = CAMPAIGNS[ci]
    const idx = rows.findIndex((r) => r.startsWith(`(${c.id}, `) && r.includes(`, ${amount}, 'paid'`) && !r.includes(`, ${andi}, `))
    if (idx >= 0) rows.splice(idx, 1)
    else throw new Error(`Tidak ada transaksi ${amount} untuk diganti di campaign ${c.id}`)
  }

  for (let i = 0; i < rows.length; i += 200) {
    sql(`INSERT INTO transactions (campaign_id, user_id, amount, status, code, payment_url, created_at, updated_at) VALUES
      ${rows.slice(i, i + 200).join(',\n')};`)
  }
  recomputeTotals(campaignIds)

  console.log(sql(`SELECT id, name, goal_amount, current_amount, backer_count FROM campaigns ORDER BY id;`))
  console.log(`\n${rows.length} transaksi demo. Login: ${DEMO.backer.email} / ${DEMO.owner.email}, password ${DEMO.password}`)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main()
