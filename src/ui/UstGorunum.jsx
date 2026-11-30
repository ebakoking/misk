import { useRef } from 'react'
import { useStudio } from '../store'
import { FIGUR_ADLARI } from '../data'
import { URUN, yerGecerli, figurGorseli } from '../three/UrunVideo'
import { yol } from '../yol'

// Mobilde figür yerleştirme: kaseye tam üstten bakış. Fotoğraftaki mum elipsi (eğik görünüm) birim diske açılır,
// tahtada gerçek kase oranında (196 × 106) bir ovale çizilir. Figürler aynı koordinatlarda tutulur; 3D görünümle birebir.
const EN = 16 / 9
const M = URUN.mum
const T = (-M.aci * Math.PI) / 180

// fotoğraf koordinatı (sol-üst uv) → birim disk (u, v)
function diske(px, py) {
  const dx = (px - M.cx) * EN, dy = py - M.cy
  const x = dx * Math.cos(T) - dy * Math.sin(T), y = dx * Math.sin(T) + dy * Math.cos(T)
  return [x / (M.a * EN), y / M.b]
}
// birim disk → fotoğraf koordinatı
function fotoya(u, v) {
  const x = u * M.a * EN, y = v * M.b
  const dx = x * Math.cos(T) + y * Math.sin(T), dy = -x * Math.sin(T) + y * Math.cos(T)
  return [M.cx + dx / EN, M.cy + dy]
}
const MUM = 0.84 // mum yüzeyinin kasenin iç ovaline oranı (kenar payı)

export default function UstGorunum() {
  const s = useStudio()
  const alan = useRef(null)
  const surukle = useRef(null)

  const konumdan = (e) => {
    const r = alan.current.getBoundingClientRect()
    const u = ((e.clientX - r.left) / r.width * 2 - 1) / MUM
    const v = ((e.clientY - r.top) / r.height * 2 - 1) / MUM
    return fotoya(u, v)
  }
  const bas = (e) => {
    const st = useStudio.getState()
    const [px, py] = konumdan(e)
    if (st.elde) { if (yerGecerli(st.figurler, px, py)) st.figurKoy(px, py); return }
    st.figurSec(null)
  }
  const tut = (e, f) => {
    e.stopPropagation()
    useStudio.getState().figurSec(f.uid)
    surukle.current = f.uid
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const tasi = (e) => {
    if (!surukle.current) return
    const st = useStudio.getState()
    const [px, py] = konumdan(e)
    if (yerGecerli(st.figurler, px, py, surukle.current)) st.figurTasi(surukle.current, px, py)
  }
  const birak = () => { surukle.current = null }

  const sec = s.figurler.find((f) => f.uid === s.secili)
  const nokta = (px, py) => {
    const [u, v] = diske(px, py)
    return { left: `${50 + u * MUM * 50}%`, top: `${50 + v * MUM * 50}%` }
  }
  return (
    <div className="ust-gorunum" aria-label="Kaseye üstten bakış: figürleri yerleştir">
      <div className="ust-kase" style={{ '--kase': s.kaseRengi }}>
        <div className="ust-mum" ref={alan} onPointerDown={bas} onPointerMove={tasi} onPointerUp={birak} onPointerCancel={birak}>
          {URUN.fitiller.map(([fx, fy], i) => <i key={i} className="ust-fitil" style={nokta(fx, fy)} />)}
          {s.figurler.map((f) => (
            <button key={f.uid} className={`ust-figur ${s.secili === f.uid ? 'secili' : ''} ${f.yat ? 'yatik' : ''}`} style={nokta(f.x, f.z)}
              onPointerDown={(e) => tut(e, f)} onPointerMove={tasi} onPointerUp={birak} aria-label={FIGUR_ADLARI[f.id]}>
              <img src={yol(figurGorseli(f.id))} alt="" draggable={false} />
            </button>
          ))}
          {sec && (
            <button className="ust-sil" style={nokta(sec.x, sec.z)} aria-label="Figürü kaldır"
              onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); useStudio.getState().figurSil(sec.uid) }}>✕</button>
          )}
        </div>
      </div>
      <p className="ust-ipucu">{s.elde ? `${FIGUR_ADLARI[s.elde]}: mumda bir yere dokun` : s.figurler.length ? 'Taşımak için figürü sürükle' : 'Aşağıdan bir figür seç'}</p>
    </div>
  )
}
