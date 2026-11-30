import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'

export const KASE_URL = '/models/kaseler.glb'
export const FIGUR_URL = '/models/figurler.glb'
const DRACO = '/draco/'

// figürler kaseye oranla büyütülür (model 2 cm, kasede ~3 cm)
export const FIGUR_OLCEK = 1.5
export const YATAK_Y = 0.040 // kokulu mum yüzeyi (m), Aurelia 02
const EXP = 2.1
// iki ahşap fitil: kasenin uzun ekseninde, merkezden ±
export const fitilKonumlari = (a) => [[-a * 0.27, 0], [a * 0.27, 0]]

// figürün yatak üzerinde kalabileceği alan (süperelips, figür yarıçapı payı ile)
export function icAlan(a, b, pay = 0.0135) {
  return { ea: a - 0.0052 - pay, eb: b - 0.0052 - pay }
}
export function alanaSiniirla(x, z, a, b) {
  const { ea, eb } = icAlan(a, b)
  const s = Math.pow(Math.abs(x) / ea, EXP) + Math.pow(Math.abs(z) / eb, EXP)
  if (s <= 1) return [x, z, true]
  const k = Math.pow(s, -1 / EXP)
  return [x * k, z * k, false]
}

export function useKaseler() {
  return useGLTF(KASE_URL, DRACO)
}

// Higgsfield (görselden 3D) ile üretilmiş gerçekçi figürler: Blender'daki taslağın yerine geçer
export const HF_FIGURLER = { gul: '/models/figur_gul_hf.glb', siyah_gul: '/models/figur_gul_hf.glb' }

export function useFigurGeometrileri() {
  const { nodes } = useGLTF(FIGUR_URL, DRACO)
  const hf = useGLTF(Object.values(HF_FIGURLER).filter((v, i, a) => a.indexOf(v) === i), DRACO)
  return useMemo(() => {
    const out = {}
    Object.values(nodes).forEach((n) => {
      if (n.isMesh) out[n.name] = { geometry: n.geometry }
    })
    const urller = [...new Set(Object.values(HF_FIGURLER))]
    Object.entries(HF_FIGURLER).forEach(([id, url]) => {
      const g = hf[urller.indexOf(url)]
      const m = Object.values(g.nodes).find((n) => n.isMesh)
      if (m) out[id] = { geometry: m.geometry, map: m.material.map ?? null, normalMap: m.material.normalMap ?? null }
    })
    return out
  }, [nodes, hf])
}

useGLTF.preload(KASE_URL, DRACO)
useGLTF.preload(FIGUR_URL, DRACO)
useGLTF.preload('/models/figur_gul_hf.glb', DRACO)
