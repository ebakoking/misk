import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import FIGUR_RENKLERI from '../figurRenkleri.json'
import * as THREE from 'three'
import KAYMA from '../fitil_kaymalari'
import { useStudio } from '../store'
import { KONSEPTLER } from '../data'
import { yol } from '../yol'
import { boyaliKanvas, dogalMi } from '../figurBoya'

// Gerçek ürün kasesi (Higgsfield): siyah zeminde Aurelia 02. Bütün adımlarda aynı fotoğraf kalitesi.
// - kare: konseptin ya da seçilen rengin kasesi (public/konsept|kase/<id>_g.jpg, 2560 px) + _m.png silüet maskesi
// - public/video/alev_bolge.mp4: 4K filmden yalnız alevlerin bölgesi (972×806, ileri+geri döngü) → hafif
// - public/ana/sonuk_bolge.jpg: aynı bölgenin alevsiz hâli; alev = film − alevsiz (fotoğrafa ışık olarak eklenir)
// - kendi tasarımda figürler mum yüzeyine (ölçülmüş elips) yerleşir, hafif arkaya yatık, seçilen renkte
// Hareketi kod verir (süzülme, yatma, salınım).
export const URUN = {
  video: '/video/alev_bolge.mp4',
  sonukBolge: '/ana/sonuk_bolge.jpg',
  sonuk: '/ana/sonuk.jpg',
  maske: '/ana/sonuk_m.png',
  oran: 16 / 9,
  mx: 0.4994, my: 0.5014, gen: 0.8535, // kasenin karedeki merkezi ve genişliği
  // alev bölgesi videosunun tam karedeki yeri (uv, sol-alt köken) ve boyu
  bolge: [0.3, 0.4203, 0.3797, 0.5597],
  alevler: [[0.381, 0.24, 0.03, 0.15], [0.589, 0.35, 0.03, 0.15]],
  fitiller: [[0.3785, 0.340], [0.590, 0.446]],
  // mum yüzeyi elipsi (sol-üst köken; merkez, yarı eksenler: genişliğe/yüksekliğe oranla, açı derece)
  mum: { cx: 0.4955, cy: 0.3675, a: 0.358, b: 0.1373, aci: 11.2 },
}
const GENISLIK = 0.21 // kase dünyada ~21 cm

const vs = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const fs = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uVid, uSonukB, uKare, uMaske;
uniform float uYanik, uSaydam, uVidVar, uParlak, uZaman;
uniform vec4 uBolge;            // alev bölgesi: x0, y0, genişlik, yükseklik (uv)
uniform vec4 uA0, uA1;          // alev elipsleri (sol-üst köken)
uniform vec2 uF0, uF1, uK0, uK1; // fitil uçları, bu karedeki kayma
vec2 bolgeUv(vec2 uv){ return (uv - uBolge.xy) / uBolge.zw; }
float icinde(vec2 b){ return step(0., b.x) * step(b.x, 1.) * step(0., b.y) * step(b.y, 1.); }
vec3 vid(vec2 b){ return pow(texture2D(uVid, b).rgb, vec3(2.2)); } // video sRGB çözülmüyor: elle doğrusala
vec3 son(vec2 b){ return texture2D(uSonukB, b).rgb; }
float elips(vec2 p, vec4 a){ vec2 d = (p - a.xy) / a.zw; return smoothstep(1., .5, length(d)); }
void main(){
  vec2 p = vec2(vUv.x, 1. - vUv.y);
  vec3 c = texture2D(uKare, vUv).rgb;
  float y = uYanik * uVidVar;
  vec2 b = bolgeUv(vUv);
  float ic = icinde(b);
  if (y > .001 && ic > .5) {
    // kase fotoğrafı olduğu gibi kalır: hiçbir ek ışık/hâle yok. Yalnız fitil dibindeki mavi alev kökü filmden alınır.
    float w0 = elips(p - uK0, uA0), w1 = elips(p - uK1, uA1);
    vec2 kay = w0 >= w1 ? uK0 : uK1;
    vec3 v = vid(bolgeUv(vUv - vec2(kay.x, -kay.y)));
    float dip = max(elips(p - uK0, vec4(uF0 - vec2(0., .022), .009, .024)), elips(p - uK1, vec4(uF1 - vec2(0., .022), .009, .024)));
    c = mix(c, max(c, v), dip * y);
  }
  float a = texture2D(uMaske, vUv).r;
  gl_FragColor = vec4(c, a * uSaydam);
}`

// yalnız alev (ekleyerek karışır): kase ve figürlerin üstüne çizilir
const fsAlev = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uVid, uSonukB;
uniform float uYanik, uSaydam, uVidVar, uParlak, uZaman;
uniform vec4 uBolge, uA0, uA1;
uniform vec2 uF0, uF1, uK0, uK1;
vec2 bolgeUv(vec2 uv){ return (uv - uBolge.xy) / uBolge.zw; }
float icinde(vec2 b){ return step(0., b.x) * step(b.x, 1.) * step(0., b.y) * step(b.y, 1.); }
vec3 vid(vec2 b){ return pow(texture2D(uVid, b).rgb, vec3(2.2)); }
vec3 son(vec2 b){ return texture2D(uSonukB, b).rgb; }
float elips(vec2 p, vec4 a){ vec2 d = (p - a.xy) / a.zw; return smoothstep(1., .5, length(d)); }
void main(){
  float y = uVidVar * uSaydam;
  if (uYanik * y < .001) discard;
  vec2 p0 = vec2(vUv.x, 1. - vUv.y);
  // tutuşma / sönme: alev fitilin ucundan büyür ve oraya doğru küçülür
  float b0 = length((p0 - (uF0 + uK0)) * vec2(1.6, 1.)), b1 = length((p0 - (uF1 + uK1)) * vec2(1.6, 1.));
  vec2 uc = (b0 <= b1 ? uF0 + uK0 : uF1 + uK1) - vec2(0., .012);
  float buyu = smoothstep(0., 1., uYanik);
  vec2 p = uc + (p0 - uc) / vec2(mix(.55, 1., buyu), max(buyu, .06));
  vec2 uvp = vec2(p.x, 1. - p.y);
  float w0 = elips(p - uK0, uA0), w1 = elips(p - uK1, uA1);
  float alan = max(w0, w1);
  if (alan < .001) discard;
  vec2 kay = w0 >= w1 ? uK0 : uK1;
  vec2 kb = bolgeUv(uvp - vec2(kay.x, -kay.y));
  if (icinde(kb) < .5) discard;
  vec3 v = vid(kb), s = son(kb);
  vec3 alev = max(v - s, vec3(0.));
  float g = max(max(alev.r, alev.g), alev.b);
  // yalnız alevin gövdesi: filmdeki yumuşak parıltı/hâle eşiğin altında kalır ve atılır
  float govde = smoothstep(.1, .28, g);
  alev *= govde * mix(vec3(1.), vec3(1.05, .84, .6), smoothstep(.2, .6, g) * .4);
  float lv = dot(v, vec3(.2126, .7152, .0722));
  float cek = smoothstep(.75, .9, lv) * govde;
  float tit = 1. + .05 * sin(uZaman * 9.1) + .03 * sin(uZaman * 15.7 + 1.3);
  // tutuşurken kısa bir parlama
  float parla = 1. + .5 * smoothstep(.15, .45, uYanik) * smoothstep(.95, .55, uYanik);
  gl_FragColor = vec4((alev + v * cek * .25) * alan * y * smoothstep(0., .25, uYanik) * tit * parla, 1.);
}`

// sönünce fitilden yükselen ince duman (birkaç saniye), normal karışım
const fsDuman = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uDuman, uZaman, uSaydam;
uniform vec2 uF0, uF1, uK0, uK1;
float tel(vec2 p, vec2 uc, float t, float tohum) {
  float yuk = uc.y - p.y;                        // fitilden yukarı (sol-üst kökende y küçülür)
  if (yuk < 0. || yuk > .28) return 0.;
  float s = yuk / .28;
  float x = uc.x + sin(yuk * 38. - t * 2.6 + tohum) * .006 * (.3 + s) + sin(yuk * 13. + tohum * 2.) * .01 * s;
  float gen = .0018 + .012 * s;
  return smoothstep(gen, 0., abs(p.x - x)) * smoothstep(0., .03, yuk) * (1. - s);
}
void main(){
  if (uDuman < .002) discard;
  vec2 p = vec2(vUv.x, 1. - vUv.y);
  float d = tel(p, uF0 + uK0 - vec2(0., .012), uZaman, 0.) + tel(p, uF1 + uK1 - vec2(0., .012), uZaman, 2.3);
  float a = clamp(d, 0., 1.) * uDuman * .55 * uSaydam;
  if (a < .003) discard;
  gl_FragColor = vec4(vec3(.86, .84, .82), a);
}`

let paylasilan = null
function urunVideo() {
  if (paylasilan) return paylasilan
  const v = document.createElement('video')
  v.src = yol(URUN.video); v.loop = true; v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'auto'
  v.play().catch(() => {})
  const t = new THREE.VideoTexture(v)
  t.colorSpace = THREE.SRGBColorSpace
  t.generateMipmaps = false
  paylasilan = t
  return t
}

const bos = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); bos.needsUpdate = true
const maskeYolu = (kare) => (kare ? kare.replace('_g.jpg', '_m.png') : URUN.maske)
// bütün kareleri önceden yükle: geçişte yükleme/takılma olmasın
// diğer kareler ilk açılışı geciktirmesin: sayfa açıldıktan sonra boşta yüklenir
export function onYukle(kareler) {
  useLoader.preload(THREE.TextureLoader, [URUN.sonukBolge, URUN.sonuk, URUN.maske])
  const yukle = () => useLoader.preload(THREE.TextureLoader, kareler.flatMap((k) => [k, maskeYolu(k)]))
  if (typeof window === 'undefined') return
  const bekle = () => (window.requestIdleCallback ? window.requestIdleCallback(yukle, { timeout: 6000 }) : setTimeout(yukle, 2500))
  if (document.readyState === 'complete') setTimeout(bekle, 2500)
  else window.addEventListener('load', () => setTimeout(bekle, 2500), { once: true })
}

// mum yüzeyi: nokta (sol-üst köken uv) elipsin içinde mi (pay: kenardan içeri, yükseklik birimi)
const EN = 16 / 9
export function mumIcinde(px, py, pay = 0.0) {
  const m = URUN.mum, t = (-m.aci * Math.PI) / 180
  const dx = (px - m.cx) * EN, dy = py - m.cy
  const x = dx * Math.cos(t) - dy * Math.sin(t), yy = dx * Math.sin(t) + dy * Math.cos(t)
  const A = m.a * EN - pay * 2.6, B = m.b - pay
  return (x * x) / (A * A) + (yy * yy) / (B * B) <= 1
}
const fitileYakin = (px, py) => URUN.fitiller.some(([fx, fy]) => Math.hypot((px - fx) * EN, py - fy) < 0.065)
const figureYakin = (liste, px, py, haric) => liste.some((f) => f.uid !== haric && Math.hypot((f.x - px) * EN, f.z - py) < 0.15)
export const yerGecerli = (liste, px, py, haric) => mumIcinde(px, py, 0.03) && !fitileYakin(px, py) && !figureYakin(liste, px, py, haric)

// ---------- figür (kendi tasarım): fotoğraf kasenin mumuna oturan sprite ----------
const fsFigur = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex; uniform vec3 uRenk; uniform float uSaydam, uSecili, uBoya, uSicak; uniform vec4 uKes;
void main(){
  vec2 uv = uKes.xy + vUv * uKes.zw; // görselin boş kenarları kırpılır: figürün tabanı tam mumun üstünde
  vec4 t = texture2D(uTex, uv);
  float l = dot(t.rgb, vec3(.299, .587, .114));
  vec3 c = mix(t.rgb, uRenk * (.35 + l * 1.05), .72 * uBoya);
  // tabanda mumun sıcak tonuna hafif geçiş + temas gölgesi: havada durmaz, mumun içine oturur
  float taban = smoothstep(.16, 0., vUv.y);
  c = mix(c, c * vec3(.78, .7, .6), taban * .55);
  c += vec3(1., .8, .55) * uSecili * .1;
  // yanan fitile yakınsa sıcak mum ışığı alır (üst kısmı daha çok)
  c *= mix(vec3(1.), vec3(1.16, 1.02, .84), uSicak * (.55 + .45 * vUv.y));
  gl_FragColor = vec4(c, t.a * uSaydam);
}`
// seçili figürün çevresinde ince altın halka (mumun yüzeyinde)
const fsHalka = /* glsl */ `varying vec2 vUv; uniform float uSaydam; void main(){ float d = length((vUv - .5) * 2.); float h = smoothstep(.78, .86, d) * smoothstep(1., .92, d); gl_FragColor = vec4(1., .82, .5, h * .85 * uSaydam); }`
// arka planı silinmiş gerçek figür fotoğrafı varsa onu kullan (diğerleri saydam küçük görsel)
const FOTO = ['ay', 'cam_agaci', 'gul', 'kalp', 'yildiz']
export const figurGorseli = (id) => (FOTO.includes(id) ? `/figur_foto/${id}.png` : `/figurler/${id}.png`)
const DOGAL = '#efe6d6' // varsayılan figür rengi = boyanmamış
const fsGolge = /* glsl */ `varying vec2 vUv; uniform float uSaydam, uSert; void main(){ float d = length((vUv - .5) * 2.); float a = mix(smoothstep(1., .15, d) * .2, smoothstep(1., .5, d) * .62, uSert); gl_FragColor = vec4(.16, .09, .04, a * uSaydam); }`

// görselin dolu (saydam olmayan) kutusu: [x0, y0(alttan), w, h] uv biriminde
const KUTU = new WeakMap()
function doluKutu(tex) {
  const img = tex.image
  if (KUTU.has(img)) return KUTU.get(img)
  let k = [0, 0, 1, 1]
  try {
    const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H
    const g = c.getContext('2d'); g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, W, H).data
    let x0 = W, x1 = -1, y0 = H, y1 = -1
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    if (x1 > x0 && y1 > y0) k = [x0 / W, 1 - (y1 + 1) / H, (x1 + 1 - x0) / W, (y1 + 1 - y0) / H]
  } catch { /* okunamazsa tüm görsel */ }
  KUTU.set(img, k)
  return k
}

function FigurSprite({ f, secili, hayalet, onBas, yanik = false }) {
  const tex = useLoader(THREE.TextureLoader, figurGorseli(f.id))
  tex.colorSpace = THREE.SRGBColorSpace
  const kutu = useMemo(() => doluKutu(tex), [tex])
  const u = useMemo(() => ({ uTex: { value: tex }, uRenk: { value: new THREE.Color(f.renk) }, uSaydam: { value: hayalet ? 0.55 : 1 }, uSecili: { value: 0 }, uBoya: { value: 0 }, uSicak: { value: 0 }, uKes: { value: new THREE.Vector4(...kutu) } }), [tex, kutu])
  const ug = useMemo(() => ({ uSaydam: { value: 1 }, uSert: { value: 0 } }), [])
  const ugs = useMemo(() => ({ uSaydam: { value: 1 }, uSert: { value: 1 } }), [])
  const uh = useMemo(() => ({ uSaydam: { value: 0 } }), [])
  const hedef = useMemo(() => new THREE.Color(), [])
  // seçilen renk: tahtadaki ve paylaşım görselindeki ile aynı boyama (ışık-gölge korunur)
  useEffect(() => {
    let iptal = false
    if (hayalet || dogalMi(f.renk)) { u.uTex.value = tex; return }
    boyaliKanvas(figurGorseli(f.id), f.renk).then((c) => {
      if (iptal) return
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
      u.uTex.value = t
    }).catch(() => {})
    return () => { iptal = true }
  }, [f.id, f.renk, tex, hayalet])
  const durus = useRef()
  const golge = useRef()
  // en yakın fitil: gölge ondan uzağa düşer, figür ondan ısınır
  const [fx, fz, uzak] = useMemo(() => {
    let en = null, d = 9
    for (const [wx, wz] of URUN.fitiller) { const dd = Math.hypot((f.x - wx) * EN, f.z - wz); if (dd < d) { d = dd; en = [wx, wz] } }
    const dx = (f.x - en[0]) * EN, dz = f.z - en[1], l = Math.hypot(dx, dz) || 1
    return [dx / l, dz / l, d]
  }, [f.x, f.z])
  const isik = useRef(0)
  useFrame((_, dt) => {
    isik.current = THREE.MathUtils.damp(isik.current, yanik ? 1 : 0, 1.8, dt)
    const yakin = THREE.MathUtils.clamp(1 - (uzak - 0.06) / 0.35, 0, 1)
    u.uSicak.value = isik.current * yakin
    if (golge.current) {
      const k = isik.current * (0.4 + 0.6 * yakin)
      golge.current.position.x = 0.004 * (1 - k) + (fx / EN) * 0.022 * k
      golge.current.position.y = -0.006 - fz * 0.014 * k
    }
    // eğim ve yatış yumuşakça hedefe gider (sürüklerken canlı, bırakınca oturur)
    const g = durus.current
    if (g) {
      g.scale.y = THREE.MathUtils.damp(g.scale.y, f.yat ? 0.3 : 1, 10, dt)
    }
    u.uRenk.value.lerp(hedef.set(f.gecersiz ? '#d0554f' : f.renk), 1 - Math.exp(-dt * 8))
    u.uSecili.value = THREE.MathUtils.damp(u.uSecili.value, secili ? 1 : 0, 8, dt)
    uh.uSaydam.value = u.uSecili.value
    u.uBoya.value = THREE.MathUtils.damp(u.uBoya.value, f.gecersiz ? 1 : 0, 8, dt)
  })
  // ~4 cm figür; arkadaki (üstteki) biraz küçük. Boyut görselin dolu kısmına göre: taban tam (x, z) noktasında
  const olcek = 0.86 + 0.55 * (f.z - URUN.mum.cy)
  const en = 0.15 * olcek
  const oran = Math.min((kutu[3] / kutu[2]) * 1, 1.5)
  const boy = en * oran * EN // görsel oranı korunur (yatay uv birimi EN kat geniş)
  const gom = boy * (f.yat ? 0.015 : 0.06) // dik figürün tabanı mumun içine hafifçe gömülür; yatık figür yüzeyde uzanır
  const x = f.x - 0.5, yAlt = 0.5 - f.z
  return (
    <group position={[x, yAlt, 0.002 + f.z * 0.001]}>
      {/* yumuşak geniş gölge + tabanda sert temas gölgesi (yüzeye yatık elips) */}
      <mesh ref={golge} position={[0.004, -0.006, -0.0006]} scale={[en * 1.05, en * EN * 0.26, 1]} renderOrder={31}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial vertexShader={vs} fragmentShader={fsGolge} uniforms={ug} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, -gom * 0.15, -0.0005]} scale={[en * 0.82, en * EN * 0.13, 1]} renderOrder={31}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial vertexShader={vs} fragmentShader={fsGolge} uniforms={ugs} transparent depthWrite={false} />
      </mesh>
      {!hayalet && (
        <mesh position={[0, -gom * 0.2, -0.0004]} scale={[en * 1.45, en * EN * 0.42, 1]} renderOrder={31}>
          <planeGeometry args={[1, 1]} />
          <shaderMaterial vertexShader={vs} fragmentShader={fsHalka} uniforms={uh} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {/* eğme (sağa-sola yatma) ve arkaya yatırma tabandan döner; üst grup yatay ölçeği eşitler, dönüş bozulmaz */}
      <group position={[0, -gom, 0]} scale={[1 / EN, 1, 1]}>
        <group ref={durus}>
          <mesh position={[0, boy / 2, 0]} scale={[en * EN, boy, 1]} renderOrder={32 + Math.round(f.z * 100)}
            onPointerDown={onBas} onClick={(e) => e.stopPropagation()} {...(hayalet ? { raycast: () => null } : {})}>
            <planeGeometry args={[1, 1]} />
            <shaderMaterial vertexShader={vs} fragmentShader={fsFigur} uniforms={u} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

// ---------- gerçek 3D figürler: fotoğraftaki mum yüzeyine oturtulmuş 3D düzlem ----------
// Fotoğraftaki mum elipsi, yatay oval bir yüzeyin belli bir bakış açısından (eğim φ, dönüş ψ) görüntüsüdür.
// Gerçek oranı (uzun/kısa ≈ 2,15) bilinen yüzey için φ ve ψ fotoğraftaki elipsten çözülür; figürler bu düzlemde dik durur.
const ORAN_GERCEK = 2.15
const MUM_CM = 9.2 // mum yüzeyinin uzun yarı ekseni (cm)
const FITIL_CM = 2.7 // fitillerin merkezden uzaklığı (cm)
const DUZLEM = (() => {
  const m = URUN.mum, A = m.a * EN, B = m.b
  // eksen ve ölçek iki fitilden: fitiller mumun uzun ekseninde, merkezden ±2,7 cm (en güvenilir ölçü)
  const iso = ([x, y]) => [(x - 0.5) * EN, 0.5 - y]
  const [f0, f1] = URUN.fitiller.map(iso)
  const C = [(f0[0] + f1[0]) / 2, (f0[1] + f1[1]) / 2]
  const rulo = Math.atan2(f1[1] - f0[1], f1[0] - f0[0]) // ürünün yana yatıklığı
  const cm = Math.hypot(f1[0] - f0[0], f1[1] - f0[1]) / (2 * FITIL_CM)
  // bakış eğimi: mum elipsinin basıklığından (gerçek oran bilinir)
  const fi = Math.asin(Math.min(0.95, (B / A) * ORAN_GERCEK))
  const c = Math.cos(rulo), s = Math.sin(rulo), sf = Math.sin(fi)
  // fotoğraf noktası (sol-üst köken uv) → düzlem (X uzun eksen, Z öne), birim: fotoğraf yüksekliği
  const duzleme = (px, py) => {
    const dx = (px - 0.5) * EN - C[0], dy = 0.5 - py - C[1]
    const lx = dx * c + dy * s, ly = -dx * s + dy * c
    return [lx, -ly / sf]
  }
  // düzlemde cm → fotoğraf noktası
  const fotoya = (xcm, zcm) => {
    const lx = xcm * cm, ly = -zcm * cm * sf
    const dx = lx * c - ly * s, dy = lx * s + ly * c
    return [(dx + C[0]) / EN + 0.5, 0.5 - (dy + C[1])]
  }
  return { fi, rulo, C, duzleme, fotoya, cm }
})()
export const duzlemdenFotoya = DUZLEM.fotoya

// figür modelleri (Hunyuan3D-2 ile görselden; taban orijinde, yükseklik 1, rengi kod verir)
export const MODELLER = { kalp: '/models/figur/kalp.glb', yildiz: '/models/figur/yildiz.glb', agac: '/models/figur/agac.glb' }
const FIGUR_CM = 3.0 // kasedeki figür yüksekliği

function Figur3D({ f, yanik }) {
  const { scene } = useGLTF(MODELLER[f.id], '/draco/')
  const geo = useMemo(() => { let g = null; scene.traverse((o) => { if (!g && o.isMesh) g = o.geometry }); return g }, [scene])
  const renk = dogalMi(f.renk) ? (FIGUR_RENKLERI[f.id] ?? DOGAL) : f.renk
  // saydam sırada çizilir: önce kase fotoğrafı, sonra figür, en son alev (derinlikle öndeki figür alevi örter)
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ transparent: true, roughness: 0.48, sheen: 0.7, sheenRoughness: 0.5, clearcoat: 0.08, clearcoatRoughness: 0.6 }), [])
  useEffect(() => () => mat.dispose(), [mat])
  const hedef = useMemo(() => new THREE.Color(), [])
  useFrame((_, dt) => {
    hedef.set(renk)
    mat.color.lerp(hedef, 1 - Math.exp(-dt * 8))
    mat.sheenColor.copy(mat.color).lerp(WHITE, 0.6)
    // balmumunun içinden gelen yumuşak ışık (yarı saydam mum hissi)
    mat.emissive.copy(mat.color).multiplyScalar(0.07)
  })
  const [X, Z] = DUZLEM.duzleme(f.x, f.z)
  const boy = FIGUR_CM * DUZLEM.cm
  // konsept fotoğraflarındaki gibi: figür mumun üstüne arkaya yaslanmış yatar, tabanı mumun içine gömülüdür.
  // Böylece alçak kalır, alevleri hiç örtmez; yüzü kameraya ve kasenin ortasına doğru hafif açılıdır.
  const yatma = YATMA
  const [ofsY, ofsZ] = useMemo(() => {
    if (!geo.boundingBox) geo.computeBoundingBox()
    const { min, max } = geo.boundingBox, c = Math.cos(-yatma), sn = Math.sin(-yatma)
    let enAlt = Infinity, zTop = 0
    for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) { const yy = y * c - z * sn; enAlt = Math.min(enAlt, yy); zTop += y * sn + z * c }
    return [-enAlt - (max.z - min.z) * GOMME, -zTop / 4]
  }, [geo, yatma])
  const tohum = [...String(f.uid)].reduce((a, c) => a + c.charCodeAt(0), 0)
  // yatık figürün ucu kasenin kenarına doğru döner (taban kesiti kameraya bakmaz), ortadakiler hafif açılı
  const aci = THREE.MathUtils.clamp(X / (6 * DUZLEM.cm), -1, 1) * 0.5 + (((tohum * 37) % 7) - 3) * 0.05
  // kokuya geçişte figürler sırayla yukarıdan süzülüp yerine oturur
  const otur = useRef()
  const t0 = useRef(null)
  const sira = useStudio((st) => st.figurler.findIndex((x) => x.uid === f.uid))
  useFrame(({ clock }) => {
    const g = otur.current
    if (!g) return
    if (t0.current === null) t0.current = clock.elapsedTime + 0.25 + Math.max(sira, 0) * 0.14
    const k = THREE.MathUtils.clamp((clock.elapsedTime - t0.current) / 0.9, 0, 1)
    const e = 1 - Math.pow(1 - k, 3) // yumuşak iniş
    g.position.y = (1 - e) * boy * 0.9
    g.scale.setScalar(0.001 + e * 0.999)
    g.rotation.y = (1 - e) * 0.6
  })
  return (
    <group position={[X, 0, Z]} rotation-y={aci}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.0006, -boy * 0.12]} scale={[boy * 1.35, boy * 1.15, 1]} renderOrder={31}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial vertexShader={vs} fragmentShader={fsGolge} uniforms={GOLGE_U} transparent depthWrite={false} />
      </mesh>
      <group ref={otur}>
        <group scale={boy} position={[0, ofsY * boy, ofsZ * boy]}>
          <mesh geometry={geo} material={mat} rotation-x={-yatma} renderOrder={32} />
        </group>
      </group>
    </group>
  )
}
const YATMA = (66 * Math.PI) / 180 // arkaya yaslanma: konsept fotoğraflarındaki gibi mumun üstüne yatar
const GOMME = 0.34 // figür kalınlığının mumun içinde kalan payı (mumun içine oturmuş gibi)
const WHITE = new THREE.Color('#ffffff')
const GOLGE_U = { uSaydam: { value: 0.9 }, uSert: { value: 0.65 } }

// mum yüzeyi koordinatı (3D): figürler ve fitil ışıkları buraya yerleşir
function MumDuzlemi({ children, yanik }) {
  const isik = useRef([])
  const g = useRef(0)
  const fitiller = useMemo(() => URUN.fitiller.map(([x, y]) => DUZLEM.duzleme(x, y)), [])
  useFrame((_, dt) => {
    g.current = THREE.MathUtils.damp(g.current, yanik ? 1 : 0, 1.8, dt)
    isik.current.forEach((l, i) => { if (l) l.intensity = g.current * (0.9 + 0.08 * Math.sin(performance.now() / 90 + i * 2)) * 0.012 })
  })
  return (
    // fotoğraf düzleminin (w, h) ölçeği eşitlenir: birim = fotoğraf yüksekliği
    <group scale={[1 / EN, 1, GENISLIK / URUN.gen / URUN.oran]}>
      <group position={[DUZLEM.C[0], DUZLEM.C[1], 0]} rotation-z={DUZLEM.rulo}>
        <group rotation-x={DUZLEM.fi}>
          {fitiller.map(([X, Z], i) => (
            <pointLight key={i} ref={(l) => (isik.current[i] = l)} position={[X, 1.6 * DUZLEM.cm, Z]} color="#ffb060" intensity={0} distance={0} decay={1.4} />
          ))}
          {children}
        </group>
      </group>
    </group>
  )
}

function FigurKatmani({ etkilesim, yanik }) {
  const figurler = useStudio((s) => s.figurler)
  const secili = useStudio((s) => s.secili)
  const elde = useStudio((s) => s.elde)
  const eldeRenk = useStudio((s) => s.eldeRenk)
  const [hayalet, setHayalet] = useState(null)
  const surukle = useRef(null) // { uid, ofs: [dx, dz] | null }
  const sonBirakma = useRef(0)
  const duzlem = useRef()
  const { gl } = useThree()
  useEffect(() => {
    const birak = () => {
      const sr = surukle.current
      if (sr) {
        sonBirakma.current = performance.now()
        const [gx, gz] = sr.gecerli ?? []
        useStudio.setState((s) => ({ figurler: s.figurler.map((x) => (x.uid === sr.uid ? { ...x, ...(x.gecersiz && gx != null ? { x: gx, z: gz } : {}), gecersiz: false } : x)) }))
      }
      surukle.current = null; gl.domElement.style.cursor = ''
    }
    window.addEventListener('pointerup', birak)
    window.addEventListener('pointercancel', birak)
    // seçili figür: Delete / Backspace ile silinir, Esc ile bırakılır
    const tus = (e) => {
      if (!etkilesim || /INPUT|TEXTAREA/.test(e.target.tagName)) return
      const st = useStudio.getState()
      if ((e.key === 'Delete' || e.key === 'Backspace') && st.secili) { e.preventDefault(); st.figurSil(st.secili) }
      if (e.key === 'Escape') st.figurSec(null)
    }
    window.addEventListener('keydown', tus)
    return () => { window.removeEventListener('pointerup', birak); window.removeEventListener('pointercancel', birak); window.removeEventListener('keydown', tus) }
  }, [gl, etkilesim])
  // figür adımında telefonda parmakla sürükleme sayfayı kaydırmasın
  useEffect(() => {
    // (diğer adımlarda dikey sayfa kaydırma + yatay konsept kaydırma için pan-y)
    if (!etkilesim) return
    gl.domElement.style.touchAction = 'none'
    return () => { gl.domElement.style.touchAction = 'pan-y' }
  }, [gl, etkilesim])
  const hareket = (e) => {
    if (!etkilesim || !e.uv) return
    const px = e.uv.x, py = 1 - e.uv.y
    const st = useStudio.getState()
    const sr = surukle.current
    if (sr) {
      const f = st.figurler.find((x) => x.uid === sr.uid)
      if (!f) return
      if (!sr.ofs) sr.ofs = [f.x - px, f.z - py]
      const nx = px + sr.ofs[0], nz = py + sr.ofs[1]
      if (!mumIcinde(nx, nz, 0)) return // kasenin dışına çıkmaz
      // figür parmağı/fareyi hep takip eder; uygun olmayan yerde kırmızılaşır, bırakınca son uygun yere döner
      const ok = yerGecerli(st.figurler, nx, nz, sr.uid)
      if (ok) sr.gecerli = [nx, nz]
      useStudio.setState((s) => ({ figurler: s.figurler.map((x) => (x.uid === sr.uid ? { ...x, x: nx, z: nz, gecersiz: !ok } : x)) }))
      return
    }
    if (st.elde) setHayalet({ x: px, z: py, gecersiz: !yerGecerli(st.figurler, px, py) })
  }
  const tikla = (e) => {
    if (!etkilesim || !e.uv) return
    e.stopPropagation()
    // figür tutulup bırakıldıysa (sürükleme) bu bir tıklama değildir: seçim kalkmasın
    if (surukle.current || performance.now() - sonBirakma.current < 250 || e.delta > 6) return
    const st = useStudio.getState()
    const px = e.uv.x, py = 1 - e.uv.y
    if (st.elde) {
      if (yerGecerli(st.figurler, px, py)) { st.figurKoy(px, py); setHayalet(null) }
    } else st.figurSec(null)
  }
  // elde tutulan figürün görseli tıklamadan önce yüklensin (yerleştirme anında takılma olmasın)
  useEffect(() => { if (elde) useLoader.preload(THREE.TextureLoader, figurGorseli(elde)) }, [elde])
  const konsept = useStudio((s) => s.konsept)
  useEffect(() => {
    if (etkilesim) (KONSEPTLER[konsept]?.figurler ?? []).forEach((id) => useLoader.preload(THREE.TextureLoader, figurGorseli(id)))
  }, [etkilesim, konsept])
  const sec = figurler.find((f) => f.uid === secili)
  return (
    <>
      {/* fareyi yakalayan görünmez düzlem (kase karesiyle aynı) */}
      {etkilesim && (
        <mesh ref={duzlem} onPointerMove={hareket} onClick={tikla} onPointerOut={() => setHayalet(null)}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      )}
      {/* modeli olan figürler gerçek 3D: mum yüzeyinde dik durur, ışık ve gölge alır */}
      <MumDuzlemi yanik={yanik}>
        {figurler.filter((f) => MODELLER[f.id]).map((f) => <Suspense key={f.uid} fallback={null}><Figur3D f={f} yanik={yanik} /></Suspense>)}
      </MumDuzlemi>
      {[...figurler].filter((f) => !MODELLER[f.id]).sort((a, b) => a.z - b.z).map((f) => (
        <Suspense key={f.uid} fallback={null}><FigurSprite f={f} yanik={yanik} secili={etkilesim && secili === f.uid}
          onBas={(e) => {
            if (!etkilesim) return
            e.stopPropagation()
            useStudio.getState().figurSec(f.uid)
            // tutulan noktanın mum üzerindeki yeri (görünmez düzlemden): figür tabanıyla farkı sabit kalır
            const h = e.intersections.find((i) => i.object === duzlem.current)
            surukle.current = { uid: f.uid, ofs: h?.uv ? [f.x - h.uv.x, f.z - (1 - h.uv.y)] : null, gecerli: [f.x, f.z] }
            gl.domElement.style.cursor = 'grabbing'
          }} /></Suspense>
      ))}
      {etkilesim && elde && hayalet && <Suspense fallback={null}><FigurSprite key="hayalet" hayalet f={{ uid: 'h', id: elde, renk: eldeRenk, x: hayalet.x, z: hayalet.z, gecersiz: hayalet.gecersiz }} /></Suspense>}
      {/* seçili figürün yanında: sil ve eğ/yatır tutamacı */}
      {etkilesim && sec && (
        <>
          <Html position={[sec.x - 0.5 + 0.09, 0.5 - sec.z + 0.21, 0.01]} center zIndexRange={[20, 0]}>
            <button className="figur-sil" aria-label="Figürü kaldır" onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); useStudio.getState().figurSil(sec.uid) }}>✕</button>
          </Html>
        </>
      )}
    </>
  )
}

// yanik: alev; saydam: görünürlük; faz: salınım; kare: konsept/renk karesi; parlak: son adımlarda daha aydınlık
// figurler: kendi tasarımda kullanıcının figürleri; etkilesim: figür adımında yerleştirme
export default function UrunVideo({ ad, yanik = false, saydam = 1, faz = 0, kare = null, parlak = false, figurler = false, etkilesim = false }) {
  const [sonukB, kareTex, maske] = useLoader(THREE.TextureLoader, [URUN.sonukBolge, kare ?? URUN.sonuk, maskeYolu(kare)])
  for (const t of [sonukB, kareTex]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8 }
  const gl = useThree((s) => s.gl)
  // ilk gösterimde GPU'ya yükleme takılması olmasın
  useEffect(() => { [sonukB, kareTex, maske].forEach((t) => gl.initTexture(t)) }, [sonukB, kareTex, maske, gl])
  const vid = useMemo(urunVideo, [])
  const oncekiYanik = useRef(yanik)
  const ref = useRef()
  const u = useMemo(() => ({
    uVid: { value: bos }, uSonukB: { value: sonukB }, uKare: { value: kareTex }, uMaske: { value: maske },
    uYanik: { value: yanik ? 1 : 0 }, uSaydam: { value: saydam }, uVidVar: { value: 0 }, uParlak: { value: 0 }, uZaman: { value: 0 }, uDuman: { value: 0 },
    uBolge: { value: new THREE.Vector4(...URUN.bolge) },
    uA0: { value: new THREE.Vector4(...URUN.alevler[0]) }, uA1: { value: new THREE.Vector4(...URUN.alevler[1]) },
    uF0: { value: new THREE.Vector2(...URUN.fitiller[0]) }, uF1: { value: new THREE.Vector2(...URUN.fitiller[1]) },
    uK0: { value: new THREE.Vector2(...(KAYMA[kare ?? URUN.sonuk]?.[0] ?? [0, 0])) }, uK1: { value: new THREE.Vector2(...(KAYMA[kare ?? URUN.sonuk]?.[1] ?? [0, 0])) },
  }), [sonukB, kareTex, maske])
  useFrame(({ camera, clock }, dt) => {
    const m = ref.current
    if (!m) return
    const v = vid.image
    if (yanik && v.paused) v.play().catch(() => {})
    // video yalnız yanan kasede bağlı: diğerleri her karede video yüklemesin
    const yan = u.uYanik.value > 0.002 || yanik
    u.uVid.value = yan ? vid : bos
    u.uVidVar.value = yan && v.readyState >= 2 ? 1 : 0
    // söndüğü an duman başlar ve birkaç saniyede kaybolur
    if (oncekiYanik.current && !yanik && u.uYanik.value > 0.5) u.uDuman.value = 1
    oncekiYanik.current = yanik
    u.uDuman.value = Math.max(0, u.uDuman.value - dt / 3.2)
    u.uYanik.value = THREE.MathUtils.damp(u.uYanik.value, yanik ? 1 : 0, yanik ? 2.4 : 4.5, dt)
    u.uSaydam.value = THREE.MathUtils.damp(u.uSaydam.value, saydam, 5, dt)
    u.uParlak.value = THREE.MathUtils.damp(u.uParlak.value, parlak ? 1 : 0, 3, dt)
    const w = GENISLIK / URUN.gen, h = w / URUN.oran
    m.scale.set(w, h, 1)
    m.position.set(-(URUN.mx - 0.5) * w, -(0.5 - URUN.my) * h, 0)
    // süzülen ürün: farklı ritimlerde yatma, dönme, eğilme, sekiz çizen süzülme (figür adımında sakin)
    const t = clock.elapsedTime, k = etkilesim ? 0.25 : 1
    u.uZaman.value = t
    m.parent.lookAt(camera.position)
    // dans eder gibi süzülme: yavaş bir vals (3/4 ritim), kaseyi omuz omuz sallar; aşırıya kaçmadan zarif
    const vals = t * 0.55 + faz
    const nefes = Math.sin(vals * (2 / 3))                // uzun nefes
    const adim = Math.sin(vals) * 0.5 + Math.sin(vals * 2 + 0.6) * 0.18
    m.parent.rotateY((Math.sin(t * 0.31 + faz) * 0.12 + adim * 0.07) * k)
    m.parent.rotateX((Math.sin(t * 0.27 + faz * 1.3) * 0.04 + nefes * 0.025) * k)
    m.parent.rotateZ((Math.sin(vals) * 0.05 + Math.sin(t * 0.19 + faz) * 0.018) * k)
    m.parent.position.set(
      (Math.sin(t * 0.21 + faz) * 0.008 + Math.sin(vals) * 0.004) * k,
      (Math.abs(Math.sin(vals * 0.5)) * 0.007 + Math.sin(t * 0.42 + faz) * 0.004 - 0.004) * k,
      Math.sin(vals * 0.5 + 1) * 0.006 * k)
  })
  return (
    <group>
      <group ref={ref} name={ad}>
        <mesh renderOrder={30}>
          <planeGeometry args={[1, 1]} />
          <shaderMaterial vertexShader={vs} fragmentShader={fs} uniforms={u} transparent depthWrite={false} toneMapped={false} />
        </mesh>
        {figurler && <FigurKatmani etkilesim={etkilesim} yanik={yanik} />}
        {/* alev fitil düzleminde: arkadaki figürlerin önünde, öndeki 3D figürlerin arkasında kalır (derinlik testi) */}
        <mesh renderOrder={400}>
          <planeGeometry args={[1, 1]} />
          <shaderMaterial vertexShader={vs} fragmentShader={fsAlev} uniforms={u} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
        <mesh renderOrder={401}>
          <planeGeometry args={[1, 1]} />
          <shaderMaterial vertexShader={vs} fragmentShader={fsDuman} uniforms={u} transparent depthWrite={false} depthTest={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
