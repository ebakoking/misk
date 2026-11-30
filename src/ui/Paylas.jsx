import { useEffect, useMemo, useState } from 'react'
import { useStudio } from '../store'
import { KONSEPTLER, KASE_RENKLERI } from '../data'
import { GERCEK } from '../gercek_kareler'
import { figurGorseli } from '../three/UrunVideo'
import { kartCiz, W as KART_W, H as KART_H } from '../three/NotKarti'
import { KARTLAR } from '../data'
import { yol } from '../yol'

// Satın alınan son hâlin paylaşım görseli: beyaz butik fon + kasenin gerçek fotoğrafı (kendi tasarımda figürleriyle)
// + el yazısı notun kartı + turuncu MISK kutusu + Story N°. Instagram biçimleri: hikâye 9:16, gönderi 4:5, kare 1:1.
export const HESAP = '@miskcandle'
const EN = 16 / 9

const resim = (src) => new Promise((ok, hata) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = hata; i.src = yol(src) })

export const BICIMLER = {
  hikaye: { ad: 'Hikâye / Reels', W: 1080, H: 1920 },
  gonderi: { ad: 'Gönderi', W: 1080, H: 1350 },
  kare: { ad: 'Kare', W: 1080, H: 1080 },
}

export async function paylasimGorseli(s, bicim = 'gonderi') {
  const k = KONSEPTLER[s.konsept]
  const special = s.mod === 'special' && GERCEK.includes(k.id)
  const renkId = KASE_RENKLERI.find((r) => r.r === s.kaseRengi)?.id ?? 'krem'
  const kare = special ? `/konsept/${k.id}_g.jpg` : `/kase/${renkId}_g.jpg`
  const [bg, kase, maske] = await Promise.all([
    k.tema.gorsel ? resim(`/arkaplan/${k.tema.gorsel}.jpg`).catch(() => null) : null,
    resim(kare), resim(kare.replace('_g.jpg', '_m.png')),
  ])
  const { W, H } = BICIMLER[bicim] ?? BICIMLER.gonderi
  const kutu = await resim('/paket/kutu.png').catch(() => null)
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')
  // beyaz butik fon: hafif sıcak ışık
  const fon = g.createRadialGradient(W / 2, H * 0.42, 50, W / 2, H * 0.5, Math.max(W, H) * 0.75)
  fon.addColorStop(0, '#ffffff'); fon.addColorStop(1, '#f1ece5')
  g.fillStyle = fon; g.fillRect(0, 0, W, H)
  // kase: fotoğraf + silüet maskesi (+ figürler)
  const kc = document.createElement('canvas'); kc.width = kase.width; kc.height = kase.height
  const kg = kc.getContext('2d')
  kg.drawImage(kase, 0, 0)
  if (!special) {
    for (const f of [...s.figurler].sort((a, b) => a.z - b.z)) {
      const sp = await resim(figurGorseli(f.id)).catch(() => null)
      if (!sp) continue
      // sahnedekiyle aynı: görselin dolu kısmı kırpılır, taban mum yüzeyine oturur, eğim/yatış uygulanır
      const tc = document.createElement('canvas'); tc.width = sp.width; tc.height = sp.height
      const tg = tc.getContext('2d'); tg.drawImage(sp, 0, 0)
      const d = tg.getImageData(0, 0, tc.width, tc.height).data
      let x0 = tc.width, x1 = 0, y0 = tc.height, y1 = 0
      for (let y = 0; y < tc.height; y++) for (let x = 0; x < tc.width; x++) if (d[(y * tc.width + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
      if (x1 <= x0) { x0 = 0; y0 = 0; x1 = tc.width - 1; y1 = tc.height - 1 }
      if ((f.renk ?? '').toLowerCase() !== '#efe6d6') { tg.globalCompositeOperation = 'multiply'; tg.fillStyle = f.renk; tg.fillRect(0, 0, tc.width, tc.height) }
      tg.globalCompositeOperation = 'destination-in'; tg.drawImage(sp, 0, 0)
      const en = 0.15 * (0.86 + 0.55 * (f.z - 0.3675))
      const w = en * kc.width, h = w * Math.min((y1 - y0 + 1) / (x1 - x0 + 1), 1.5)
      const fx = f.x * kc.width, fy = f.z * kc.height + h * 0.06
      kg.fillStyle = 'rgba(30,18,8,.38)'; kg.beginPath(); kg.ellipse(fx, fy - h * 0.05, w * 0.5, w * 0.14, 0, 0, Math.PI * 2); kg.fill()
      kg.save(); kg.translate(fx, fy); kg.rotate(f.rot ?? 0); kg.scale(1, 1 - 0.42 * (f.yat ?? 0))
      kg.drawImage(tc, x0, y0, x1 - x0 + 1, y1 - y0 + 1, -w / 2, -h, w, h)
      kg.restore()
    }
  }
  kg.globalCompositeOperation = 'destination-in'
  // maske gri tonlu (alfa yok): parlaklığı alfaya çevir
  const mc = document.createElement('canvas'); mc.width = kc.width; mc.height = kc.height
  const mg = mc.getContext('2d'); mg.drawImage(maske, 0, 0, mc.width, mc.height)
  const md = mg.getImageData(0, 0, mc.width, mc.height)
  for (let i = 0; i < md.data.length; i += 4) md.data[i + 3] = md.data[i]
  mg.putImageData(md, 0, 0)
  kg.drawImage(mc, 0, 0)
  // yerleşim (biçime göre)
  const dik = H / W
  const ust = dik > 1.5 ? 230 : dik > 1.1 ? 170 : 130
  const bw = W * (dik > 1.1 ? 0.96 : 0.78), bh = bw / EN
  const ky = ust + (dik > 1.5 ? 40 : 0)
  g.save(); g.shadowColor = 'rgba(40,25,15,.22)'; g.shadowBlur = 50; g.shadowOffsetY = 24
  g.drawImage(kc, (W - bw) / 2, ky, bw, bh); g.restore()
  // not kartı (el yazısı) ve kutu: kasenin altında, karşılıklı
  const kartC = document.createElement('canvas'); kartC.width = KART_W; kartC.height = KART_H
  const kartTip = KARTLAR.find((x) => x.id === s.kart) ?? KARTLAR[0]
  kartCiz(kartC, kartTip, { kime: s.kime, metin: s.notMetni, kimden: s.kimden, storyNo: s.storyNo, hediye: s.hediye })
  const altY = ky + bh * (dik > 1.1 ? 0.92 : 0.86)
  const kh = dik > 1.5 ? 620 : dik > 1.1 ? 440 : 330, kw = kh * KART_W / KART_H
  g.save(); g.translate(W * (dik > 1.1 ? 0.3 : 0.24), altY + kh / 2); g.rotate(-0.06)
  g.shadowColor = 'rgba(40,25,15,.25)'; g.shadowBlur = 30; g.shadowOffsetY = 14
  g.drawImage(kartC, -kw / 2, -kh / 2, kw, kh); g.restore()
  if (kutu) {
    const tw = W * (dik > 1.1 ? 0.5 : 0.42), th = tw * kutu.height / kutu.width
    g.save(); g.shadowColor = 'rgba(40,25,15,.25)'; g.shadowBlur = 40; g.shadowOffsetY = 20
    g.drawImage(kutu, W * (dik > 1.1 ? 0.71 : 0.74) - tw / 2, altY + kh * 0.52 - th / 2, tw, th); g.restore()
  }
  // yazılar
  g.textAlign = 'center'; g.fillStyle = '#141110'
  g.font = `400 ${dik > 1.5 ? 70 : 58}px "Cormorant Garamond", Georgia, serif`
  g.fillText('M I S K', W / 2, ust - (dik > 1.5 ? 110 : 80))
  g.font = '500 18px Inter, Arial, sans-serif'; g.fillStyle = '#9a7440'
  g.fillText('C A N D L E   A T E L I E R', W / 2, ust - (dik > 1.5 ? 72 : 46))
  const yaziY = Math.min(H - 150, altY + kh + (dik > 1.5 ? 110 : 70))
  g.font = `italic 400 ${dik > 1.1 ? 52 : 44}px "Cormorant Garamond", Georgia, serif`; g.fillStyle = '#141110'
  g.fillText(k.en, W / 2, yaziY)
  g.font = '500 22px Inter, Arial, sans-serif'; g.fillStyle = '#E8601C'
  g.fillText(`STORY N° ${String(s.storyNo).padStart(6, '0')}`, W / 2, yaziY + 46)
  g.font = '500 22px Inter, Arial, sans-serif'; g.fillStyle = 'rgba(20,17,16,.6)'
  g.fillText(`${HESAP}  ·  #MiskHikayem`, W / 2, H - 60)
  return c.toDataURL('image/jpeg', 0.92)
}

export default function Paylas({ acik, kapat }) {
  const s = useStudio()
  const [bicim, setBicim] = useState('hikaye')
  const [gorsel, setGorsel] = useState(null)
  useEffect(() => {
    if (!acik) return
    setGorsel(null)
    let iptal = false
    paylasimGorseli(useStudio.getState(), bicim).then((g) => !iptal && setGorsel(g)).catch(() => !iptal && setGorsel('hata'))
    return () => { iptal = true }
  }, [acik, bicim])
  const dosyaAdi = useMemo(() => `misk-story-${String(s.storyNo).padStart(6, '0')}-${bicim}.jpg`, [s.storyNo, bicim])
  const paylas = async () => {
    try {
      const blob = await (await fetch(gorsel)).blob()
      const dosya = new File([blob], dosyaAdi, { type: 'image/jpeg' })
      if (navigator.canShare?.({ files: [dosya] })) await navigator.share({ files: [dosya], text: `Kendi hikâyemi yazdım ✦ ${HESAP} #MiskHikayem` })
    } catch { /* kullanıcı vazgeçti */ }
  }
  if (!acik) return null
  return (
    <div className="paylas-arka" onClick={kapat}>
      <div className="paylas" onClick={(e) => e.stopPropagation()}>
        <button className="kapat" onClick={kapat} aria-label="Kapat">✕</button>
        <p className="ust-yazi">Paylaş & kazan</p>
        <h3>Hikâyeni paylaş, yeni sezonun kasesi senin olsun</h3>
        <div className="bicim-sec" role="tablist">
          {Object.entries(BICIMLER).map(([id, b]) => (
            <button key={id} role="tab" aria-selected={bicim === id} className={bicim === id ? 'secili' : ''} onClick={() => setBicim(id)}>
              {b.ad}<small>{b.W}×{b.H}</small>
            </button>
          ))}
        </div>
        <div className={`paylas-gorsel bicim-${bicim}`}>
          {gorsel && gorsel !== 'hata' ? <img src={gorsel} alt="Paylaşım görselin" /> : <span>{gorsel === 'hata' ? 'Görsel hazırlanamadı.' : 'Görselin hazırlanıyor…'}</span>}
        </div>
        <ol className="kurallar">
          <li>Görseli Instagram'da paylaş, <b>{HESAP}</b> hesabını etiketle ve <b>#MiskHikayem</b> ekle.</li>
          <li>Her ay yeni sezon kasemizden birini, paylaşanlar arasından bir kişiye <b>hediye</b> ediyoruz.</li>
        </ol>
        <details className="cekilis">
          <summary>Çekiliş detayları</summary>
          <ul>
            <li>Katılım: herkese açık hesaptan, ay içinde paylaşılan ve {HESAP} etiketli, #MiskHikayem içeren gönderi veya hikâye.</li>
            <li>Her ayın son günü katılım kapanır; kazanan ayın ilk haftasında {HESAP} hesabından duyurulur ve DM ile bilgilendirilir.</li>
            <li>Ödül: o ayın yeni sezon koleksiyonundan bir MISK kasesi; Türkiye içi kargo bizden. Nakit karşılığı verilmez.</li>
            <li>Kazanan 7 gün içinde dönüş yapmazsa ödül yedek talihliye geçer. Tam katılım koşulları ilan metninde yayımlanır.</li>
          </ul>
        </details>
        <div className="iki-dugme">
          {gorsel && gorsel !== 'hata' && <a className="dugme birincil" href={gorsel} download={dosyaAdi}>Görseli indir</a>}
          {gorsel && gorsel !== 'hata' && typeof navigator !== 'undefined' && navigator.share && <button className="dugme cerceve" onClick={paylas}>Instagram'da paylaş</button>}
        </div>
      </div>
    </div>
  )
}

// özet adımına gelince altın konfeti + kutlama
export function Kutlama({ aktif }) {
  const parcalar = useMemo(() => Array.from({ length: 46 }, (_, i) => ({
    x: Math.random() * 100, g: Math.random() * 0.8, s: 0.6 + Math.random() * 0.9, d: 2.4 + Math.random() * 1.8, r: Math.random() * 360, k: i % 3,
  })), [aktif])
  if (!aktif) return null
  return (
    <div className="konfeti" aria-hidden>
      {parcalar.map((p, i) => (
        <i key={i} className={`k${p.k}`} style={{ left: `${p.x}%`, animationDelay: `${p.g}s`, animationDuration: `${p.d}s`, transform: `scale(${p.s}) rotate(${p.r}deg)` }} />
      ))}
    </div>
  )
}
