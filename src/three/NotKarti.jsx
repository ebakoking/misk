import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStudio } from '../store'
import { KARTLAR } from '../data'

export const W = 600, H = 840

// sıcak altın varak: çok duraklı metalik gradyan
function varak(g, x0, y0, x1, y1) {
  const v = g.createLinearGradient(x0, y0, x1, y1)
  ;[['#8a6a2f', 0], ['#e9d08f', 0.18], ['#b8913f', 0.36], ['#fff1c4', 0.5], ['#b08838', 0.66], ['#e6c77d', 0.82], ['#7c5d27', 1]]
    .forEach(([c, t]) => v.addColorStop(t, c))
  return v
}

function lif(g, sayi, a) {
  for (let i = 0; i < sayi; i++) {
    g.fillStyle = `rgba(${Math.random() > 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`
    g.fillRect(Math.random() * W, Math.random() * H, Math.random() * 3 + 0.4, Math.random() * 1.2 + 0.3)
  }
}

// el yapımı kâğıdın yırtık (deckle) kenarı: kenarı düzensiz kırpar
function deckle(g, pay = 10) {
  g.globalCompositeOperation = 'destination-in'
  g.beginPath()
  const adim = 6
  const kenar = (t) => pay * (0.35 + 0.65 * Math.random())
  g.moveTo(kenar(), kenar())
  for (let x = 0; x <= W; x += adim) g.lineTo(x, kenar())
  for (let y = 0; y <= H; y += adim) g.lineTo(W - kenar(), y)
  for (let x = W; x >= 0; x -= adim) g.lineTo(x, H - kenar())
  for (let y = H; y >= 0; y -= adim) g.lineTo(kenar(), y)
  g.closePath()
  g.fillStyle = '#000'
  g.fill()
  g.globalCompositeOperation = 'source-over'
}

function muhur(g, x, y, r) {
  // kırmızı mum mühür: düzensiz kenar, kabarık ışık, ortada M
  g.save()
  g.beginPath()
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2
    const rr = r * (1 + (Math.random() - 0.5) * 0.12)
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  const m = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r)
  m.addColorStop(0, '#c2343c'); m.addColorStop(0.6, '#8a141e'); m.addColorStop(1, '#4e0810')
  g.fillStyle = m
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12; g.shadowOffsetY = 4
  g.fill()
  g.shadowColor = 'transparent'
  g.strokeStyle = 'rgba(255,190,170,.25)'; g.lineWidth = 2
  g.beginPath(); g.arc(x, y, r * 0.68, 0, Math.PI * 2); g.stroke()
  g.fillStyle = 'rgba(40,0,6,.55)'
  g.font = `italic 500 ${r * 0.9}px "Cormorant Garamond", Georgia, serif`
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText('M', x, y + 2)
  g.fillStyle = 'rgba(255,200,190,.35)'
  g.fillText('M', x - 1.5, y)
  g.restore()
}

function presCicek(g, x, y, s) {
  // preslenmiş kurutulmuş çiçek: ince sap, yapraklar, uçuk taç yaprakları
  g.save(); g.translate(x, y); g.scale(s, s)
  g.strokeStyle = 'rgba(96,110,70,.8)'; g.lineWidth = 2
  g.beginPath(); g.moveTo(0, 120); g.bezierCurveTo(8, 70, -6, 40, 4, 0); g.stroke()
  ;[[-1, 70], [1, 50], [-1, 30]].forEach(([s2, yy]) => {
    g.fillStyle = 'rgba(110,124,80,.7)'
    g.beginPath(); g.ellipse(s2 * 12, yy, 14, 5, s2 * -0.6, 0, Math.PI * 2); g.fill()
  })
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    g.fillStyle = `rgba(${200 + Math.random() * 30},${130 + Math.random() * 30},${150 + Math.random() * 20},.75)`
    g.beginPath(); g.ellipse(4 + Math.cos(a) * 11, Math.sin(a) * 11, 11, 7, a, 0, Math.PI * 2); g.fill()
  }
  g.fillStyle = 'rgba(214,170,80,.9)'; g.beginPath(); g.arc(4, 0, 5, 0, Math.PI * 2); g.fill()
  g.restore()
}

function yaziSatirlari(g, metin, genislik) {
  const satirlar = []
  metin.split('\n').forEach((par) => {
    let s = ''
    par.split(' ').forEach((w) => {
      if (g.measureText(s + w).width > genislik) { satirlar.push(s.trim()); s = '' }
      s += w + ' '
    })
    satirlar.push(s.trim())
  })
  return satirlar
}

export function kartCiz(c, kart, { kime = '', metin = '', kimden = '', storyNo = 0, hediye = true } = {}) {
  const g = c.getContext('2d')
  g.clearRect(0, 0, W, H)
  const koyu = kart.koyu
  g.fillStyle = kart.zemin
  g.fillRect(0, 0, W, H)
  // kâğıt dokusu ve hafif ışık
  lif(g, 7000, koyu ? 0.05 : 0.04)
  const isik = g.createRadialGradient(W * 0.3, H * 0.2, 50, W * 0.5, H * 0.5, H * 0.8)
  isik.addColorStop(0, koyu ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.25)'); isik.addColorStop(1, 'rgba(0,0,0,.12)')
  g.fillStyle = isik; g.fillRect(0, 0, W, H)

  const yaldiz = varak(g, 0, 0, W, H)
  // çift çerçeve (varak) ya da kabartma
  if (kart.cerceve === 'varak') {
    g.strokeStyle = yaldiz; g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68)
    g.lineWidth = 1; g.strokeRect(44, 44, W - 88, H - 88)
  } else if (kart.cerceve === 'kabartma') {
    g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 2; g.strokeRect(41, 41, W - 82, H - 82)
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.strokeRect(39, 39, W - 82, H - 82)
  }
  if (kart.id === 'gece') {
    // varak takımyıldız
    g.fillStyle = yaldiz
    const yildizlar = [[120, 600], [170, 640], [240, 610], [300, 660], [360, 630], [430, 680], [480, 650]]
    g.strokeStyle = 'rgba(214,180,110,.45)'; g.lineWidth = 1
    g.beginPath(); yildizlar.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke()
    yildizlar.forEach(([x, y], i) => { g.beginPath(); g.arc(x, y, i % 3 ? 3 : 5, 0, Math.PI * 2); g.fill() })
    for (let i = 0; i < 40; i++) { g.globalAlpha = Math.random() * 0.6; g.fillRect(60 + Math.random() * 480, 520 + Math.random() * 200, 1.5, 1.5) }
    g.globalAlpha = 1
  }
  if (kart.id === 'cicek') presCicek(g, 80, H - 230, 1.1)
  if (kart.id === 'siyah') {
    // yaldızlı kenar (gilded edge)
    g.strokeStyle = yaldiz; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10)
  }

  // monogram
  g.textAlign = 'center'
  g.fillStyle = kart.varakYazi ? yaldiz : kart.vurgu
  g.font = '400 40px "Cormorant Garamond", Georgia, serif'
  g.fillText('M I S K', W / 2, 110)
  g.font = '500 13px Inter, Arial, sans-serif'
  g.fillText('C A N D L E   A T E L I E R', W / 2, 134)

  // yazı: hitap el yazısı (kaligrafi), metin ortalı ve kartı dolduracak boyutta
  const vurguRenk = kart.varakYazi ? yaldiz : kart.vurgu
  g.fillStyle = kart.yazi
  g.textAlign = 'center'
  const hitap = hediye ? (kime ? `Sevgili ${kime},` : 'Sevgili …,') : 'Sevgili kendim,'
  let hb = 64
  g.font = `400 ${hb}px "Pinyon Script", "Cormorant Garamond", serif`
  while (g.measureText(hitap).width > W - 150 && hb > 38) { hb -= 2; g.font = `400 ${hb}px "Pinyon Script", "Cormorant Garamond", serif` }
  g.fillText(hitap, W / 2, 222)
  // ince süs çizgisi: iki yanda incelen varak ve ortada küçük bir elmas
  g.strokeStyle = vurguRenk; g.fillStyle = vurguRenk; g.lineWidth = 1
  for (const yon of [-1, 1]) {
    const cz = g.createLinearGradient(W / 2, 0, W / 2 + yon * 110, 0)
    cz.addColorStop(0, kart.koyu ? 'rgba(214,180,110,.9)' : 'rgba(150,110,60,.8)'); cz.addColorStop(1, 'rgba(0,0,0,0)')
    g.strokeStyle = cz; g.beginPath(); g.moveTo(W / 2 + yon * 10, 252); g.lineTo(W / 2 + yon * 110, 252); g.stroke()
  }
  g.beginPath(); g.moveTo(W / 2, 247); g.lineTo(W / 2 + 4.5, 252); g.lineTo(W / 2, 257); g.lineTo(W / 2 - 4.5, 252); g.closePath(); g.fill()

  g.fillStyle = kart.yazi
  const ornek = hediye ? 'Notunu buraya yazacağız: kendi cümlelerinle, en fazla 180 karakter.' : 'Kendine söylemek istediğin o cümleyi buraya yaz; her yandığında sana hatırlatsın.'
  const govde = metin?.trim() || ornek
  const ust = 284, alt = H - 205, genis = W - 150
  let boyut = 40, satirlar = []
  for (; boyut >= 17; boyut -= 1) {
    g.font = `italic 400 ${boyut}px "Cormorant Garamond", Georgia, serif`
    satirlar = yaziSatirlari(g, govde, genis)
    if (satirlar.length * boyut * 1.38 <= alt - ust) break
  }
  const blok = satirlar.length * boyut * 1.38
  let y = ust + Math.max(0, (alt - ust - blok) / 2) + boyut
  g.globalAlpha = metin?.trim() ? 1 : 0.55
  satirlar.forEach((sa) => { g.fillText(sa, W / 2, y); y += boyut * 1.38 })
  g.globalAlpha = 1

  // imza: el yazısı
  const imza = hediye ? (kimden ? kimden : '…') : (kimden ? kimden : 'kendime, sevgiyle')
  g.textAlign = 'right'
  g.font = '400 46px "Pinyon Script", "Cormorant Garamond", serif'
  g.fillText(imza, W - 82, H - 128)
  g.font = '500 15px Inter, Arial, sans-serif'
  g.fillStyle = kart.varakYazi ? yaldiz : kart.vurgu
  g.fillText(`STORY N° ${String(storyNo).padStart(6, '0')}`, W - 76, H - 80)

  if (kart.muhur) muhur(g, 104, H - 104, 46)
  if (kart.deckle) deckle(g)
}

export default function NotKarti({ gorunur, buyuk = false, olcek = 1.12, ...props }) {
  const { kart, notMetni, kime, kimden, storyNo, hediye } = useStudio()
  const [yaziHazir, setYaziHazir] = useState(0)
  useEffect(() => { document.fonts?.load('48px "Pinyon Script"').then(() => setYaziHazir((x) => x + 1)).catch(() => {}) }, [])
  const k = KARTLAR.find((x) => x.id === kart) ?? KARTLAR[0]
  // iki kat çözünürlük: yazılar ve varak keskin
  const kanvas = useMemo(() => { const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; c.getContext('2d').setTransform(2, 0, 0, 2, 0, 0); return c }, [])
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(kanvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }, [kanvas])
  useEffect(() => {
    const id = setTimeout(() => { kartCiz(kanvas, k, { kime, metin: notMetni, kimden, storyNo, hediye }); tex.needsUpdate = true }, 60)
    return () => clearTimeout(id)
  }, [k, kime, notMetni, kimden, storyNo, hediye, yaziHazir])

  const ref = useRef()
  const kartRef = useRef()
  useFrame(({ clock }, dt) => {
    if (!ref.current) return
    // not adımında kart sahnenin yıldızı: büyük, öne yakın, neredeyse düz; havada hafifçe süzülür
    const s = THREE.MathUtils.damp(ref.current.scale.x, gorunur ? (buyuk ? olcek : 1) : 0, 4, dt)
    ref.current.scale.setScalar(Math.max(s, 0.0001))
    ref.current.visible = s > 0.01
    const t = clock.elapsedTime
    ref.current.rotation.y = Math.sin(t * 0.4) * (buyuk ? 0.035 : 0.06)
    ref.current.rotation.z = Math.sin(t * 0.31) * (buyuk ? 0.012 : 0)
    if (kartRef.current) {
      kartRef.current.rotation.x = THREE.MathUtils.damp(kartRef.current.rotation.x, buyuk ? -0.04 : -0.2, 4, dt)
      kartRef.current.rotation.y = THREE.MathUtils.damp(kartRef.current.rotation.y, buyuk ? -0.1 : -0.38, 4, dt)
    }
  })
  return (
    <group ref={ref} {...props}>
      <mesh ref={kartRef} name="notKarti" castShadow rotation={[-0.2, -0.38, 0]} position={[0, 0.064, 0]}>
        <planeGeometry args={[0.09, 0.126]} />
        {/* ışıktan bağımsız: kart seçim listesindeki önizlemeyle birebir aynı renk ve netlik */}
        <meshBasicMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  )
}
