// Mengambil kode OTP terbaru untuk sebuah email dari Mailpit lokal (Supabase local dev).
export async function latestOtp(mailpitUrl, email, since = 0, timeoutMs = 20000) {
  const end = Date.now() + timeoutMs
  while (Date.now() < end) {
    const res = await fetch(`${mailpitUrl}/api/v1/search?query=${encodeURIComponent('to:' + email)}&limit=5`)
    const data = await res.json()
    const msg = (data.messages ?? []).find((m) => new Date(m.Created).getTime() >= since)
    if (msg) {
      const full = await (await fetch(`${mailpitUrl}/api/v1/message/${msg.ID}`)).json()
      const code = (full.Text ?? full.HTML ?? '').match(/\b(\d{6})\b/)
      if (code) return code[1]
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error('Kode OTP tidak ditemukan di Mailpit untuk ' + email)
}
