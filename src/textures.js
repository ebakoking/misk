import * as THREE from 'three'

// 3D baskı katman çizgileri: kasenin UV'sinde v = yükseklik (0..1). 0,2 mm katman → 5 cm'de 250 katman.
export function katmanNormalHaritasi() {
  const w = 4, h = 32
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    const t = y / h
    // katman profili: yuvarlak sırt; türevi normalin dikey bileşeni
    const egim = Math.cos(t * Math.PI * 2) * 0.55
    const ny = egim
    const nz = Math.sqrt(1 - ny * ny)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      img.data[i] = 128
      img.data[i + 1] = Math.round(128 + 127 * ny)
      img.data[i + 2] = Math.round(255 * nz)
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(1, 250)
  tex.colorSpace = THREE.NoColorSpace
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.anisotropy = 8
  return tex
}

function gurultuKanvasi(boyut, olcekler, tohum = 1) {
  const c = document.createElement('canvas')
  c.width = c.height = boyut
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(boyut, boyut)
  let s = tohum
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  // katmanlı değer gürültüsü (döşenebilir)
  const katmanlar = olcekler.map((n) => {
    const g = Array.from({ length: n * n }, rnd)
    return { n, g }
  })
  const ornek = ({ n, g }, x, y) => {
    const fx = (x / boyut) * n, fy = (y / boyut) * n
    const x0 = Math.floor(fx), y0 = Math.floor(fy)
    const tx = fx - x0, ty = fy - y0
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty)
    const v = (xx, yy) => g[((yy % n) * n + (xx % n))]
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sx
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sx
    return a + (b - a) * sy
  }
  for (let y = 0; y < boyut; y++) {
    for (let x = 0; x < boyut; x++) {
      let v = 0, toplam = 0
      katmanlar.forEach((k, i) => {
        const a = 1 / (i + 1)
        v += ornek(k, x, y) * a
        toplam += a
      })
      v = Math.round((v / toplam) * 255)
      const i = (y * boyut + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

// balmumu yüzeyi: dökümden kalan hafif dalga ve gözenek
export function balmumuPuruzu() {
  const tex = new THREE.CanvasTexture(gurultuKanvasi(256, [8, 32, 128], 7))
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 3)
  tex.colorSpace = THREE.NoColorSpace
  return tex
}

// masa: koyu, mat sıva/taş
export function masaDokusu() {
  const tex = new THREE.CanvasTexture(gurultuKanvasi(512, [6, 24, 96, 256], 3))
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  tex.colorSpace = THREE.NoColorSpace
  return tex
}
