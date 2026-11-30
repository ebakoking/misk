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
const figurBoyu = () => (typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches ? 17 : 13)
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

export default function UstGorunum() {
  const s = useStudio()
  const [boy, setBoy] = useState(figurBoyu)
  useEffect(() => { const m = window.matchMedia('(max-width: 760px)'); const d = () => setBoy(figurBoyu()); m.addEventListener('change', d); return () => m.removeEventListener('change', d) }, [])
  const alan = useRef(null)
  const surukle = useRef(null)

  const birimden = (e) => {
    const r = alan.current.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100
    return [(x - TAHTA.mx) / TAHTA.rx, (y - TAHTA.my) / TAHTA.ry]
  }
  const bas = (e) => {
    const st = useStudio.getState()
    if (!st.elde) { st.figurSec(null); return }
    const [a, b] = birimden(e)
    const p = enYakinUygun(st.figurler, a, b)
    if (p) st.figurKoy(p[0], p[1])
  }
  const tut = (e, f) => {
    e.stopPropagation()
    useStudio.getState().figurSec(f.uid)
    surukle.current = f.uid
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const son = useRef(null)
  const tasi = (e) => {
    if (!surukle.current) return
    e.preventDefault()
    const st = useStudio.getState()
    const [a, b] = birimden(e)
    son.current = [a, b]
    const p = uygunMu(st.figurler, a, b, surukle.current)
    if (p) st.figurTasi(surukle.current, p[0], p[1]) // uygun değilse figür son uygun yerinde bekler: zıplamaz, titremez
  }
  const birak = () => {
    const uid = surukle.current
    surukle.current = null
    if (!uid || !son.current) return
    const st = useStudio.getState()
    const [a, b] = son.current
    son.current = null
    if (!uygunMu(st.figurler, a, b, uid)) {
      const p = enYakinUygun(st.figurler, a, b, uid)
      if (p) st.figurTasi(uid, p[0], p[1])
    }
  }

  return (
    <div className="ust-gorunum" aria-label="Kaseye üstten bakış: figürleri yerleştir">
      <div className="ust-kase" ref={alan} style={{ '--kase': s.kaseRengi, '--kenar-maske': `url(${yol(TAHTA.kenar)})`, '--ust-oran': TAHTA.oran }}
        onPointerDown={bas} onPointerMove={tasi} onPointerUp={birak} onPointerCancel={birak}>
        <img className="ust-foto" src={yol(TAHTA.gorsel)} alt="" draggable={false} />
        <div className="ust-ton" aria-hidden />
        {s.figurler.map((f) => {
          const [a, b] = tahtaya(f.x, f.z)
          return (
            <div key={f.uid} role="button" tabIndex={0} aria-label={FIGUR_ADLARI[f.id]}
              className={`ust-figur ${s.secili === f.uid ? 'secili' : ''} ${f.yat ? 'yatik' : ''}`} style={{ ...yuzde(a, b), width: `${boy}%` }}
              onPointerDown={(e) => tut(e, f)} onPointerMove={tasi} onPointerUp={birak}>
              <BoyaliFigur id={f.id} renk={f.renk} />
              {s.secili === f.uid && (
                <button className="ust-sil" aria-label="Figürü kaldır" onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); useStudio.getState().figurSil(f.uid) }}>✕</button>
              )}
            </div>
          )
        })}
      </div>
      <p className="ust-ipucu">{s.elde ? `${FIGUR_ADLARI[s.elde]}: mumda istediğin yere dokun, en uygun yere oturur` : s.figurler.length ? 'Taşımak için figürü sürükle' : 'Bir figür seç'}</p>
    </div>
  )
}
