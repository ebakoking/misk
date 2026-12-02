import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Temaya göre ortam parçacıkları: kar, yıldız, yaprak, kabarcık, ateş böceği, toz, buhar, sim.
// Hareket tamamen vertex shader'da: CPU'da kare başına iş yok.
const TURLER = {
  kar: { hiz: [0.004, -0.028, 0], salinim: 0.012, parilti: 0.1, boyut: 7, opak: 0.85 },
  yildiz: { hiz: [0, 0, 0], salinim: 0.0, parilti: 0.9, boyut: 4.5, opak: 0.95 },
  yaprak: { hiz: [0.012, -0.018, 0], salinim: 0.025, parilti: 0.0, boyut: 11, opak: 0.75 },
  yaprak_pembe: { hiz: [0.01, -0.014, 0], salinim: 0.02, parilti: 0.0, boyut: 9, opak: 0.7 },
  kabarcik: { hiz: [0, 0.022, 0], salinim: 0.006, parilti: 0.2, boyut: 7, opak: 0.55 },
  atesbocegi: { hiz: [0, 0.003, 0], salinim: 0.03, parilti: 1.0, boyut: 6, opak: 1.0 },
  toz: { hiz: [0.002, 0.003, 0], salinim: 0.01, parilti: 0.4, boyut: 4, opak: 0.6 },
  buhar: { hiz: [0, 0.016, 0], salinim: 0.028, parilti: 0.0, boyut: 34, opak: 0.085, solma: 1 },
  sim: { hiz: [0, -0.01, 0], salinim: 0.01, parilti: 1.0, boyut: 5, opak: 0.95 },
}

const vs = /* glsl */ `
uniform float uZaman; uniform vec3 uHiz; uniform float uSalinim; uniform float uBoyut;
uniform vec3 uKutu; uniform vec3 uMerkez; uniform float uParilti; uniform float uOlcek;
attribute float aTohum;
varying float vParlak; varying float vH;
void main() {
  vec3 p = position + uHiz * uZaman * (0.6 + aTohum * 0.8);
  p.x += sin(uZaman * (0.6 + aTohum) + aTohum * 40.0) * uSalinim;
  p.z += cos(uZaman * (0.5 + aTohum) + aTohum * 20.0) * uSalinim * 0.6;
  p = mod(p - uMerkez + uKutu * 0.5, uKutu) + uMerkez - uKutu * 0.5;
  vH = (p.y - uMerkez.y) / uKutu.y + 0.5;
  p.x += sin(vH * 6.0 + uZaman * 0.7 + aTohum * 6.0) * uSalinim * vH; // yükseldikçe kıvrılır
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.55 + 0.45 * sin(uZaman * (1.5 + aTohum * 3.0) + aTohum * 90.0);
  vParlak = mix(1.0, tw, uParilti);
  gl_PointSize = min(uBoyut * (0.6 + aTohum * 0.8) * uOlcek / -mv.z, 18.0 * uOlcek);
}`
const fs = /* glsl */ `
uniform vec3 uRenk; uniform float uOpak; uniform float uSolma;
varying float vParlak; varying float vH;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, 0.0, d);
  a *= a;
  // buhar: dipte doğar, yükseldikçe incelip kaybolur
  a *= mix(1.0, smoothstep(0.0, 0.18, vH) * (1.0 - smoothstep(0.45, 1.0, vH)), uSolma);
  gl_FragColor = vec4(uRenk * (0.8 + vParlak * 0.6), a * uOpak * vParlak);
}`

export default function Parcaciklar({ tur = 'toz', renk = '#ffffff', adet = 320, kutu = [1.4, 0.7, 0.9], merkez = [0, 0.25, -0.15], opaklik = 1 }) {
  const ref = useRef()
  const ayar = TURLER[tur] ?? TURLER.toz
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(adet * 3)
    const t = new Float32Array(adet)
    for (let i = 0; i < adet; i++) {
      p[i * 3] = merkez[0] + (Math.random() - 0.5) * kutu[0]
      p[i * 3 + 1] = merkez[1] + (Math.random() - 0.5) * kutu[1]
      p[i * 3 + 2] = merkez[2] + (Math.random() - 0.5) * kutu[2]
      t[i] = Math.random()
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    g.setAttribute('aTohum', new THREE.BufferAttribute(t, 1))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...merkez), 2)
    return g
  }, [adet, kutu[0], kutu[1], kutu[2], merkez[0], merkez[1], merkez[2]])

  const uniforms = useMemo(() => ({
    uZaman: { value: 0 }, uHiz: { value: new THREE.Vector3() }, uSalinim: { value: 0 }, uBoyut: { value: 5 },
    uKutu: { value: new THREE.Vector3(...kutu) }, uMerkez: { value: new THREE.Vector3(...merkez) },
    uParilti: { value: 0 }, uSolma: { value: 0 }, uRenk: { value: new THREE.Color(renk) }, uOpak: { value: 0 }, uOlcek: { value: 1 },
  }), [])

  useFrame(({ clock, size }, dt) => {
    const u = uniforms
    u.uZaman.value = clock.elapsedTime
    u.uHiz.value.set(...ayar.hiz)
    u.uSalinim.value = ayar.salinim
    u.uBoyut.value = ayar.boyut
    u.uParilti.value = ayar.parilti
    u.uSolma.value = ayar.solma ?? 0
    u.uOlcek.value = size.height / 900
    u.uRenk.value.lerp(new THREE.Color(renk), 1 - Math.exp(-dt * 3))
    u.uOpak.value = THREE.MathUtils.damp(u.uOpak.value, ayar.opak * opaklik, 2.5, dt)
  })

  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <shaderMaterial vertexShader={vs} fragmentShader={fs} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}
