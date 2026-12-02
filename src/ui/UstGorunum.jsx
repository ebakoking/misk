import { useRef, useState, useEffect } from 'react'
import { useStudio } from '../store'
import { FIGUR_ADLARI } from '../data'
import { URUN, yerGecerli, figurGorseli } from '../three/UrunVideo'
import { yol } from '../yol'
import { boyaliAdres } from '../figurBoya'

// Figür yerleştirme: kaseye tam üstten bakış (gerçek fotoğraf). Konumlar 3D görünümdekiyle aynı koordinatta tutulur.
// Eşleme iki fitilin oluşturduğu orta çizgiye dayanır: fitiller üstten bakışta tam orta eksende ve simetriktir.
const EN = 16 / 9
const [W1, W2] = URUN.fitiller
const m = (p) => [p[0] * EN, p[1]]
const C = [(m(W1)[0] + m(W2)[0]) / 2, (m(W1)[1] + m(W2)[1]) / 2]
const dx = m(W2)[0] - m(W1)[0], dy = m(W2)[1] - m(W1)[1], dl = Math.hypot(dx, dy)
const D = [dx / dl, dy / dl], N = [-dy / dl, dx / dl]
const YARI_U = URUN.mum.a * EN // mum yüzeyinin yarı boyu (orta eksen boyunca)
const YARI_K = URUN.mum.b // yarı eni
const FITIL_S = dl / 2 / YARI_U // fitillerin eksendeki yeri (birim)

// Üstten fotoğrafta mum yüzeyi ve fitillerin yeri (yüzde); görsel değişirse yalnız burası güncellenir
export const TAHTA = { gorsel: '/ust/kase_ust.png', kenar: '/ust/kase_ust_kenar.png', oran: 1400 / 716, mx: 49.7, my: 48.2, rx: 44.8, ry: 41.8, fitil: 0.435 }
const OLCEK = TAHTA.fitil / FITIL_S // fitiller fotoğraftaki fitillerin tam üstüne gelsin

// fotoğraf (3D) koordinatı → birim tahta (s: uzun eksen, t: kısa eksen)
function tahtaya(px, py) {
  const q = [px * EN - C[0], py - C[1]]
  return [(q[0] * D[0] + q[1] * D[1]) / YARI_U * OLCEK, (q[0] * N[0] + q[1] * N[1]) / YARI_K]
}
// birim tahta → fotoğraf (3D) koordinatı
function fotoya(s, t) {
  const a = s / OLCEK * YARI_U, b = t * YARI_K
  return [(C[0] + a * D[0] + b * N[0]) / EN, C[1] + a * D[1] + b * N[1]]
}
const yuzde = (s, t) => ({ left: `${TAHTA.mx + s * TAHTA.rx}%`, top: `${TAHTA.my + t * TAHTA.ry}%` })

// dokunulan yere en yakın uygun nokta: mumun içinde, fitillerden ve diğer figürlerden uzak
// tahtada görünen ölçüyle (genişliğin yüzdesi) uzaklık: fitil ve figürler birbirine görsel olarak da değmesin
const ORAN_HW = 716 / 1400
// figür boyu tahta genişliğinin yüzdesi: telefonda daha büyük (parmakla rahat tutulsun, net görünsün)
const figurBoyu = () => (typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches ? 14 : 13)
const yuzdeUzaklik = (a1, b1, a2, b2) => Math.hypot((a1 - a2) * TAHTA.rx, (b1 - b2) * TAHTA.ry * ORAN_HW)
function tahtadaUygun(liste, a, b, haric) {
  const boy = figurBoyu()
  // figürün kenarı mumun kenarını aşmasın
  const payU = (boy / 2) / TAHTA.rx, payK = (boy / 2) / (TAHTA.ry * ORAN_HW)
  if (Math.hypot(a / (1 - payU * 0.75), b / (1 - payK * 0.75)) > 1) return false
  if (yuzdeUzaklik(a, b, -TAHTA.fitil, 0) < boy * 0.62 || yuzdeUzaklik(a, b, TAHTA.fitil, 0) < boy * 0.62) return false
  for (const f of liste) {
    if (f.uid === haric) continue
    const [fa, fb] = tahtaya(f.x, f.z)
    if (yuzdeUzaklik(a, b, fa, fb) < boy * 0.8) return false
  }
  return true
}
function uygunMu(liste, a, b, haric) { const [px, py] = fotoya(a, b); return tahtadaUygun(liste, a, b, haric) && yerGecerli(liste, px, py, haric) ? [px, py] : null }
function enYakinUygun(liste, s, t, haric) {
  const dene = (a, b) => uygunMu(liste, a, b, haric)
  // önce mumun içine çek
  const r = Math.hypot(s, t / 1)
  if (r > 0.9) { s *= 0.9 / r; t *= 0.9 / r }
  const ilk = dene(s, t)
  if (ilk) return ilk
  for (let yar = 0.04; yar <= 1.2; yar += 0.04) {
    let en = null, enD = Infinity
    for (let k = 0; k < 24; k++) {
      const aci = (k / 24) * Math.PI * 2
      const a = s + Math.cos(aci) * yar, b = t + Math.sin(aci) * yar
      const p = dene(a, b)
      if (p) { const d = Math.hypot(a - s, b - t); if (d < enD) { enD = d; en = p } }
    }
    if (en) return en
  }
  return null
}

// seçilen renkte figür görseli (3D kasede ve paylaşım görselinde de aynı boyama kullanılır)
function BoyaliFigur({ id, renk }) {
  const kaynak = figurGorseli(id)
  const [url, setUrl] = useState(yol(kaynak))
  useEffect(() => { let iptal = false; boyaliAdres(kaynak, renk).then((u) => !iptal && setUrl(u)).catch(() => {}); return () => { iptal = true } }, [kaynak, renk])
  return <img src={url} alt="" draggable={false} />
}

// Atölyenin belirlediği 5 yuva: fotoğraftaki mum elipsinin içinde (u uzun eksen, v kısa eksen + öne; ±1 = mumun kenarı).
// Koleksiyon fotoğraflarındaki diziliş: figürler kenara yakın bir halkada, arkada üç, önde iki köşede.
// Her yuva fitillerden en az ~3 cm uzakta: alevler her açıdan açık görünür.
const YUVALAR_ELIPS = [[-0.74, -0.3], [-0.02, -0.55], [0.7, -0.12], [-0.6, 0.5], [0.6, 0.6]]
const YUVA_FOTO = YUVALAR_ELIPS.map(([u, v]) => {
  const m = URUN.mum, r = (m.aci * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r)
  const lu = u * m.a * EN, lv = v * m.b
  return [m.cx + (lu * c - lv * sn) / EN, m.cy + lu * sn + lv * c]
})
// üstten görünümde yuvanın yeri (o fotoğrafın kendi oranına göre; fitil çizgisi ortada)
export const YUVALAR = YUVALAR_ELIPS.map(([u, v]) => [u * 0.95, (v - 0.18) * 0.95])
const yuvaKonumu = (i) => YUVA_FOTO[i]
// her figürün oturduğu yuva: yerleşirken saklanır; eski kayıtlarda fotoğraftaki en yakın yuva
export function yuvaBul(f) {
  if (f.yuva != null) return f.yuva
  let en = -1, d = Infinity
  YUVA_FOTO.forEach(([px, py], i) => { const dd = Math.hypot((f.x - px) * 16 / 9, f.z - py); if (dd < d) { d = dd; en = i } })
  return d < 0.08 ? en : -1
}
const doluYuvalar = (liste, haric) => new Set(liste.filter((f) => f.uid !== haric).map(yuvaBul).filter((i) => i >= 0))
// sıradaki boş yuva (kart dokunuşunda uçuş animasyonunun hedefi)
export function siradakiYuva(haric = new Set()) {
  const st = useStudio.getState()
  if (st.figurler.length + haric.size >= st.kaseAdet) return -1
  const dolu = doluYuvalar(st.figurler)
  return YUVALAR.findIndex((_, k) => !dolu.has(k) && !haric.has(k))
}

// figür kartına basınca ilk boş yuvaya, sürükleyip bırakınca bırakılan yuvaya oturur (seçilen renkte).
// Dolu bir yuvaya bırakılırsa o yuvadaki figür yenisiyle değişir.
export function yuvayaYerlestir(id, hedef = null) {
  const st = useStudio.getState()
  if (hedef != null) {
    const eski = st.figurler.find((f) => yuvaBul(f) === hedef)
    if (eski) { useStudio.setState((x) => ({ figurler: x.figurler.map((f) => (f.uid === eski.uid ? { ...f, id, renk: x.eldeRenk } : f)), secili: null })); return }
  }
  if (st.figurler.length >= st.kaseAdet) return
  const dolu = doluYuvalar(st.figurler)
  const i = hedef != null && !dolu.has(hedef) ? hedef : YUVALAR.findIndex((_, k) => !dolu.has(k))
  if (i < 0) return
  const [px, py] = yuvaKonumu(i)
  useStudio.setState({ elde: id })
  useStudio.getState().figurKoy(px, py)
  useStudio.setState((x) => ({ elde: null, figurler: x.figurler.map((f, k) => (k === x.figurler.length - 1 ? { ...f, yuva: i } : f)) }))
  useStudio.getState().figurSec(null) // yeni oturan figür seçili kalmasın: sıradaki kart yine boş yuvaya gider
}

export default function UstGorunum() {
  const s = useStudio()
  const [boy, setBoy] = useState(figurBoyu)
  useEffect(() => { const m = window.matchMedia('(max-width: 760px)'); const d = () => setBoy(figurBoyu()); m.addEventListener('change', d); return () => m.removeEventListener('change', d) }, [])
  const alan = useRef(null)

  const yuvaya = (i) => {
    const st = useStudio.getState()
    const dolu = st.figurler.find((f) => yuvaBul(f) === i)
    if (dolu) { st.figurSec(dolu.uid); return }
    if (st.secili) { const [px, py] = yuvaKonumu(i); st.figurTasi(st.secili, px, py); useStudio.setState((x) => ({ figurler: x.figurler.map((f) => (f.uid === st.secili ? { ...f, yuva: i } : f)) })) }
  }
  const bosaBas = () => useStudio.getState().figurSec(null)

  return (
    <div className="ust-gorunum" aria-label="Kaseye üstten bakış: figürleri yerleştir">
      <div className="ust-kase" ref={alan} style={{ '--kase': s.kaseRengi, '--kenar-maske': `url(${yol(TAHTA.kenar)})`, '--ust-oran': TAHTA.oran }}
        onPointerDown={bosaBas}>
        <img className="ust-foto" src={yol(TAHTA.gorsel)} alt="" draggable={false} />
        <div className="ust-ton" aria-hidden />
        {YUVALAR.map(([ys, yt], i) => {
          const f = s.figurler.find((x) => yuvaBul(x) === i)
          return (
            <div key={i} data-yuva={i} className={`ust-yuva ${f ? 'dolu' : ''} ${f && s.secili === f.uid ? 'secili' : ''}`} style={{ ...yuzde(ys, yt), width: `${boy}%` }}
              onPointerDown={(e) => { e.stopPropagation(); yuvaya(i) }} role="button" tabIndex={0}
              aria-label={f ? `${i + 1}. yuva: ${FIGUR_ADLARI[f.id]}` : `${i + 1}. yuva boş`}>
              {f ? <BoyaliFigur id={f.id} renk={f.renk} /> : <span>{i + 1}</span>}
              {f && s.secili === f.uid && (
                <button className="ust-sil" aria-label="Figürü kaldır" onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); useStudio.getState().figurSil(f.uid) }}>✕</button>
              )}
            </div>
          )
        })}
      </div>
      <p className="ust-ipucu">{s.figurler.length >= s.kaseAdet ? 'Kasen tamam. Bir figüre dokunup rengini değiştirebilir ya da kaldırabilirsin' : s.secili ? 'Başka bir yuvaya dokun: figür oraya geçer' : 'Figür seç: sıradaki yuvaya kendiliğinden oturur'}</p>
    </div>
  )
}
