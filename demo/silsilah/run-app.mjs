// Menjalankan aplikasi Silsilah Keluarga terhubung ke Supabase LOKAL (build produksi: next build + next start).
// Variabel env diisi eksplisit di sini sehingga tidak mungkin tersambung ke Supabase production.
//
//   node silsilah/run-app.mjs                      repo ../../../Silsilah-Keluarga
//   SILSILAH_DIR=<path> node silsilah/run-app.mjs  repo/worktree lain
//
// Aplikasi tersedia di http://127.0.0.1:3100. Perlu Next.js >= 16.5.3: versi 16.4.3 punya
// kerentanan keamanan dan Next.js menolak build/dev dengan versi tersebut.

import { spawnSync, spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { localSupabase } from './seed-demo.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const APP_DIR = process.env.SILSILAH_DIR ?? path.resolve(here, '../../../Silsilah-Keluarga')
const PORT = process.env.PORT ?? '3100'

const sb = localSupabase()
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: sb.url,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: sb.anon,
  SUPABASE_SERVICE_ROLE_KEY: sb.service,
  NEXT_TELEMETRY_DISABLED: '1',
}
console.log(`Aplikasi: ${APP_DIR}\nSupabase lokal: ${sb.url}`)

const build = spawnSync('npx', ['next', 'build'], { cwd: APP_DIR, env, stdio: 'inherit', shell: true })
if (build.status !== 0) process.exit(build.status ?? 1)

const child = spawn('npx', ['next', 'start', '-p', PORT, '-H', '127.0.0.1'], { cwd: APP_DIR, env, stdio: 'inherit', shell: true })
child.on('exit', (code) => process.exit(code ?? 0))
