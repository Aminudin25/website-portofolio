// Mengisi Supabase LOKAL (demo/silsilah) dengan keluarga FIKTIF untuk perekaman video portofolio.
// Tidak pernah menyentuh Supabase production: URL dan kunci diambil dari `supabase status` lokal.
//
//   node silsilah/seed-demo.mjs          isi data (database harus kosong: jalankan `npx supabase db reset` dulu)

import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

export function localSupabase() {
  const out = execFileSync('npx', ['supabase', 'status', '-o', 'json'], { cwd: here, encoding: 'utf8', shell: true })
  const s = JSON.parse(out.slice(out.indexOf('{')))
  if (!/127\.0\.0\.1|localhost/.test(s.API_URL)) throw new Error('Bukan Supabase lokal: ' + s.API_URL)
  return { url: s.API_URL, anon: s.ANON_KEY, service: s.SERVICE_ROLE_KEY, mailpit: s.INBUCKET_URL ?? s.MAILPIT_URL ?? 'http://127.0.0.1:54324' }
}

export const DB_CONTAINER = 'supabase_db_silsilah-demo'
export function sql(query) {
  return execFileSync('docker', ['exec', '-i', DB_CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qtA'], {
    input: query,
    encoding: 'utf8',
  }).trim()
}
const q = (v) => (v === null || v === undefined ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)

export const DEMO = {
  superAdmin: { email: 'dimas@example.com', person: 'Dimas Wiryadi' },
  branchAdmin: { email: 'fitri@example.com', person: 'Fitri Handayani', branchRoot: 'Siti Rahayu' },
  member: { email: 'galih@example.com', person: 'Galih Prasetyo' },
}

// [nama, panggilan, L/P, tahun lahir, tahun wafat|null, kota, anak ke-]
// Semua nama, tanggal, kota, dan nomor telepon di bawah ini rekaan.
const P = {}
function person(name, nick, gender, born, died = null, city = null, order = null, verified = true) {
  P[name] = { name, nick, gender, born, died, city, order, verified }
}
const married = []
const children = []
function couple(a, b, status = 'married', start = null) { married.push([a, b, status, start]) }
function kids(parents, list) { for (const c of list) for (const p of parents) children.push([p, c]) }

person('Soedarmo Wiryadi', 'Mbah Kakung', 'L', 1932, 2008, 'Yogyakarta')
person('Sutinah', 'Mbah Putri', 'P', 1936, 2015, 'Yogyakarta')
couple('Soedarmo Wiryadi', 'Sutinah', 'widowed', 1954)

const gen2 = [
  ['Bambang Wiryadi', 'Pakde Bambang', 'L', 1956, null, 'Bandung', 'Endang Sulastri', 'P', 1959],
  ['Siti Rahayu', 'Bude Siti', 'P', 1958, null, 'Semarang', 'Hadi Purnomo', 'L', 1955, 2019],
  ['Agus Santoso', 'Om Agus', 'L', 1961, null, 'Jakarta', 'Dewi Kartika', 'P', 1964],
  ['Sri Wahyuni', 'Tante Sri', 'P', 1964, null, 'Surabaya', 'Joko Susilo', 'L', 1962],
  ['Eko Prasetyo', 'Om Eko', 'L', 1968, null, 'Yogyakarta', 'Rina Marlina', 'P', 1971],
]
gen2.forEach(([n, nick, g, b, d, city, sp, sg, sb, sd = null], i) => {
  person(n, nick, g, b, d, city, i + 1)
  person(sp, null, sg, sb, sd, city, null, i !== 3)
  couple(n, sp, sd ? 'widowed' : 'married', b + 24)
})
kids(['Soedarmo Wiryadi', 'Sutinah'], gen2.map((g) => g[0]))

const gen3 = {
  'Bambang Wiryadi': [['Arif Wiryadi', 'L', 1982, 'Bandung'], ['Lestari Wiryadi', 'P', 1985, 'Bandung'], ['Dimas Wiryadi', 'L', 1990, 'Bandung']],
  'Siti Rahayu': [['Fitri Handayani', 'P', 1980, 'Semarang'], ['Yusuf Purnomo', 'L', 1983, 'Solo']],
  'Agus Santoso': [['Rizky Santoso', 'L', 1988, 'Jakarta'], ['Nadia Santoso', 'P', 1992, 'Depok']],
  'Sri Wahyuni': [['Bayu Susilo', 'L', 1987, 'Surabaya'], ['Citra Susilo', 'P', 1990, 'Malang']],
  'Eko Prasetyo': [['Galih Prasetyo', 'L', 1996, 'Yogyakarta'], ['Intan Prasetyo', 'P', 2000, 'Yogyakarta']],
}
for (const [parent, list] of Object.entries(gen3)) {
  const spouse = gen2.find((g) => g[0] === parent)[6]
  list.forEach(([n, g, b, city], i) => person(n, null, g, b, null, city, i + 1, !(n === 'Citra Susilo')))
  kids([parent, spouse], list.map((x) => x[0]))
}
person('Maya Anggraini', null, 'P', 1985, null, 'Bandung')
couple('Arif Wiryadi', 'Maya Anggraini', 'married', 2010)
person('Rudi Hermawan', null, 'L', 1978, null, 'Semarang')
couple('Fitri Handayani', 'Rudi Hermawan', 'married', 2006)

person('Kenzo Arifin', null, 'L', 2012, null, 'Bandung', 1)
person('Alya Putri Arifin', null, 'P', 2015, null, 'Bandung', 2)
kids(['Arif Wiryadi', 'Maya Anggraini'], ['Kenzo Arifin', 'Alya Putri Arifin'])
person('Raka Hermawan', null, 'L', 2008, null, 'Semarang', 1)
person('Salsabila Hermawan', 'Salsa', 'P', 2011, null, 'Semarang', 2)
person('Zahra Hermawan', null, 'P', 2016, null, 'Semarang', 3, false)
kids(['Fitri Handayani', 'Rudi Hermawan'], ['Raka Hermawan', 'Salsabila Hermawan', 'Zahra Hermawan'])

async function adminApi(sb, method, url, body) {
  const res = await fetch(sb.url + url, {
    method,
    headers: { apikey: sb.service, Authorization: `Bearer ${sb.service}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${JSON.stringify(json)}`)
  return json
}

async function main() {
  const sb = localSupabase()
  if (sql('select count(*) from person') !== '0') {
    console.log('Data sudah ada. Kosongkan dulu dengan `npx supabase db reset` di folder demo/silsilah.')
    return
  }

  const names = Object.keys(P)
  const id = (n) => `(select id from person where full_name = ${q(n)})`
  const rows = names.map((n) => {
    const p = P[n]
    return `(${q(p.name)}, ${q(p.nick)}, ${q(p.gender)}, ${p.born}, ${p.died ? q(`${p.died}-06-01`) : 'null'},
      ${q(p.died ? 'year' : 'unknown')}, ${!p.died}, ${q(p.verified)}, ${p.order ?? 'null'})`
  })
  sql(`
    begin;
    insert into person (full_name, nickname, gender, birth_year, death_date, death_precision, is_living, verified, birth_order)
    values ${rows.join(',\n')};
    insert into person_private (person_id, birth_date, birth_precision, city, phone)
      ${names.map((n, i) => `select ${id(n)}, ${q(`${P[n].born}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`)}::date,
        'day'::date_precision, ${q(P[n].city)}, ${P[n].died ? 'null' : q('0812' + String(30000000 + i * 1371).padStart(8, '0'))}`).join('\nunion all ')};
    insert into marriage (person_a, person_b, status, start_year)
      ${married.map(([a, b, s, y]) => `select ${id(a)}, ${id(b)}, ${q(s)}::marriage_status, ${y ?? 'null'}`).join('\nunion all ')};
    insert into parent_child (parent_id, child_id)
      ${children.map(([p, c]) => `select ${id(p)}, ${id(c)}`).join('\nunion all ')};
    commit;`)
  console.log(`${names.length} orang, ${married.length} pernikahan, ${children.length} relasi orang tua-anak.`)

  // Akun: dibuat lewat Admin API lokal (pendaftaran publik ditutup, sama seperti production).
  const accounts = [
    [DEMO.superAdmin.email, 'super_admin', DEMO.superAdmin.person, null],
    [DEMO.branchAdmin.email, 'admin', DEMO.branchAdmin.person, DEMO.branchAdmin.branchRoot],
    [DEMO.member.email, 'member', DEMO.member.person, null],
    ['nadia@example.com', 'member', 'Nadia Santoso', null],
    ['bayu@example.com', 'member', 'Bayu Susilo', null],
  ]
  for (const [email, role, personName, branchRoot] of accounts) {
    const user = await adminApi(sb, 'POST', '/auth/v1/admin/users', { email, email_confirm: true })
    sql(`insert into profile (user_id, role, person_id, branch_root_id)
         values (${q(user.id)}, ${q(role)}, ${id(personName)}, ${branchRoot ? id(branchRoot) : 'null'})
         on conflict (user_id) do update set role = excluded.role, person_id = excluded.person_id, branch_root_id = excluded.branch_root_id;`)
  }
  console.log(`${accounts.length} akun dibuat. Login super admin: ${DEMO.superAdmin.email} (kode OTP ada di Mailpit ${sb.mailpit}).`)
}

if (import.meta.url === (process.argv[1] && pathToFileURL(process.argv[1]).href)) await main()
