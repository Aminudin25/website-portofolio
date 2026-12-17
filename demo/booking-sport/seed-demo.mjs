// Mengisi database demo Booking Sport dengan data FIKTIF untuk perekaman video portofolio.
//
// Prasyarat (lihat demo/README.md):
//   - Postgres & Redis dari docker-compose book-sport sudah jalan (container book-sport-postgres).
//   - Backend jalan dengan DATABASE_NAME=book_sport_demo di API_URL (default http://localhost:8090).
//
// Pemakaian:
//   node booking-sport/seed-demo.mjs           mengisi data (database harus baru di-migrate + seed)
//   node booking-sport/seed-demo.mjs --reset   drop & buat ulang database demo, migrate, seed, lalu isi data
//                                              (backend harus di-restart setelah reset, lalu jalankan tanpa --reset)
//
// Riwayat booking (tanggal yang sudah lewat) dimasukkan lewat SQL, karena aplikasi memang menolak booking
// di masa lalu. Semua data lain dibuat lewat API supaya melewati aturan bisnis aplikasi yang sebenarnya.

import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'

const API = process.env.API_URL ?? 'http://localhost:8090'
const DB = process.env.DEMO_DB ?? 'book_sport_demo'
const PG_CONTAINER = process.env.PG_CONTAINER ?? 'book-sport-postgres'
const here = path.dirname(fileURLToPath(import.meta.url))
const BOOK_SPORT_DIR = process.env.BOOK_SPORT_DIR ?? path.resolve(here, '../../../book-sport')

export const DEMO = {
  password: 'demo12345',
  admin: { email: 'superadmin@admin.com', password: 'admin123' },
  owner: { email: 'mitra@demo.local', password: 'mitra12345' },
  customer: { name: 'Andi Wijaya', email: 'andi@demo.local', phone: '081234500001' },
  pendingOwner: { name: 'Hendra Gunawan', email: 'hendra@demo.local', phone: '081234500099' },
  // Slot yang sengaja dikosongkan untuk adegan booking di video: besok, Lapangan Futsal A, 19.00-21.00.
  recordSlot: { fieldName: 'Lapangan Futsal A', start: 19, end: 21 },
}

// ---------- util ----------

let seed = 20261217
function rand() {
  // mulberry32: deterministik supaya data demo sama setiap kali dibuat ulang.
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)]
const chance = (p) => rand() < p

export function jakartaDate(offsetDays = 0) {
  const d = new Date(Date.now() + 7 * 3600_000 + offsetDays * 86400_000)
  return d.toISOString().slice(0, 10)
}
const jakartaHour = () => new Date(Date.now() + 7 * 3600_000).getUTCHours()

export function sql(query) {
  return execFileSync('docker', ['exec', '-i', PG_CONTAINER, 'psql', '-U', 'postgres', '-d', DB, '-v', 'ON_ERROR_STOP=1', '-qtA'], {
    input: query,
    encoding: 'utf8',
  }).trim()
}
const q = (s) => `'${String(s).replace(/'/g, "''")}'`

async function api(method, url, { token, body, form } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body) headers['Content-Type'] = 'application/json'
  const res = await fetch(API + url, { method, headers, body: form ?? (body ? JSON.stringify(body) : undefined) })
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${json?.message ?? ''}`)
  return json?.data
}

async function signIn(email, password) {
  return (await api('POST', '/signin', { body: { email, password } })).access_token
}

async function signUp(name, email, phone) {
  await api('POST', '/signup', {
    body: { name, email, phone, password: DEMO.password, password_confirmation: DEMO.password },
  })
  return signIn(email, DEMO.password)
}

// Dokumen KTP palsu yang jelas bertanda fiktif, dirender sebagai PNG.
let browser
async function fakeKtp(name, nik) {
  browser ??= await chromium.launch({ channel: 'msedge' })
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
  await page.setContent(`
    <body style="margin:0;font-family:Segoe UI,Arial;background:#cfe3f5">
      <div style="margin:20px;height:360px;border-radius:14px;background:linear-gradient(135deg,#e8f1fb,#b9d4ee);
                  padding:22px 26px;box-sizing:border-box;position:relative;overflow:hidden">
        <div style="text-align:center;font-weight:700;font-size:15px">PROVINSI DEMO · KABUPATEN CONTOH</div>
        <div style="font-size:14px;margin-top:14px;line-height:1.9">
          NIK : <b>${nik}</b><br>Nama : <b>${name.toUpperCase()}</b><br>Tempat/Tgl Lahir : BANDUNG, 01-01-1990<br>
          Alamat : JL. CONTOH NO. 123<br>Pekerjaan : WIRASWASTA</div>
        <div style="position:absolute;right:28px;top:70px;width:120px;height:150px;background:#9fb7cf;border-radius:6px"></div>
        <div style="position:absolute;left:-40px;top:150px;transform:rotate(-14deg);font-size:46px;font-weight:900;
                    color:rgba(200,30,30,.55);white-space:nowrap">CONTOH · DATA FIKTIF</div>
      </div>
    </body>`)
  const png = await page.screenshot()
  await page.close()
  return png
}

async function uploadKtp(token, name, nik) {
  const form = new FormData()
  form.append('type', 'ktp')
  form.append('file', new Blob([await fakeKtp(name, nik)], { type: 'image/png' }), 'ktp-contoh.png')
  return (await api('POST', '/auth/kyc-documents', { token, form })).id
}

async function registerVenue(token, owner, venue) {
  const nik = venue.nik
  const ktpId = await uploadKtp(token, owner.name, nik)
  const data = await api('POST', '/auth/venues', {
    token,
    body: {
      name: venue.name,
      description: venue.description,
      address: venue.address,
      city: venue.city,
      province: venue.province,
      latitude: null,
      longitude: null,
      phone: owner.phone,
      photo: '',
      open_hour: venue.open,
      close_hour: venue.close,
      timezone: 'Asia/Jakarta',
      business_type: 'individual',
      owner_name: owner.name,
      owner_phone: owner.phone,
      nik,
      ktp_document_id: ktpId,
      bank_name: venue.bank,
      bank_account_number: venue.account,
      bank_account_name: owner.name,
      company_name: '',
      nib: '',
      npwp: '',
      nib_document_id: 0,
      npwp_document_id: 0,
      deed_document_id: 0,
      owner_source_venue_id: 0,
    },
  })
  return data.venue.id
}

// ---------- data fiktif ----------

const CUSTOMERS = [
  ['Rizky Pratama', 'rizky'], ['Dimas Saputra', 'dimas'], ['Ayu Lestari', 'ayu'], ['Fajar Nugroho', 'fajar'],
  ['Sinta Maharani', 'sinta'], ['Budi Santoso', 'budi'], ['Nadia Putri', 'nadia'], ['Galih Ramadhan', 'galih'],
  ['Intan Permata', 'intan'], ['Yoga Pradana', 'yoga'],
]
const WALK_IN_NAMES = ['Tim PT Maju Jaya', 'Komunitas Futsal Kopo', 'Pak Wawan', 'Bu Ratna', 'Tim Alumni SMAN 5',
  'Kevin', 'Arief & kawan-kawan', 'Karang Taruna RW 07']

const SPORT = { futsal: 1, miniSoccer: 2, badminton: 4, basket: 5, tenis: 7, padel: 8 }

const NEW_VENUES = [
  {
    owner: { name: 'Rudi Hartono', email: 'rudi@demo.local', phone: '081234500011' },
    venue: { name: 'Arena Dago Padel & Tenis', city: 'Bandung', province: 'Jawa Barat', address: 'Jl. Contoh Dago No. 45',
      description: 'Lapangan padel dan tenis outdoor dengan pencahayaan malam.', open: 6, close: 22,
      nik: '3273010101900011', bank: 'BCA', account: '1234500011' },
    fields: [
      { name: 'Padel Court 1', sport: SPORT.padel, price: 250000, desc: 'Court padel panoramic glass', loc: 'Area utara' },
      { name: 'Padel Court 2', sport: SPORT.padel, price: 250000, desc: 'Court padel panoramic glass', loc: 'Area utara' },
      { name: 'Lapangan Tenis Hard Court', sport: SPORT.tenis, price: 150000, desc: 'Hard court standar ITF', loc: 'Area selatan' },
    ],
  },
  {
    owner: { name: 'Yusuf Maulana', email: 'yusuf@demo.local', phone: '081234500012' },
    venue: { name: 'Champion Futsal Tebet', city: 'Jakarta Selatan', province: 'DKI Jakarta', address: 'Jl. Contoh Tebet Raya No. 8',
      description: 'Futsal indoor dengan tribun penonton dan ruang ganti.', open: 8, close: 24,
      nik: '3174010101900012', bank: 'Mandiri', account: '1234500012' },
    fields: [
      { name: 'Futsal Vinyl Arena', sport: SPORT.futsal, price: 200000, desc: 'Lantai vinyl standar turnamen', loc: 'Lantai 1' },
      { name: 'Futsal Sintetis Arena', sport: SPORT.futsal, price: 180000, desc: 'Rumput sintetis generasi terbaru', loc: 'Lantai 2' },
    ],
  },
  {
    owner: { name: 'Wahyu Setiawan', email: 'wahyu@demo.local', phone: '081234500013' },
    venue: { name: 'Surabaya Basket Hall', city: 'Surabaya', province: 'Jawa Timur', address: 'Jl. Contoh Darmo No. 17',
      description: 'Lapangan basket indoor berlantai kayu.', open: 7, close: 22,
      nik: '3578010101900013', bank: 'BRI', account: '1234500013' },
    fields: [
      { name: 'Basket Indoor Court A', sport: SPORT.basket, price: 300000, desc: 'Lantai parket kayu, ring hidrolik', loc: 'Hall utama' },
      { name: 'Badminton Court 1', sport: SPORT.badminton, price: 70000, desc: 'Karpet vinyl BWF', loc: 'Hall samping' },
    ],
  },
]

const PENDING_VENUE = {
  name: 'Cimahi Mini Soccer Park', city: 'Cimahi', province: 'Jawa Barat', address: 'Jl. Contoh Cimahi No. 99',
  description: 'Mini soccer outdoor rumput sintetis, parkir luas.', open: 7, close: 22,
  nik: '3277010101900099', bank: 'BNI', account: '1234500099',
}

// ---------- reset ----------

function reset() {
  console.log('Reset database demo...')
  execFileSync('docker', ['exec', PG_CONTAINER, 'psql', '-U', 'postgres', '-c', `DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`], { stdio: 'inherit' })
  execFileSync('docker', ['exec', PG_CONTAINER, 'psql', '-U', 'postgres', '-c', `CREATE DATABASE ${DB}`], { stdio: 'inherit' })
  const env = { ...process.env, DATABASE_NAME: DB }
  for (const cmd of ['migrate', 'seed']) {
    execFileSync('go', ['run', '.', cmd], { cwd: path.join(BOOK_SPORT_DIR, 'backend'), env, stdio: 'inherit' })
  }
  console.log('Selesai. Restart backend demo, lalu jalankan script ini lagi tanpa --reset.')
}

// ---------- main ----------

async function main() {
  if (sql(`SELECT count(*) FROM users WHERE email = ${q(DEMO.customer.email)}`) !== '0') {
    console.log('Data demo sudah ada. Pakai --reset untuk membuat ulang dari awal.')
    return
  }

  const adminToken = await signIn(DEMO.admin.email, DEMO.admin.password)
  const ownerToken = await signIn(DEMO.owner.email, DEMO.owner.password)

  // 1. Rapikan venue bawaan seed supaya tidak bernama "Venue Utama / Jl. Contoh No. 1".
  sql(`
    UPDATE users SET name = 'Rahmat Hidayat' WHERE email = ${q(DEMO.owner.email)};
    UPDATE venues SET name = 'GOR Lengkong Sport Center', slug = 'gor-lengkong-sport-center',
      address = 'Jl. Contoh Lengkong Besar No. 21', description = 'Futsal, mini soccer, dan badminton di pusat kota Bandung.'
      WHERE id = 1;
    UPDATE fields SET location = 'Gedung A' WHERE venue_id = 1;`)
  const mainFields = [
    { name: 'Lapangan Futsal B', sport: SPORT.futsal, price: 130000, desc: 'Lapangan futsal indoor lantai vinyl', loc: 'Gedung B' },
    { name: 'Lapangan Badminton 2', sport: SPORT.badminton, price: 60000, desc: 'Lapangan badminton karpet vinyl', loc: 'Gedung B' },
  ]
  for (const f of mainFields) await createField(ownerToken, 1, f, 8, 23)
  console.log('Venue utama dirapikan.')

  // 2. Venue mitra lain: daftar lewat alur KYC, disetujui admin, lalu mitra menambah lapangan.
  for (const { owner, venue, fields } of NEW_VENUES) {
    const token = await signUp(owner.name, owner.email, owner.phone)
    const venueId = await registerVenue(token, owner, venue)
    await api('PUT', `/admin/venues/${venueId}/status`, { token: adminToken, body: { status: 'active', reason: '' } })
    for (const f of fields) await createField(token, venueId, f, venue.open, venue.close)
    console.log(`Venue aktif: ${venue.name}`)
  }

  // 3. Customer.
  const customerTokens = []
  for (const [name, slug] of CUSTOMERS) {
    customerTokens.push(await signUp(name, `${slug}@demo.local`, `0812345${String(customerTokens.length + 100).padStart(5, '0')}`))
  }
  const andiToken = await signUp(DEMO.customer.name, DEMO.customer.email, DEMO.customer.phone)
  console.log(`${CUSTOMERS.length + 1} customer dibuat.`)

  // 4. Riwayat booking (SQL) dari 1 bulan sebelumnya sampai hari ini.
  insertHistory()

  // 5. Booking mendatang lewat API: customer booking, mitra mengonfirmasi sebagian.
  await createUpcoming(customerTokens, andiToken, adminToken)

  // 6. Pengajuan mitra baru yang menunggu verifikasi (adegan admin).
  const pendingToken = await signUp(DEMO.pendingOwner.name, DEMO.pendingOwner.email, DEMO.pendingOwner.phone)
  await registerVenue(pendingToken, DEMO.pendingOwner, PENDING_VENUE)
  console.log(`Pengajuan pending: ${PENDING_VENUE.name}`)

  await browser?.close()
  console.log('\nData demo siap. Akun: customer andi@demo.local / demo12345, mitra mitra@demo.local / mitra12345, admin superadmin@admin.com / admin123')
}

async function createField(token, venueId, f, open, close) {
  await api('POST', `/mitra/venues/${venueId}/fields`, {
    token,
    body: { name: f.name, description: f.desc, location: f.loc, price_per_hour: f.price, open_hour: Math.max(open, 7),
      close_hour: Math.min(close, 23), photo: '', is_active: true, sport_category_id: f.sport },
  })
}

function insertHistory() {
  const fields = sql(`SELECT f.id, f.venue_id, f.price_per_hour, f.open_hour, f.close_hour, f.name,
      (SELECT user_id FROM venue_members m WHERE m.venue_id = f.venue_id AND m.role = 'owner' LIMIT 1)
    FROM fields f WHERE f.deleted_at IS NULL ORDER BY f.id`)
    .split('\n').map((r) => r.split('|')).map(([id, venue, price, open, close, name, owner]) =>
      ({ id: +id, venue: +venue, price: +price, open: +open, close: +close, name, owner: +owner }))
  const customerIds = sql(`SELECT id FROM users WHERE email LIKE '%@demo.local' AND id NOT IN (SELECT user_id FROM venue_members)`)
    .split('\n').map(Number)

  const today = jakartaDate()
  const nowHour = jakartaHour()
  const rows = []
  const used = new Set()
  for (let offset = -40; offset <= 0; offset++) {
    const date = jakartaDate(offset)
    const weekend = [0, 6].includes(new Date(date + 'T00:00:00Z').getUTCDay())
    for (const f of fields) {
      const count = Math.floor(rand() * (weekend ? 5 : 3)) + (weekend ? 2 : 1)
      for (let i = 0; i < count; i++) {
        // Jam sore-malam lebih ramai.
        const start = chance(0.7) ? pick([16, 17, 18, 19, 20, 21].filter((h) => h < f.close - 1)) : f.open + Math.floor(rand() * (f.close - f.open - 1))
        const hours = chance(0.35) ? 2 : 1
        const end = Math.min(start + hours, f.close)
        const key = (h) => `${f.id}|${date}|${h}`
        let free = true
        for (let h = start; h < end; h++) if (used.has(key(h))) free = false
        if (!free || start < f.open) continue
        for (let h = start; h < end; h++) used.add(key(h))

        const isToday = date === today
        const played = !isToday || end <= nowHour
        let status = played ? 'completed' : 'confirmed'
        const r = rand()
        if (r < 0.12) status = 'cancelled'
        else if (played && r < 0.16) status = 'no_show'

        const source = chance(0.68) ? 'online' : chance(0.6) ? 'walk_in' : 'manual'
        const userId = source === 'online' ? pick(customerIds) : null
        const code = `BK-${date.replaceAll('-', '')}-${Math.floor(rand() * 0xffffffff).toString(16).toUpperCase().padStart(8, '0')}`
        const createdAt = `${jakartaDate(offset - Math.floor(rand() * 3))} ${String(9 + Math.floor(rand() * 10)).padStart(2, '0')}:${String(Math.floor(rand() * 60)).padStart(2, '0')}:00+07`
        rows.push(`(${q(code)}, ${userId ?? 'NULL'}, ${f.id}, ${f.venue}, ${q(date)}, ${start}, ${end}, ${(end - start) * f.price},
          ${q(status)}, '', ${q(source)}, ${q(source === 'online' ? '' : pick(WALK_IN_NAMES))},
          ${q(source === 'online' ? '' : '0813' + String(10000000 + Math.floor(rand() * 89999999)))},
          ${source === 'online' ? 'NULL' : f.owner}, ${status === 'pending' ? 'NULL' : f.owner},
          ${status === 'pending' ? 'NULL' : q(createdAt)}, ${q(createdAt)})`)
      }
    }
  }
  sql(`INSERT INTO bookings (code, user_id, field_id, venue_id, booking_date, start_hour, end_hour, total_price, status, notes,
        source, customer_name, customer_phone, created_by, status_changed_by, status_changed_at, created_at)
       VALUES ${rows.join(',\n')};`)
  console.log(`${rows.length} booking riwayat dimasukkan (sampai ${today}).`)
}

async function createUpcoming(customerTokens, andiToken, adminToken) {
  const fields = await api('GET', '/fields?limit=50')
  const list = Array.isArray(fields) ? fields : fields?.items ?? fields?.data ?? []
  const ownerTokens = new Map()
  const owners = { 1: [DEMO.owner.email, DEMO.owner.password] }
  NEW_VENUES.forEach((v) => { owners[v.venue.name] = [v.owner.email, DEMO.password] })
  async function ownerToken(field) {
    const key = field.venue.id === 1 ? 1 : field.venue.name
    if (!ownerTokens.has(key)) ownerTokens.set(key, await signIn(...owners[key]))
    return ownerTokens.get(key)
  }

  const tomorrow = jakartaDate(1)
  let created = 0
  for (let offset = 1; offset <= 7; offset++) {
    const date = jakartaDate(offset)
    for (const field of list) {
      const n = 1 + Math.floor(rand() * 3)
      for (let i = 0; i < n; i++) {
        const start = pick([9, 10, 15, 16, 17, 18, 19, 20, 21].filter((h) => h >= field.open_hour && h < field.close_hour - 1))
        if (start === undefined) continue
        const end = start + (chance(0.3) ? 2 : 1)
        const rs = DEMO.recordSlot
        if (date === tomorrow && field.name === rs.fieldName && start < rs.end && end > rs.start) continue
        try {
          const booking = await api('POST', '/auth/bookings', {
            token: pick(customerTokens),
            body: { field_id: field.id, booking_date: date, start_hour: start, end_hour: end, notes: pick(['', '', 'tim kantor', 'latihan rutin', 'sparing']) },
          })
          created++
          if (chance(0.55)) {
            await api('PUT', `/mitra/venues/${field.venue.id}/bookings/${booking.id}/status`, {
              token: await ownerToken(field), body: { status: 'confirmed' },
            })
          }
        } catch {
          // Slot bentrok dengan booking lain: memang ditolak backend, lewati saja.
        }
      }
    }
  }
  // Satu booking Andi minggu ini supaya halaman "Booking saya" tidak kosong selain booking dari video.
  const futsalB = list.find((f) => f.name === 'Lapangan Futsal B')
  if (futsalB) {
    await api('POST', '/auth/bookings', {
      token: andiToken,
      body: { field_id: futsalB.id, booking_date: jakartaDate(3), start_hour: 20, end_hour: 22, notes: 'futsal kantor' },
    }).catch(() => {})
  }
  console.log(`${created} booking mendatang dibuat lewat API.`)
}

// Hanya jalan kalau file ini dieksekusi langsung, bukan saat di-import oleh record.mjs.
if (import.meta.url === (process.argv[1] && pathToFileURL(process.argv[1]).href)) {
  if (process.argv.includes('--reset')) reset()
  else await main()
}
