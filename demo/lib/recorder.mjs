// Helper perekaman demo bersama: kursor tiruan, keterangan adegan, gerakan mouse halus, dan pencatat potongan.
// Video headless Playwright tidak menampilkan kursor, jadi kursor digambar sendiri di halaman.

// Kursor tiruan + keterangan adegan, karena video headless tidak menampilkan kursor.
export const OVERLAY = () => {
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

export function createRecorder(page) {
  let mouse = { x: 640, y: 360 }
  const cuts = []
  const t0 = Date.now()
  const now = () => (Date.now() - t0) / 1000
  const pause = (ms) => page.waitForTimeout(ms)

  async function moveTo(locator) {
    await locator.scrollIntoViewIfNeeded()
    const box = await locator.boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    const dist = Math.hypot(x - mouse.x, y - mouse.y)
    await page.mouse.move(x, y, { steps: Math.max(12, Math.min(40, Math.round(dist / 18))) })
    mouse = { x, y }
  }
  async function click(locator, { wait = 450 } = {}) {
    await moveTo(locator)
    await pause(180)
    await page.mouse.down()
    await page.mouse.up()
    await pause(wait)
  }
  async function type(locator, text, delay = 55) {
    await click(locator, { wait: 150 })
    await locator.pressSequentially(text, { delay })
  }
  async function scrollBy(dy, steps = 18) {
    for (let i = 0; i < steps; i++) {
      await page.mouse.wheel(0, dy / steps)
      await pause(16)
    }
  }
  async function caption(text) {
    await page.evaluate((t) => {
      sessionStorage.setItem('__demo_caption', t)
      const el = document.getElementById('__demo_caption')
      if (el) el.textContent = t
    }, text)
  }
  // Tandai rentang waktu yang dibuang saat encode (layar kosong, menunggu halaman dimuat).
  async function cut(fn) {
    const start = now()
    await fn()
    cuts.push([start, now()])
  }
  // shift: koreksi selisih jam perekam terhadap timeline video (video Playwright mulai sedikit lebih lambat).
  const roundedCuts = (shift = 0) =>
    cuts.map(([a, b]) => [Math.max(0, +(a + shift).toFixed(2)), Math.max(0, +(b + shift).toFixed(2))])
  return { pause, moveTo, click, type, scrollBy, caption, cut, now, cuts, roundedCuts }
}
