import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useKaseler, YATAK_Y, fitilKonumlari } from './varliklar'
import { katmanNormalHaritasi, balmumuPuruzu } from '../textures'
import { yol } from '../yol'

// Aurelia 02: gerçek baskı dosyasından (AURELIA_02_AD5X.stl) birebir kase. Her sayfada aynı model.
// - Blender'da pişirilmiş ortam gölgesi (oluk, dudak altı, mum kenarı) köşe renginde
// - koyu renklerde de formu gösteren yumuşak kenar ışığı ve satin parlaklık
// - iki yassı ahşap fitil, çevresinde parlak erimiş mum gölü
// - gerçek alev videosu: dünyada hep dik, kasenin hareketine göre yay fiziğiyle eğilir, tabanı mavi
// - alev mumu ve kasenin iç duvarını titrek sıcak ışıkla aydınlatır

const A = 0.098 // dış yarı uzunluk (m)
export const FITILLER = fitilKonumlari(A) // [[x, z], ...]
const FITIL_UST = YATAK_Y + 0.0046 // fitilin mumdan çıkan ucu

// ---------- malzemelere alev ışığı + AO + kenar ışığı enjeksiyonu ----------
function yamala(mat, u, { ic = false, ao = 0.85, kenar = 0 } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vYerel;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYerel = position;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vYerel;
uniform vec3 uF0, uF1; uniform float uI0, uI1, uAo, uKenar;
float alevIsigi(vec3 p, vec3 f, float I){
  vec3 d = p - f; float r2 = dot(d, d);
  return I * (.00010 / (r2 + .00009) + .0000025 / (r2 + .0000012) * .0);
}`)
      .replace('#include <color_fragment>', `#if defined( USE_COLOR_ALPHA ) || defined( USE_COLOR )
  diffuseColor.rgb *= mix(vec3(1.), vColor.rgb, uAo);
#endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float g = alevIsigi(vYerel, uF0, uI0) + alevIsigi(vYerel, uF1, uI1);
  ${ic ? `// yalnız iç duvar: iç süperelipsin içinde ve mum yüzeyinin üstünde kalan noktalar
  float s = pow(abs(vYerel.x) / .0927, 2.16) + pow(abs(vYerel.z) / .0482, 2.16);
  g *= smoothstep(1.06, .98, s) * smoothstep(${(YATAK_Y - 0.002).toFixed(4)}, ${(YATAK_Y + 0.004).toFixed(4)}, vYerel.y);` : ''}
  totalEmissiveRadiance += vec3(1., .55, .22) * g * diffuseColor.rgb * .38;
}`)
      .replace('#include <opaque_fragment>', `
  {
    // koyu kaselerde formu okutan yumuşak kenar ışığı (fresnel)
    float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.);
    outgoingLight += (diffuseColor.rgb * .6 + .08) * fr * uKenar;
  }
#include <opaque_fragment>`)
  }
  u.uAo.value = ao
  u.uKenar.value = kenar
  mat.customProgramCacheKey = () => `aurelia-${ic}`
}

// ---------- alev ----------
const vsAlev = /* glsl */ `
varying vec2 vUv;
uniform float uEgim, uBoy, uT, uTitre, uFaz, uYukseklik;
void main(){
  vUv = uv;
  vec3 p = position;
  float y = uv.y;
  p.y *= uBoy;
  float dalga = sin(uT * 7.3 + uFaz + y * 5.) * .5 + sin(uT * 12.9 + uFaz * 2. + y * 9.) * .3;
  p.x += (uEgim * pow(y, 1.6) + dalga * uTitre * y * y) * uYukseklik * uBoy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`
const fsAlev = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uVid;
uniform float uCevir, uParlak, uSaydam;
void main(){
  vec2 uv = vUv;
  if (uCevir > .5) uv.x = 1. - uv.x;
  // videonun alt kenarı alevin dibi: biraz yukarıdan örnekle, dibi mavi koyulukla bitir
  vec2 vuv = vec2(uv.x, mix(.035, 1., uv.y));
  vec3 c = texture2D(uVid, vuv).rgb;
  c = max(c - .035, 0.) * 1.04;
  c *= vec3(1., .9, .74);
  float x = abs(vUv.x - .5);
  // mavi dip: alevin tabanında ince, yarı saydam mavi kuşak
  float mavi = exp(-pow((vUv.y - .045) / .035, 2.)) * exp(-pow(x / .085, 2.));
  c = mix(c, c * vec3(.35, .5, 1.) + vec3(.05, .12, .45) * mavi, smoothstep(.0, 1., mavi) * .85);
  c += vec3(.08, .2, .75) * mavi * .55;
  float dip = smoothstep(0., .03, vUv.y);
  float kenar = smoothstep(0., .18, vUv.x) * smoothstep(1., .82, vUv.x) * smoothstep(1., .7, vUv.y) * dip;
  gl_FragColor = vec4(c * kenar * uParlak * uSaydam, 1.);
}`
const vsDuz = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const fsHale = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uI, uSaydam;
void main(){
  vec2 d = (vUv - vec2(.5, .4)) * vec2(1., .85);
  float r = length(d) * 2.;
  float g = exp(-r * r * 7.) * .45 + exp(-r * 3.2) * .1;
  gl_FragColor = vec4(vec3(1., .58, .25) * g * uI * .32 * uSaydam, 1.);
}`
const fsTutam = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uYas, uEgim, uSaydam, uTohum;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*n2(p); p*=2.03; a*=.5;} return v; }
void main(){
  float t = clamp(uYas, 0., 1.);
  float y = vUv.y;
  float kivrim = (fbm(vec2(y * 3. - uYas * 1.5 + uTohum, uTohum)) - .5) * .5 * y + uEgim * y * y * .6;
  float x = vUv.x - .5 - kivrim;
  float gen = .03 + y * .16;
  float sutun = exp(-x * x / (gen * gen));
  float doku = fbm(vec2(x * 9., y * 4. - uYas * 3.) + uTohum);
  float bas = 1. - smoothstep(t * 1.3, t * 1.3 + .25, y);
  float a = sutun * (.35 + doku * .9) * bas * smoothstep(0., .08, y) * (1. - t) * smoothstep(0., .12, uYas);
  gl_FragColor = vec4(vec3(.86, .84, .82), a * .5 * uSaydam);
}`

let paylasilanAlev = null
function alevVideo() {
  if (paylasilanAlev) return paylasilanAlev
  const v = document.createElement('video')
  v.src = yol('/video/alev.mp4'); v.loop = true; v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'auto'
  v.play().catch(() => {})
  const t = new THREE.VideoTexture(v)
  t.colorSpace = THREE.SRGBColorSpace
  paylasilanAlev = t
  return t
}

const ALEV_H = 0.038, ALEV_W = ALEV_H * 256 / 416
const _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _qy = new THREE.Quaternion(), _sag = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0)

function Alev({ x, z, yanik, saydam, cevir, faz, isik, index }) {
  const vid = useMemo(alevVideo, [])
  const kok = useRef(), tutam = useRef()
  const f = useRef({ egim: 0, egimH: 0, boy: 0, boyH: 0, once: null, hiz: 0, tutamYas: 9, bekleme: 1.5, ates: 0 })
  const u = useMemo(() => ({
    uVid: { value: vid }, uEgim: { value: 0 }, uBoy: { value: 1 }, uT: { value: 0 }, uTitre: { value: 0.03 },
    uFaz: { value: faz }, uYukseklik: { value: ALEV_H }, uCevir: { value: cevir ? 1 : 0 }, uParlak: { value: 1.5 }, uSaydam: { value: 1 },
  }), [vid])
  const uHale = useMemo(() => ({ uI: { value: 1 }, uSaydam: { value: 1 } }), [])
  const uTutam = useMemo(() => ({ uYas: { value: 9 }, uEgim: { value: 0 }, uSaydam: { value: 1 }, uTohum: { value: faz * 3.1 } }), [])

  useFrame(({ camera, clock }, dt0) => {
    const g = kok.current
    if (!g) return
    const dt = Math.min(dt0, 1 / 20)
    const s = f.current, t = clock.elapsedTime
    // dünyada dik dur, kameraya yalnız Y ekseninde dön (silindirik billboard)
    g.getWorldPosition(_w)
    const yaw = Math.atan2(camera.position.x - _w.x, camera.position.z - _w.z)
    _qy.setFromAxisAngle(_y, yaw)
    g.parent.getWorldQuaternion(_q)
    g.quaternion.copy(_q.invert().multiply(_qy))
    // kameranın sağına göre fitilin hızı
    _sag.set(1, 0, 0).applyQuaternion(camera.quaternion)
    let v = 0
    if (s.once && dt > 0) v = _w.clone().sub(s.once).dot(_sag) / dt
    if (!s.once) s.once = new THREE.Vector3()
    s.once.copy(_w)
    s.hiz = THREE.MathUtils.damp(s.hiz, Math.abs(v), 10, dt)
    // yay fiziği: hareketin tersine yatar, geri sallanır
    const nefes = Math.sin(t * 1.3 + faz) * 0.09 + Math.sin(t * 3.1 + faz * 1.7) * 0.05 + Math.sin(t * 7.9 + faz) * 0.025
    const hedef = THREE.MathUtils.clamp(-v * 1.6, -1, 1) + nefes
    s.egimH += ((hedef - s.egim) * 55 - s.egimH * 7) * dt
    s.egim += s.egimH * dt
    // yanma: tutuşma/sönme yumuşak; hızda basılır, durunca uzar
    s.ates = THREE.MathUtils.damp(s.ates, yanik ? 1 : 0, yanik ? 1.6 : 6, dt)
    const titreme = 1 + Math.sin(t * 6.3 + faz) * 0.06 + Math.sin(t * 11.7 + faz * 2.3) * 0.045 + Math.sin(t * 19.3 + faz) * 0.03 + Math.sin(t * 2.1 + faz) * 0.05
    const boyHedef = s.ates * (1 - Math.min(s.hiz * 1.1, 0.4)) * titreme
    s.boyH += ((boyHedef - s.boy) * 38 - s.boyH * 6.5) * dt
    s.boy += s.boyH * dt
    const b = Math.max(s.boy, 0)
    u.uEgim.value = s.egim
    u.uBoy.value = Math.max(b, 0.001)
    u.uT.value = t
    u.uTitre.value = 0.06 + Math.min(s.hiz * 0.25, 0.12)
    u.uSaydam.value = THREE.MathUtils.damp(u.uSaydam.value, saydam, 5, dt) * Math.min(1, b * 3)
    u.uParlak.value = 1.5 * (0.92 + 0.08 * titreme)
    uHale.uI.value = b * titreme
    uHale.uSaydam.value = u.uSaydam.value
    isik.current[index] = b * titreme
    // sert harekette kısa duman tutamı
    s.bekleme -= dt
    if (s.hiz > 0.45 && s.bekleme <= 0 && b > 0.5) { s.tutamYas = 0; s.bekleme = 3.5 }
    s.tutamYas += dt / 2.2
    uTutam.uYas.value = s.tutamYas
    uTutam.uEgim.value = s.egim * 0.6
    uTutam.uSaydam.value = u.uSaydam.value
    if (tutam.current) tutam.current.visible = s.tutamYas < 1
  })
  return (
    <group ref={kok} position={[x, FITIL_UST + 0.0008, z]}>
      <mesh position={[0, ALEV_H * 0.3, -0.0004]} renderOrder={21}>
        <planeGeometry args={[ALEV_H * 1.2, ALEV_H * 1.2]} />
        <shaderMaterial vertexShader={vsDuz} fragmentShader={fsHale} uniforms={uHale} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh renderOrder={22}>
        <planeGeometry args={[ALEV_W, ALEV_H, 1, 16]} onUpdate={(geo) => { if (!geo.userData.tasindi) { geo.translate(0, ALEV_H / 2, 0); geo.userData.tasindi = true } }} />
        <shaderMaterial vertexShader={vsAlev} fragmentShader={fsAlev} uniforms={u} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={tutam} position={[0, ALEV_H * 0.45 + 0.03, 0]} renderOrder={23} visible={false}>
        <planeGeometry args={[0.03, 0.07]} />
        <shaderMaterial vertexShader={vsDuz} fragmentShader={fsTutam} uniforms={uTutam} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

// ---------- erimiş mum gölü: dokusu ----------
function golDokusu() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.7, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r; g.beginPath()
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2, rr = 58 + Math.sin(a * 3 + 1) * 3 + Math.sin(a * 7) * 1.5
    g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr)
  }
  g.fill()
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace
  return t
}

export default function GercekKase({ renk = '#e9e1d3', yatakRengi = '#efe2cb', yanik = true, saydam = 1, children }) {
  const { nodes } = useKaseler()
  const katman = useMemo(() => { const t = katmanNormalHaritasi(); t.repeat.set(1, 370); return t }, [])
  const puruz = useMemo(balmumuPuruzu, [])
  const gol = useMemo(golDokusu, [])
  const isik = useRef([0, 0])
  const u = useMemo(() => ({
    uF0: { value: new THREE.Vector3(FITILLER[0][0], FITIL_UST + 0.012, FITILLER[0][1]) },
    uF1: { value: new THREE.Vector3(FITILLER[1][0], FITIL_UST + 0.012, FITILLER[1][1]) },
    uI0: { value: 0 }, uI1: { value: 0 }, uAo: { value: 0.85 }, uKenar: { value: 0 },
  }), [])
  const uKase = useMemo(() => ({ ...u, uAo: { value: 0.8 }, uKenar: { value: 0.55 } }), [u])
  const kaseMat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: renk, vertexColors: true, roughness: 0.5, normalMap: katman, normalScale: new THREE.Vector2(0.22, 0.22),
      sheen: 0.45, sheenRoughness: 0.45, sheenColor: new THREE.Color('#ffffff'),
      clearcoat: 0.22, clearcoatRoughness: 0.32, envMapIntensity: 1.0,
    })
    yamala(m, uKase, { ic: true, ao: 0.8, kenar: 0.55 })
    return m
  }, [])
  const yatakMat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: yatakRengi, vertexColors: true, roughness: 0.5, roughnessMap: puruz, bumpMap: puruz, bumpScale: 0.35,
      sheen: 0.6, sheenRoughness: 0.55, sheenColor: new THREE.Color('#fff4e6'), clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.6,
    })
    yamala(m, u, { ao: 0.9 })
    return m
  }, [])
  const hRenk = useMemo(() => new THREE.Color(renk), [])
  const hYatak = useMemo(() => new THREE.Color(yatakRengi), [])

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 6)
    kaseMat.color.lerp(hRenk.set(renk), k)
    yatakMat.color.lerp(hYatak.set(yatakRengi), k)
    // koyu kaselerde kenar ışığı biraz daha güçlü
    const l = kaseMat.color.r * 0.3 + kaseMat.color.g * 0.59 + kaseMat.color.b * 0.11
    uKase.uKenar.value = THREE.MathUtils.lerp(1.4, 0.35, Math.min(1, l * 1.6))
    kaseMat.clearcoat = THREE.MathUtils.lerp(0.45, 0.2, Math.min(1, l * 1.6))
    u.uI0.value = isik.current[0]; u.uI1.value = isik.current[1]
  })

  const kase = nodes.Kase_5, yatak = nodes.Yatak_5
  if (!kase || !yatak) return null
  return (
    <group>
      <mesh geometry={kase.geometry} material={kaseMat} castShadow receiveShadow />
      <mesh geometry={yatak.geometry} material={yatakMat} receiveShadow name="yatak" />
      {FITILLER.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          {/* erimiş göl: yalnız mum yanarken */}
          {yanik && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, YATAK_Y + 0.0003, 0]}>
            <planeGeometry args={[0.024, 0.021]} />
            <meshPhysicalMaterial color="#dcc09a" roughness={0.12} clearcoat={0.8} clearcoatRoughness={0.1} alphaMap={gol} transparent opacity={0.85} depthWrite={false} envMapIntensity={0.45} />
          </mesh>}
          {/* yassı ahşap fitil + kömürleşmiş uç */}
          <mesh position={[0, YATAK_Y + 0.0013, 0]} castShadow>
            <boxGeometry args={[0.0112, 0.0066, 0.0007]} />
            <meshStandardMaterial color="#6e4a2c" roughness={0.9} />
          </mesh>
          <mesh position={[0, FITIL_UST - 0.0005, 0]}>
            <boxGeometry args={[0.0114, 0.0014, 0.0009]} />
            <meshStandardMaterial color="#1b1411" roughness={0.95} emissive="#ff5a1a" emissiveIntensity={yanik ? 0.25 : 0} />
          </mesh>
        </group>
      ))}
      {FITILLER.map(([x, z], i) => (
        <Alev key={`a${i}`} index={i} x={x} z={z} yanik={yanik} saydam={saydam} cevir={i === 1} faz={i * 2.3 + 0.7} isik={isik} />
      ))}
      {children}
    </group>
  )
}
