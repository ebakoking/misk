// Sipariş sunucusu (Cloudflare Worker). Yayında derleme sırasında VITE_API ile verilir.
export const API = (import.meta.env.VITE_API || 'http://localhost:8787').replace(/\/$/, '')

export async function apiIstek(yol, secenek = {}) {
  const r = await fetch(API + yol, { ...secenek, headers: { 'content-type': 'application/json', ...(secenek.headers || {}) } })
  const veri = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(veri.hata || `Sunucu yanıt vermedi (${r.status})`)
  return veri
}
