import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { SONUK } from '../konsept_kareleri'

// Konsept kasesi = Higgsfield'da ana kareden düzenlenmiş gerçek fotoğraf (kase rengi + figürler fotoğrafın içinde).
// Alevler fotoğraftan silinmiş "söndürülmüş" kare (<id>_s.jpg) üzerine gerçek alev videosuyla canlı yakılır:
// kasenin ekrandaki hareketine göre yay fiziğiyle sallanır, hızlı geçişte küçülüp titrer, durunca büyür,
// mumu ve figürleri titrek sıcak ışıkla aydınlatır. Sert harekette fitilden küçük bir duman tutamı çıkar.
// Kase hiçbir zaman sonradan boyanmaz; fotoğrafın kalitesi korunur.
export const KARE = {
  siluet: '/ana/siluet.png',
  alevVideo: '/video/alev.mp4',
  oran: 16 / 9,
  alevler: [[0.394, 0.5714], [0.5872, 0.6461]],
  // alev merkezinden fitil ucuna (görsel yüksekliği cinsinden) ve alev boyu
  fitilFark: 0.062,
  alevBoy: 0.1,
}

const vsDuz = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`

// ---------- kase fotoğrafı + alevin mum üzerindeki titrek ışığı ----------
const fsKare = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uKare, uSiluet;
uniform float uOran, uSaydam;
uniform vec2 uF0, uF1;   // fitil uçları (görsel 0..1)
uniform float uI0, uI1;  // alev ışığı şiddeti
float isik(vec2 uv, vec2 f, float I){
  // mum yüzeyi eğik: dikeyde basık elips
  vec2 d = (uv - f - vec2(0., -.006)) * vec2(uOran, 1.9);
  float r2 = dot(d, d);
  return I * (exp(-r2 / .0007) * .45 + exp(-r2 / .008) * .14 + exp(-r2 / .05) * .03);
}
void main(){
  vec3 c = texture2D(uKare, vUv).rgb;
  float sil = texture2D(uSiluet, vUv).r;
  float l = isik(vUv, uF0, uI0) + isik(vUv, uF1, uI1);
  // sıcak alev ışığı: koyu yerlerde daha az, açık mumda daha çok (çarpımsal + hafif ekleme)
  vec3 sicak = vec3(1., .62, .3);
  c = c * (1. + sicak * l * .9) + sicak * l * .03;
  gl_FragColor = vec4(c, sil * uSaydam);
}`

// ---------- gerçek alev (video sprite), tabandan bükülür ----------
const vsAlev = /* glsl */ `
varying vec2 vUv;
uniform float uEgim, uBoy, uT, uTitre, uFaz, uYukseklik;
void main(){
  vUv = uv;
  vec3 p = position;
  float y = uv.y;
  p.y *= uBoy;
  // alev tabanı fitilde sabit, uca doğru eğilir ve dalgalanır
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
  vec3 c = texture2D(uVid, uv).rgb;
  c = max(c - .035, 0.) * 1.04;              // videonun siyah seviyesini sil
  c *= vec3(1., .9, .74);                    // fotoğraftaki alevlerin sıcak tonu
  float kenar = smoothstep(0., .18, vUv.x) * smoothstep(1., .82, vUv.x) * smoothstep(1., .7, vUv.y);
  c *= kenar * uParlak * uSaydam;
  gl_FragColor = vec4(c, 1.);
}`

// ---------- alev halesi (havada hafif sıcak parıltı) ----------
const fsHale = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uI, uSaydam;
void main(){
  vec2 d = (vUv - vec2(.5, .42)) * vec2(1., .8);
  float r = length(d) * 2.;
  float g = exp(-r * r * 6.) * .5 + exp(-r * 3.) * .12;
  gl_FragColor = vec4(vec3(1., .58, .25) * g * uI * .35 * uSaydam, 1.);
}`

// ---------- duman tutamı: sert harekette fitilden kısa süre yükselir ----------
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
  vec2 p = vUv;
  float y = p.y;
  // yükselen ince sütun, yukarıda açılır ve kıvrılır
  float kivrim = (fbm(vec2(y * 3. - uYas * 1.5 + uTohum, uTohum)) - .5) * .5 * y + uEgim * y * y * .6;
  float x = p.x - .5 - kivrim;
  float gen = .03 + y * .16;
  float sutun = exp(-x * x / (gen * gen));
  float doku = fbm(vec2(x * 9., y * 4. - uYas * 3.) + uTohum);
  float bas = smoothstep(t * 1.2 - .25, t * 1.2, y) * smoothstep(t * 1.2 + .5, t * 1.2 - .05, y);
  bas = 1. - smoothstep(t * 1.3, t * 1.3 + .25, y);
  float a = sutun * (.35 + doku * .9) * bas * smoothstep(0., .08, y) * (1. - t) * smoothstep(0., .12, uYas);
  gl_FragColor = vec4(vec3(.86, .84, .82), a * .55 * uSaydam);
}`

let paylasilanAlev = null
function alevVideo() {
  if (paylasilanAlev) return paylasilanAlev
  const v = document.createElement('video')
  v.src = KARE.alevVideo; v.loop = true; v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'auto'
  v.play().catch(() => {})
  const t = new THREE.VideoTexture(v)
  t.colorSpace = THREE.SRGBColorSpace
  paylasilanAlev = t
  return t
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3()

// tek alev: yay fiziğiyle eğilme + boy, ekran hızından beslenir
function Alev({ fitil, g, h, aktif, saydam, cevir, faz, isikRef, index }) {
  const vid = useMemo(alevVideo, [])
  const kok = useRef(), tutamRef = useRef()
  const fizik = useRef({ egim: 0, egimH: 0, boy: aktif ? 1 : 0.85, boyH: 0, onceX: null, onceY: null, rulo: 0, tutamYas: 9, bekleme: 0, hiz: 0 })
  const alevH = h * KARE.alevBoy / 0.43 // videoda alev, karenin ~%43'ü
  const alevW = alevH * 256 / 416
  const x = (fitil[0] - 0.5) * g, y = (fitil[1] - 0.5) * h
  const u = useMemo(() => ({
    uVid: { value: vid }, uEgim: { value: 0 }, uBoy: { value: 1 }, uT: { value: 0 }, uTitre: { value: 0.03 },
    uFaz: { value: faz }, uYukseklik: { value: alevH }, uCevir: { value: cevir ? 1 : 0 }, uParlak: { value: 1.15 }, uSaydam: { value: 1 },
  }), [vid])
  const uHale = useMemo(() => ({ uI: { value: 1 }, uSaydam: { value: 1 } }), [])
  const uTutam = useMemo(() => ({ uYas: { value: 9 }, uEgim: { value: 0 }, uSaydam: { value: 1 }, uTohum: { value: faz * 3.1 } }), [])

  useFrame(({ camera, clock, size }, dt0) => {
    if (!kok.current) return
    const en = size.width / size.height
    const dt = Math.min(dt0, 1 / 20)
    const f = fizik.current
    const t = clock.elapsedTime
    // fitilin ve fitilin biraz üstünün ekrandaki konumu: hız + ekrandaki dikey yön (rulo)
    kok.current.getWorldPosition(_a)
    _b.set(0, alevH, 0); kok.current.localToWorld(_b)
    _a.project(camera); _b.project(camera)
    const rulo = Math.atan2((_b.x - _a.x) * en, _b.y - _a.y) // ekran dikeyine göre yatma
    let vx = 0
    if (f.onceX !== null && dt > 0) vx = ((_a.x - f.onceX) * en) / dt
    f.onceX = _a.x
    f.hiz = THREE.MathUtils.damp(f.hiz, Math.abs(vx), 10, dt)
    // alev hareketin tersine yatar, yay gibi geri gelir (hafif salınım)
    const nefes = Math.sin(t * 1.1 + faz) * 0.05 + Math.sin(t * 2.7 + faz * 1.7) * 0.03
    const hedef = THREE.MathUtils.clamp(-vx * 0.55, -0.9, 0.9) - rulo * 1.0 + nefes
    const ivme = (hedef - f.egim) * 55 - f.egimH * 7
    f.egimH += ivme * dt; f.egim += f.egimH * dt
    // boy: hızlıyken basılır ve kısalır, durunca uzayıp hafifçe taşar; aktif kase daha gür yanar
    const titreme = 1 + Math.sin(t * 9.1 + faz) * 0.035 + Math.sin(t * 15.7 + faz * 2.3) * 0.025 + Math.sin(t * 23.3) * 0.015
    const boyHedef = (aktif ? 1.06 : 0.86) * (1 - Math.min(f.hiz * 0.35, 0.38)) * titreme
    const bi = (boyHedef - f.boy) * 38 - f.boyH * 6.5
    f.boyH += bi * dt; f.boy += f.boyH * dt
    u.uEgim.value = f.egim
    u.uBoy.value = Math.max(f.boy, 0.25)
    u.uT.value = t
    u.uTitre.value = 0.025 + Math.min(f.hiz * 0.08, 0.12)
    const s = THREE.MathUtils.damp(u.uSaydam.value, saydam, 5, dt)
    u.uSaydam.value = s
    u.uParlak.value = 0.95 * (0.92 + 0.08 * titreme)
    uHale.uI.value = f.boy * titreme
    uHale.uSaydam.value = s
    if (isikRef) isikRef.current[index] = f.boy * titreme
    // sert harekette küçük duman tutamı (bekleme süresiyle seyrek)
    f.bekleme -= dt
    if (f.hiz > 1.1 && f.bekleme <= 0 && s > 0.5) { f.tutamYas = 0; f.bekleme = 3.5 }
    f.tutamYas += dt / 2.2
    uTutam.uYas.value = f.tutamYas
    uTutam.uEgim.value = f.egim * 0.6
    uTutam.uSaydam.value = s
    if (tutamRef.current) tutamRef.current.visible = f.tutamYas < 1
  })
  return (
    <group ref={kok} position={[x, y, 0.0006]}>
      <mesh position={[0, alevH * 0.32, -0.0001]} renderOrder={21}>
        <planeGeometry args={[alevH * 1.1, alevH * 1.1]} />
        <shaderMaterial vertexShader={vsDuz} fragmentShader={fsHale} uniforms={uHale} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh renderOrder={22}>
        <planeGeometry args={[alevW, alevH, 1, 16]} onUpdate={(geo) => geo.translate(0, alevH / 2, 0)} />
        <shaderMaterial vertexShader={vsAlev} fragmentShader={fsAlev} uniforms={u} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={tutamRef} position={[0, alevH * 0.5 + h * 0.22, 0]} renderOrder={23} visible={false}>
        <planeGeometry args={[h * 0.22, h * 0.5]} />
        <shaderMaterial vertexShader={vsDuz} fragmentShader={fsTutam} uniforms={uTutam} transparent depthWrite={false} depthTest={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

export default function KonseptKare({ id, alev, aktif = false, genislik = 0.34, saydam = 1 }) {
  const sonuk = SONUK.includes(id)
  const [kare, siluet] = useLoader(THREE.TextureLoader, [`/konsept/${id}${sonuk ? '_s' : ''}.jpg`, KARE.siluet])
  kare.colorSpace = THREE.SRGBColorSpace
  kare.anisotropy = 8
  const merkezler = alev ?? KARE.alevler
  const fitiller = useMemo(() => merkezler.map(([u, v]) => [u, v - KARE.fitilFark]), [merkezler])
  const isik = useRef([1, 1])
  const g = genislik, h = genislik / KARE.oran
  const u = useMemo(() => ({
    uKare: { value: kare }, uSiluet: { value: siluet }, uOran: { value: KARE.oran }, uSaydam: { value: saydam },
    uF0: { value: new THREE.Vector2(...fitiller[0]) }, uF1: { value: new THREE.Vector2(...fitiller[1]) },
    uI0: { value: 0 }, uI1: { value: 0 },
  }), [kare, siluet, fitiller])
  useFrame((_, dt) => {
    u.uKare.value = kare
    u.uSaydam.value = THREE.MathUtils.damp(u.uSaydam.value, saydam, 5, dt)
    u.uI0.value = sonuk ? isik.current[0] : 0
    u.uI1.value = sonuk ? isik.current[1] : 0
  })
  return (
    <group>
      <mesh renderOrder={20}>
        <planeGeometry args={[g, h]} />
        <shaderMaterial vertexShader={vsDuz} fragmentShader={fsKare} uniforms={u} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {sonuk && fitiller.map((f, i) => (
        <Alev key={i} index={i} fitil={f} g={g} h={h} aktif={aktif} saydam={saydam} cevir={i === 1} faz={i * 2.3 + f[0] * 7} isikRef={isik} />
      ))}
    </group>
  )
}
