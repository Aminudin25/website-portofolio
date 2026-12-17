import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
const [video, outDir, ...times] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge' })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
await p.goto(pathToFileURL(video).href); await p.evaluate(() => { const v = document.querySelector("video"); v.id = "v"; v.muted = true; v.pause(); v.removeAttribute("controls"); v.style.cssText = "width:1280px;height:720px;position:fixed;inset:0;background:#000" })
await p.waitForFunction(() => document.getElementById('v').readyState >= 1)
const dur = await p.evaluate(() => new Promise(r => { const v = document.getElementById('v'); if (isFinite(v.duration)) r(v.duration); v.currentTime = 1e6; v.onseeked = () => { const d = v.duration; v.currentTime = 0; r(d) } }))
console.log('duration', dur)
for (const t of times.length ? times.map(Number) : Array.from({ length: 12 }, (_, i) => (dur * (i + 0.5)) / 12)) {
  await p.evaluate(t => new Promise(r => { const v = document.getElementById('v'); v.onseeked = () => r(); v.currentTime = t }), t)
  await p.screenshot({ path: `${outDir}/f-${t.toFixed(1).padStart(5, '0')}.png` })
}
await b.close()
