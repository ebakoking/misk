import { useEffect } from 'react'
import { useStudio } from '../store'
import { KONSEPTLER } from '../data'

// Seçili koleksiyonun paleti sitenin yazı ve düğme renklerine akar.
// Premium kalsın diye vurgu rengi her zaman sıcak altınla harmanlanır; çok açık/soluk tonlar dengelenir.
const ALTIN = [217, 191, 140]
const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
const karis = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const css = (c) => `rgb(${c.join(' ')})`
const parlaklik = (c) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255

export function temaRenkleri(tema) {
  const vurgu = hex(tema.c)
  // soluk vurgular (kar beyazı, açık turkuaz) altına daha çok yaslanır
  let altin = karis(vurgu, ALTIN, parlaklik(vurgu) > 0.82 ? 0.62 : 0.42)
  if (parlaklik(altin) < 0.55) altin = karis(altin, [255, 240, 215], 0.3)
  const acik = karis(altin, [255, 246, 230], 0.5)
  const koyu = karis(altin, [40, 22, 14], 0.35)
  const zemin = hex(tema.a)
  const orta = hex(tema.b)
  const krem = karis([244, 236, 223], hex(tema.isik), 0.18)
  return {
    '--altin': css(altin),
    '--altin2': css(koyu),
    '--altin-acik': css(acik),
    '--krem': css(krem),
    '--tema-zemin': css(zemin),
    '--tema-orta': css(orta),
    '--cizgi': `rgb(${altin.join(' ')} / 0.22)`,
    '--dugme-yazi': css(karis(zemin, [20, 10, 6], 0.4)),
  }
}

export function useTemaRenk() {
  const konsept = useStudio((s) => s.konsept)
  useEffect(() => {
    const k = KONSEPTLER[konsept]
    if (!k) return
    const kok = document.documentElement.style
    Object.entries(temaRenkleri(k.tema)).forEach(([ad, deger]) => kok.setProperty(ad, deger))
  }, [konsept])
}
