// Figür boyama: seçilen mum rengini figürün kendi ışık-gölgesini koruyarak uygular.
// Üstten tahta, 3D kase ve paylaşım görseli aynı işlevi kullanır; böylece renk her adımda birebir aynı görünür.
import { yol } from './yol'

export const DOGAL = '#efe6d6' // "Doğal": figürün kendi rengi (boyanmaz)
const onbellek = new Map()

const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
const resim = (src) => new Promise((ok, hata) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = hata; i.src = src })

export const dogalMi = (renk) => !renk || renk.toLowerCase() === DOGAL

// src: kök yollu figür görseli ('/figurler/kalp.png'); dönen: boyanmış tuval (önbellekli)
export function boyaliKanvas(src, renk) {
  const anahtar = `${src}|${renk}`
  if (onbellek.has(anahtar)) return onbellek.get(anahtar)
  const is = resim(yol(src)).then((img) => {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
    const g = c.getContext('2d'); g.drawImage(img, 0, 0)
    if (dogalMi(renk)) return c
    const v = g.getImageData(0, 0, c.width, c.height), d = v.data
    // figürün ortalama parlaklığı: seçilen renk bu parlaklığa oturur, gölge ve parlamalar korunur
    let top = 0, say = 0
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { top += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; say++ }
    const ort = Math.max(say ? top / say : 128, 1)
    const [r, gr, b] = hex(renk)
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue
      const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / ort
      // koyu taraf: rengi gölgelendir; açık taraf: hafif parlama (beyaza doğru)
      const k = Math.min(l, 1), p = Math.max(0, Math.min((l - 1) * 0.7, 0.55))
      d[i] = r * k + (255 - r * k) * p
      d[i + 1] = gr * k + (255 - gr * k) * p
      d[i + 2] = b * k + (255 - b * k) * p
    }
    g.putImageData(v, 0, 0)
    return c
  })
  onbellek.set(anahtar, is)
  return is
}

// <img> için veri adresi
const urlOnbellek = new Map()
export function boyaliAdres(src, renk) {
  const anahtar = `${src}|${renk}`
  if (!urlOnbellek.has(anahtar)) urlOnbellek.set(anahtar, boyaliKanvas(src, renk).then((c) => (dogalMi(renk) ? yol(src) : c.toDataURL('image/png'))))
  return urlOnbellek.get(anahtar)
}
