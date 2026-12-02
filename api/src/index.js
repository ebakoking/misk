// MISK sipariş ve ödeme sunucusu (Cloudflare Worker + D1)
// - POST /api/siparis            : sepeti ve teslimat bilgisini alır, fiyatı sunucuda hesaplar, iyzico ödeme sayfasını başlatır
// - POST /api/iyzico-donus       : iyzico ödeme sonrası buraya döner; sonuç iyzico'dan doğrulanır, sipariş "odendi" olur
// - GET  /api/siparis/:no?g=     : müşterinin kendi siparişinin durumu (gizli anahtarla)
// - GET  /api/yonetim/siparisler : sipariş listesi (Bearer YONETIM_SIFRE)
// - PATCH /api/yonetim/siparis/:no : durum, kargo takip no, iç not
// Kart bilgisi bu sunucuya hiç gelmez: ödeme iyzico'nun kendi sayfasında alınır.

const FIYAT = 950 // TL, tek kase (fiyatın tek kaynağı sunucu: tarayıcıdan gelen fiyata güvenilmez)
const EN_FAZLA_KASE = 20
const DURUMLAR = ['odeme_bekliyor', 'odendi', 'hazirlaniyor', 'kargoda', 'teslim_edildi', 'iptal', 'odeme_basarisiz']

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    const cors = corsBasliklari(req, env)
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    try {
      const yol = url.pathname.replace(/\/+$/, '')
      if (req.method === 'POST' && yol === '/api/siparis') return json(await siparisOlustur(req, env, url), 200, cors)
      if (req.method === 'POST' && yol === '/api/iyzico-donus') return await iyzicoDonus(req, env, url)
      if (req.method === 'GET' && yol === '/api/demo-odeme') return demoSayfa(env, url)
      if (req.method === 'POST' && yol === '/api/demo-odeme') return await demoOnay(req, env, url)
      let m
      if (req.method === 'GET' && (m = yol.match(/^\/api\/siparis\/([A-Z0-9-]+)$/))) return json(await musteriDurum(env, m[1], url.searchParams.get('g')), 200, cors)
      if (yol.startsWith('/api/yonetim/')) {
        if (!(await yoneticiMi(req, env))) return json({ hata: 'Yetkisiz' }, 401, cors)
        if (req.method === 'GET' && yol === '/api/yonetim/siparisler') return json(await siparisListesi(env, url), 200, cors)
        if (req.method === 'POST' && yol === '/api/yonetim/telegram-bagla') return json(await telegramBagla(env), 200, cors)
        if (req.method === 'PATCH' && (m = yol.match(/^\/api\/yonetim\/siparis\/([A-Z0-9-]+)$/))) return json(await siparisGuncelle(req, env, m[1]), 200, cors)
      }
      if (yol === '' || yol === '/api') return json({ ad: 'MISK sipariş sunucusu', mod: odemeModu(env) }, 200, cors)
      return json({ hata: 'Bulunamadı' }, 404, cors)
    } catch (e) {
      const durum = e instanceof Hata ? e.durum : 500
      if (durum === 500) console.error(e)
      return json({ hata: e instanceof Hata ? e.message : 'Beklenmeyen bir hata oluştu' }, durum, cors)
    }
  },
}

class Hata extends Error { constructor(mesaj, durum = 400) { super(mesaj); this.durum = durum } }

// ---------------- yardımcılar ----------------
function json(veri, durum = 200, ek = {}) {
  return new Response(JSON.stringify(veri), { status: durum, headers: { 'content-type': 'application/json; charset=utf-8', ...ek } })
}
function corsBasliklari(req, env) {
  const izinli = (env.IZINLI_KOKENLER || '').split(',').map((s) => s.trim()).filter(Boolean)
  const koken = req.headers.get('origin') || ''
  if (!izinli.includes(koken)) return {}
  return { 'access-control-allow-origin': koken, 'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '600', vary: 'origin' }
}
const metin = (v, en = 200) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, en)
const rastgele = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('')
const tl = (n) => (Math.round(n * 100) / 100).toFixed(2)
function siparisNo() {
  const d = new Date(Date.now() + 3 * 3600e3) // Türkiye saati
  const g = d.toISOString().slice(2, 10).replace(/-/g, '')
  const r = crypto.getRandomValues(new Uint16Array(1))[0] % 10000
  return `MC-${g}-${String(r).padStart(4, '0')}${rastgele(1).toUpperCase()}`
}
function odemeModu(env) {
  if (env.IYZICO_API_KEY && env.IYZICO_SECRET) return (env.IYZICO_URL || '').includes('sandbox') ? 'iyzico-test' : 'iyzico'
  return env.DEMO === '1' ? 'demo' : 'kapali'
}
async function esitMi(a, b) {
  // sabit süreli karşılaştırma (şifre tahmini zamanlamadan anlaşılmasın)
  const k = await crypto.subtle.importKey('raw', crypto.getRandomValues(new Uint8Array(32)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.sign('HMAC', k, new TextEncoder().encode(s))))
  const u = new Uint8Array(x), v = new Uint8Array(y)
  let f = 0; for (let i = 0; i < u.length; i++) f |= u[i] ^ v[i]
  return f === 0
}
async function yoneticiMi(req, env) {
  const b = req.headers.get('authorization') || ''
  if (!env.YONETIM_SIFRE || !b.startsWith('Bearer ')) return false
  return esitMi(b.slice(7), env.YONETIM_SIFRE)
}

// ---------------- sipariş oluşturma ----------------
function musteriDogrula(m = {}) {
  const r = {
    ad: metin(m.ad, 60), soyad: metin(m.soyad, 60), eposta: metin(m.eposta, 120).toLowerCase(),
    tel: metin(m.tel, 20).replace(/[^\d+]/g, ''), il: metin(m.il, 40), ilce: metin(m.ilce, 60),
    adres: metin(m.adres, 400), postaKodu: metin(m.postaKodu, 10), video: !!m.video,
  }
  if (!r.ad || !r.soyad) throw new Hata('Ad ve soyad gerekli')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r.eposta)) throw new Hata('Geçerli bir e-posta gir')
  const t = r.tel.replace(/^\+?90/, '').replace(/^0/, '')
  if (!/^5\d{9}$/.test(t)) throw new Hata('Geçerli bir cep telefonu gir (05xx xxx xx xx)')
  r.tel = '+90' + t
  if (!r.il || !r.ilce || r.adres.length < 10) throw new Hata('Teslimat adresini eksiksiz yaz')
  return r
}
function sepetDogrula(sepet) {
  if (!Array.isArray(sepet) || !sepet.length) throw new Hata('Sepet boş')
  const kalemler = sepet.slice(0, EN_FAZLA_KASE).map((x) => ({
    tur: x.tur === 'special' ? 'special' : 'ozel',
    konsept: metin(x.konsept, 40), konseptAd: metin(x.konseptAd, 60),
    storyNo: Number.isFinite(+x.storyNo) ? Math.trunc(+x.storyNo) : 0,
    kaseRengi: metin(x.kaseRengi, 20),
    figurler: (Array.isArray(x.figurler) ? x.figurler : []).slice(0, 9).map((f) => ({ id: metin(f.id, 40), renk: metin(f.renk, 20), yuva: Number.isInteger(f.yuva) ? f.yuva : null })),
    koku: metin(x.koku, 40), kart: metin(x.kart, 40),
    not: metin(x.not, 180), kime: metin(x.kime, 40), kimden: metin(x.kimden, 40),
    miktar: Math.max(1, Math.min(EN_FAZLA_KASE, Math.trunc(+x.miktar || 1))),
  }))
  const adet = kalemler.reduce((a, x) => a + x.miktar, 0)
  if (adet > EN_FAZLA_KASE) throw new Hata(`Bir siparişte en fazla ${EN_FAZLA_KASE} kase`)
  return { kalemler, tutar: adet * FIYAT }
}

async function siparisOlustur(req, env, url) {
  const govde = await req.json().catch(() => { throw new Hata('Geçersiz istek') })
  if (!govde.sozlesme) throw new Hata('Mesafeli satış sözleşmesini onaylaman gerekiyor')
  const musteri = musteriDogrula(govde.musteri)
  const { kalemler, tutar } = sepetDogrula(govde.sepet)
  const mod = odemeModu(env)
  if (mod === 'kapali') throw new Hata('Ödeme şu an kapalı', 503)
  const no = siparisNo(), gizli = rastgele(16), simdi = new Date().toISOString()
  const ip = req.headers.get('cf-connecting-ip') || '85.34.78.112'
  await env.DB.prepare('INSERT INTO siparisler (no, gizli, olusturma, guncelleme, durum, tutar, musteri, sepet, odeme, kargo, notlar, mod) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(no, gizli, simdi, simdi, 'odeme_bekliyor', tutar, JSON.stringify(musteri), JSON.stringify(kalemler), null, null, null, mod).run()

  const donus = `${url.origin}/api/iyzico-donus?no=${no}`
  if (mod === 'demo') return { no, gizli, odemeUrl: `${url.origin}/api/demo-odeme?no=${no}&g=${gizli}`, mod }

  const fiyat = tl(tutar)
  const istek = {
    locale: 'tr', conversationId: no, price: fiyat, paidPrice: fiyat, currency: 'TRY', basketId: no,
    paymentGroup: 'PRODUCT', callbackUrl: donus, enabledInstallments: [1, 2, 3, 6, 9],
    buyer: {
      id: musteri.eposta, name: musteri.ad, surname: musteri.soyad, gsmNumber: musteri.tel, email: musteri.eposta,
      identityNumber: '11111111111', registrationAddress: `${musteri.adres} ${musteri.ilce}`, ip, city: musteri.il, country: 'Turkey',
      ...(musteri.postaKodu ? { zipCode: musteri.postaKodu } : {}),
    },
    shippingAddress: { contactName: `${musteri.ad} ${musteri.soyad}`, city: musteri.il, country: 'Turkey', address: `${musteri.adres} ${musteri.ilce}` },
    billingAddress: { contactName: `${musteri.ad} ${musteri.soyad}`, city: musteri.il, country: 'Turkey', address: `${musteri.adres} ${musteri.ilce}` },
    basketItems: kalemler.map((x, i) => ({ id: `${no}-${i + 1}`, name: `MISK kase · ${x.konseptAd || x.konsept} · Story N° ${x.storyNo}`, category1: 'Mum', itemType: 'PHYSICAL', price: tl(x.miktar * FIYAT) })),
  }
  const r = await iyzico(env, '/payment/iyzipos/checkoutform/initialize/auth/ecom', istek)
  if (r.status !== 'success' || !r.paymentPageUrl) {
    await durumYaz(env, no, 'odeme_basarisiz', { hata: r.errorMessage, kod: r.errorCode })
    throw new Hata(`Ödeme başlatılamadı: ${r.errorMessage || 'iyzico yanıt vermedi'}`, 502)
  }
  await env.DB.prepare('UPDATE siparisler SET odeme = ?, guncelleme = ? WHERE no = ?').bind(JSON.stringify({ token: r.token }), new Date().toISOString(), no).run()
  return { no, gizli, odemeUrl: r.paymentPageUrl, mod }
}

// ---------------- iyzico ----------------
async function iyzico(env, yol, govde) {
  const rnd = `${Date.now()}${rastgele(4)}`
  const yuk = JSON.stringify(govde)
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.IYZICO_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const imza = [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(rnd + yol + yuk)))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const yetki = 'IYZWSv2 ' + btoa(`apiKey:${env.IYZICO_API_KEY}&randomKey:${rnd}&signature:${imza}`)
  const yanit = await fetch(env.IYZICO_URL + yol, { method: 'POST', headers: { authorization: yetki, 'x-iyzi-rnd': rnd, 'content-type': 'application/json', accept: 'application/json' }, body: yuk })
  return yanit.json().catch(() => ({ status: 'failure', errorMessage: `iyzico HTTP ${yanit.status}` }))
}

async function iyzicoDonus(req, env, url) {
  const no = url.searchParams.get('no') || ''
  const form = await req.formData().catch(() => null)
  const token = form?.get('token')
  const s = await siparisBul(env, no)
  if (!s || !token) return yonlendir(env, s, 'hata')
  if (s.durum !== 'odeme_bekliyor') return yonlendir(env, s, s.durum === 'odeme_basarisiz' ? 'hata' : 'ok')
  // sonuç tarayıcıdan gelen veriye değil, iyzico'ya sorularak doğrulanır
  const r = await iyzico(env, '/payment/iyzipos/checkoutform/auth/ecom/detail', { locale: 'tr', conversationId: no, token })
  // taksitte müşterinin ödediği tutar (paidPrice) vade farkıyla artabilir; sepet tutarı (price) bizim fiyatımızla aynı olmalı
  const tamam = r.status === 'success' && r.paymentStatus === 'SUCCESS' && r.basketId === no && Math.abs(+r.price - s.tutar) < 0.01 && +r.paidPrice >= s.tutar - 0.01
  if (!tamam) {
    await durumYaz(env, no, 'odeme_basarisiz', { hata: r.errorMessage || r.paymentStatus, kod: r.errorCode })
    return yonlendir(env, s, 'hata')
  }
  await durumYaz(env, no, 'odendi', { paymentId: r.paymentId, odenen: r.paidPrice, taksit: r.installment, kart: [r.cardAssociation, r.cardFamily, r.lastFourDigits && `**** ${r.lastFourDigits}`].filter(Boolean).join(' · ') })
  await telegramBildir(env, { ...s, durum: 'odendi' })
  return yonlendir(env, s, 'ok')
}
function yonlendir(env, s, sonuc) {
  const u = new URL(env.SITE_URL)
  if (s) { u.searchParams.set('siparis', s.no); u.searchParams.set('g', s.gizli) }
  u.searchParams.set('odeme', sonuc)
  return Response.redirect(u.toString(), 303)
}

// ---------------- demo ödeme (yalnız DEMO=1 ve iyzico anahtarı yokken) ----------------
async function demoSayfa(env, url) {
  if (odemeModu(env) !== 'demo') return new Response('Kapalı', { status: 404 })
  const s = await siparisBul(env, url.searchParams.get('no') || '')
  if (!s || s.gizli !== url.searchParams.get('g')) return new Response('Sipariş bulunamadı', { status: 404 })
  const h = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Test ödemesi</title>
<style>body{font:16px system-ui;background:#1a0d10;color:#f3e6d8;display:grid;place-items:center;min-height:100vh;margin:0}main{max-width:420px;padding:32px;border:1px solid #6b3a40;border-radius:16px;background:#2a1519}b{color:#e8c48a}button{font:inherit;padding:12px 18px;border-radius:999px;border:0;margin:6px 6px 0 0;cursor:pointer}.e{background:#e8c48a;color:#2a1519}.h{background:transparent;color:#f3e6d8;border:1px solid #6b3a40}p.u{font-size:13px;color:#c9a9a0}</style>
<main><p class="u">TEST MODU · gerçek ödeme alınmaz (iyzico anahtarları girilince bu sayfa iyzico'nun ödeme sayfasıyla değişir)</p>
<h2>Sipariş ${h(s.no)}</h2><p>Tutar: <b>${h(tl(s.tutar))} TL</b></p>
<form method="post" action="/api/demo-odeme?no=${h(s.no)}&g=${h(s.gizli)}"><button class="e" name="sonuc" value="ok">Ödemeyi onayla (test)</button><button class="h" name="sonuc" value="hata">Başarısız ödeme dene</button></form></main>`, { headers: { 'content-type': 'text/html; charset=utf-8' } })
}
async function demoOnay(req, env, url) {
  if (odemeModu(env) !== 'demo') return new Response('Kapalı', { status: 404 })
  const s = await siparisBul(env, url.searchParams.get('no') || '')
  if (!s || s.gizli !== url.searchParams.get('g')) return new Response('Sipariş bulunamadı', { status: 404 })
  const sonuc = (await req.formData()).get('sonuc')
  if (s.durum === 'odeme_bekliyor') {
    if (sonuc === 'ok') { await durumYaz(env, s.no, 'odendi', { test: true, kart: 'TEST' }); await telegramBildir(env, { ...s, durum: 'odendi' }) }
    else await durumYaz(env, s.no, 'odeme_basarisiz', { test: true })
  }
  return yonlendir(env, s, sonuc === 'ok' ? 'ok' : 'hata')
}

// ---------------- veri ----------------
async function siparisBul(env, no) {
  const r = await env.DB.prepare('SELECT * FROM siparisler WHERE no = ?').bind(no).first()
  if (!r) return null
  return { ...r, musteri: JSON.parse(r.musteri || '{}'), sepet: JSON.parse(r.sepet || '[]'), odeme: r.odeme ? JSON.parse(r.odeme) : null }
}
async function durumYaz(env, no, durum, odeme) {
  const eski = await siparisBul(env, no)
  const yeni = { ...(eski?.odeme || {}), ...(odeme || {}) }
  await env.DB.prepare('UPDATE siparisler SET durum = ?, odeme = ?, guncelleme = ? WHERE no = ?').bind(durum, JSON.stringify(yeni), new Date().toISOString(), no).run()
}
async function musteriDurum(env, no, gizli) {
  const s = await siparisBul(env, no)
  if (!s || !gizli || !(await esitMi(gizli, s.gizli))) throw new Hata('Sipariş bulunamadı', 404)
  return { no: s.no, durum: s.durum, tutar: s.tutar, adet: s.sepet.reduce((a, x) => a + x.miktar, 0), kargo: s.kargo, ad: s.musteri.ad }
}
async function siparisListesi(env, url) {
  const durum = url.searchParams.get('durum')
  const q = durum && DURUMLAR.includes(durum)
    ? env.DB.prepare('SELECT * FROM siparisler WHERE durum = ? ORDER BY olusturma DESC LIMIT 300').bind(durum)
    : env.DB.prepare("SELECT * FROM siparisler WHERE durum != 'odeme_bekliyor' OR olusturma > datetime('now','-2 days') ORDER BY olusturma DESC LIMIT 300")
  const { results } = await q.all()
  const telegram = { token: !!env.TELEGRAM_TOKEN, bagli: !!(await telegramSohbet(env)) }
  return { telegram, siparisler: results.map((r) => ({ ...r, gizli: undefined, musteri: JSON.parse(r.musteri || '{}'), sepet: JSON.parse(r.sepet || '[]'), odeme: r.odeme ? JSON.parse(r.odeme) : null })), durumlar: DURUMLAR }
}
async function siparisGuncelle(req, env, no) {
  const g = await req.json().catch(() => ({}))
  const s = await siparisBul(env, no)
  if (!s) throw new Hata('Sipariş bulunamadı', 404)
  const durum = g.durum && DURUMLAR.includes(g.durum) ? g.durum : s.durum
  const kargo = g.kargo !== undefined ? metin(g.kargo, 120) : s.kargo
  const notlar = g.notlar !== undefined ? metin(g.notlar, 1000) : s.notlar
  await env.DB.prepare('UPDATE siparisler SET durum = ?, kargo = ?, notlar = ?, guncelleme = ? WHERE no = ?').bind(durum, kargo, notlar, new Date().toISOString(), no).run()
  return { tamam: true }
}

// ---------------- Telegram ----------------
// sohbet numarası: TELEGRAM_CHAT gizli değeri ya da panelden "Telegram'ı bağla" ile kaydedilen değer
async function telegramSohbet(env) {
  if (env.TELEGRAM_CHAT) return env.TELEGRAM_CHAT
  const r = await env.DB.prepare("SELECT deger FROM ayarlar WHERE anahtar = 'telegram_sohbet'").first().catch(() => null)
  return r?.deger || null
}
async function telegramGonder(env, sohbet, text) {
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: sohbet, text }) })
  return r.json().catch(() => ({ ok: false }))
}
// bota en son mesaj atan kişinin sohbetini bağlar (bota "merhaba" yazdıktan sonra panelden çağrılır)
async function telegramBagla(env) {
  if (!env.TELEGRAM_TOKEN) throw new Hata('Önce TELEGRAM_TOKEN girilmeli')
  const r = await (await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/getUpdates`)).json().catch(() => ({ ok: false }))
  if (!r.ok) throw new Hata('Telegram botuna ulaşılamadı: anahtarı kontrol et', 502)
  const son = [...(r.result || [])].reverse().find((u) => u.message?.chat?.type === 'private')
  if (!son) throw new Hata('Önce Telegram\'da botuna bir mesaj yaz (örneğin "merhaba"), sonra tekrar dene')
  const chat = son.message.chat
  await env.DB.prepare("INSERT INTO ayarlar (anahtar, deger) VALUES ('telegram_sohbet', ?) ON CONFLICT(anahtar) DO UPDATE SET deger = excluded.deger").bind(String(chat.id)).run()
  const g = await telegramGonder(env, chat.id, '🕯 MISK sipariş bildirimleri bağlandı. Her ödenen sipariş buraya gelecek.')
  if (!g.ok) throw new Hata('Mesaj gönderilemedi', 502)
  return { tamam: true, ad: [chat.first_name, chat.last_name].filter(Boolean).join(' ') }
}
async function telegramBildir(env, s) {
  const sohbet = env.TELEGRAM_TOKEN && (await telegramSohbet(env))
  if (!sohbet) return
  const m = s.musteri
  const satirlar = [
    `🕯 Yeni sipariş · ${s.no}`,
    `${tl(s.tutar)} TL · ${s.sepet.reduce((a, x) => a + x.miktar, 0)} kase${s.mod !== 'iyzico' ? ` · ${s.mod.toUpperCase()}` : ''}`,
    `${m.ad} ${m.soyad} · ${m.tel}`,
    `${m.ilce} / ${m.il}`,
    ...s.sepet.map((x) => `• ${x.miktar}× ${x.konseptAd || x.konsept} · Story N° ${String(x.storyNo).padStart(6, '0')} · ${x.figurler.map((f) => f.id).join(', ')} · koku: ${x.koku || '-'} · kart: ${x.kart || '-'}`),
    m.video ? '🎬 Hazırlanış videosu istiyor' : '',
  ].filter(Boolean)
  try { await telegramGonder(env, sohbet, satirlar.join('\n')) } catch (e) { console.error('telegram', e) }
}
