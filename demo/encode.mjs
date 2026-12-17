// Mengompres video mentah Playwright menjadi MP4 kecil + poster WebP untuk situs portofolio.
//
//   node encode.mjs booking-sport [posterDetik]
//
// Input : out/<nama>-raw.webm dan (opsional) out/<nama>-cuts.json berisi [[mulai, selesai], ...] yang dibuang.
// Output: ../public/videos/<nama>.mp4 dan ../public/images/projects/<nama>.webp

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ffmpeg from 'ffmpeg-static'

const here = path.dirname(fileURLToPath(import.meta.url))
const name = process.argv[2]
const posterAt = Number(process.argv[3] ?? 1)
if (!name) throw new Error('Pakai: node encode.mjs <nama> [posterDetik]')

const SPEED = 1.15
const FPS = 30
const raw = path.join(here, 'out', `${name}-raw.webm`)
const cutsFile = path.join(here, 'out', `${name}-cuts.json`)
const cuts = existsSync(cutsFile) ? JSON.parse(readFileSync(cutsFile, 'utf8')) : []
const videoOut = path.resolve(here, '../public/videos', `${name}.mp4`)
const posterOut = path.resolve(here, '../public/images/projects', `${name}.webp`)
mkdirSync(path.dirname(videoOut), { recursive: true })
mkdirSync(path.dirname(posterOut), { recursive: true })

// Buang potongan (layar kosong saat halaman dimuat ulang), lalu percepat sedikit.
const drop = cuts.map(([a, b]) => `between(t,${a},${b})`).join('+')
const filters = [`fps=${FPS}`]
if (drop) filters.push(`select='not(${drop})'`)
filters.push(`setpts=N/(${FPS}*${SPEED})/TB`, 'scale=1280:720:flags=lanczos', 'format=yuv420p')

execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', raw, '-vf', filters.join(','), '-an', '-r', String(FPS),
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-profile:v', 'high', '-movflags', '+faststart', videoOut],
{ stdio: 'inherit' })

execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', String(posterAt), '-i', videoOut, '-frames:v', '1',
  '-c:v', 'libwebp', '-quality', '78', posterOut], { stdio: 'inherit' })

const kb = (f) => `${(statSync(f).size / 1024).toFixed(0)} KB`
console.log(`Video : ${videoOut} (${kb(videoOut)})`)
console.log(`Poster: ${posterOut} (${kb(posterOut)})`)
