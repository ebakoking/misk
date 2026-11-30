import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { YATAK_Y, fitilKonumlari } from './varliklar'
import { yol } from '../yol'

// Gerçek alev: Higgsfield'da üretilmiş siyah zeminli alev videosu, billboard üzerinde ışık olarak toplanır.
// Video yoksa (yüklenemezse) shader alev yedek olarak çizilir.
const videolar = {}
function videoDokusu(ad) {
  if (videolar[ad] !== undefined) return videolar[ad]
  const v = document.createElement('video')
  v.src = yol(`/video/${ad}.mp4`)
  v.loop = true; v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'auto'
  const t = new THREE.VideoTexture(v)
  t.colorSpace = THREE.SRGBColorSpace
  videolar[ad] = null
  v.addEventListener('loadeddata', () => { videolar[ad] = t; v.play().catch(() => {}) }, { once: true })
  v.addEventListener('error', () => { videolar[ad] = null }, { once: true })
  v.load()
  return null
}
const videoFs = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uVid; uniform vec3 uTon; uniform float uParlak, uAyna, uTonGuc, uKirp;
void main(){
  vec2 uv = vUv; if (uAyna > .5) uv.x = 1. - uv.x;
  uv = (uv - .5) * uKirp + .5;
  vec3 c = texture2D(uVid, uv).rgb;
  // siyahı tamamen sil, kenarları yumuşat
  c = max(c - .035, 0.) / .965;
  float lum = dot(c, vec3(.3, .55, .15));
  vec3 tonlu = mix(c, c * (uTon * 1.4 + .2), uTonGuc * smoothstep(.15, .8, 1. - lum));
  float kenar = smoothstep(0., .12, vUv.x) * smoothstep(1., .88, vUv.x) * smoothstep(0., .015, vUv.y) * smoothstep(1., .9, vUv.y);
  gl_FragColor = vec4(tonlu * uParlak * kenar, 1.);
}`

// Ahşap fitil alevi (yedek, shader): geniş, yassı, çıtırdayan; konseptin rengine hafifçe boyanmış.
const alevVs = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const alevFs = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uT, uTohum, uParlak;
uniform vec3 uTon;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
void main(){
  vec2 p = vUv - vec2(.5, .08);
  float t = uT * 1.0 + uTohum * 10.;
  // titreme: yukarı doğru artan yatay dalga
  p.x += (n(vec2(p.y * 3. - t * 2.2, t)) - .5) * .22 * p.y;
  p.x += sin(t * 9. + p.y * 8.) * .015 * p.y;
  // yassı damla: ahşap fitilde alev enlidir
  float y = p.y / (.86 + .1 * sin(t * 6.3) + .06 * n(vec2(t * 3., 1.)));
  float gen = .30 * pow(max(0., 1. - y), .6) * smoothstep(-.06, .14, y);
  float d = abs(p.x) / max(gen, .001);
  float sekil = smoothstep(1., .55, d) * smoothstep(1.02, .7, y) * step(-.05, y);
  // çekirdek beyaz-sarı, kenar ton rengine, dip mavimsi
  float cekirdek = smoothstep(.55, .0, d) * smoothstep(.75, .15, y);
  vec3 col = mix(uTon, vec3(1., .82, .45), .55);
  col = mix(col, vec3(1., .97, .88), cekirdek);
  col = mix(col, vec3(.35, .45, 1.), smoothstep(.12, -.02, y) * .6);
  float a = sekil * (.75 + .25 * n(vec2(p.y * 6. - t * 4., p.x * 6.)));
  gl_FragColor = vec4(col * uParlak * 1.25, a);
}`
const haleFs = /* glsl */ `
varying vec2 vUv; uniform vec3 uTon; uniform float uParlak;
void main(){ float d = length((vUv - .5) * 2.); float a = pow(smoothstep(1., 0., d), 2.2);
  gl_FragColor = vec4(mix(uTon, vec3(1., .8, .5), .5) * uParlak, a * .38); }`

function VideoAlev({ ton, tohum, olcek = 1 }) {
  const u = useMemo(() => ({
    uVid: { value: null }, uTon: { value: new THREE.Color(ton) }, uParlak: { value: 1 },
    uAyna: { value: tohum % 2 > 1 ? 1 : 0 }, uTonGuc: { value: 0.3 }, uKirp: { value: 1 },
  }), [])
  const hale = useMemo(() => ({ uTon: u.uTon, uParlak: u.uParlak }), [u])
  useFrame(({ clock }, dt) => {
    u.uVid.value = videolar.alev
    u.uTon.value.lerp(new THREE.Color(ton), 1 - Math.exp(-dt * 3))
    u.uParlak.value = 1 + Math.sin(clock.elapsedTime * 11 + tohum * 5) * 0.04
  })
  return (
    <Billboard lockX lockZ>
      <mesh position={[0, 0.0175 * olcek, 0]} renderOrder={10}>
        <planeGeometry args={[0.03 * olcek, 0.036 * olcek]} />
        <shaderMaterial vertexShader={alevVs} fragmentShader={videoFs} uniforms={u} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, 0.008 * olcek, -0.001]} renderOrder={9}>
        <planeGeometry args={[0.07 * olcek, 0.07 * olcek]} />
        <shaderMaterial vertexShader={alevVs} fragmentShader={haleFs} uniforms={hale} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </Billboard>
  )
}

// Gerçek duman videosu: alevlerin üstünde, parlaklığı saydamlık olarak kullanılır
const dumanVidFs = /* glsl */ `
varying vec2 vUv; uniform sampler2D uVid; uniform float uOpak;
void main(){ vec3 c = texture2D(uVid, vUv).rgb; float l = max(max(c.r, c.g), c.b);
  float a = smoothstep(.05, .7, l) * uOpak * smoothstep(0., .25, vUv.y) * smoothstep(1., .6, vUv.y) * smoothstep(0., .2, vUv.x) * smoothstep(1., .8, vUv.x);
  gl_FragColor = vec4(vec3(.92, .89, .85), a); }`
function VideoDuman({ x }) {
  const u = useMemo(() => ({ uVid: { value: null }, uOpak: { value: 0.5 } }), [])
  const hazir = useVideoHazir('duman')
  useFrame(() => { u.uVid.value = videolar.duman })
  if (!hazir) return null
  return (
    <Billboard lockX lockZ position={[x, YATAK_Y + 0.075, 0]}>
      <mesh renderOrder={12}>
        <planeGeometry args={[0.07, 0.125]} />
        <shaderMaterial vertexShader={alevVs} fragmentShader={dumanVidFs} uniforms={u} transparent depthWrite={false} />
      </mesh>
    </Billboard>
  )
}

function useVideoHazir(ad) {
  const [hazir, setHazir] = useState(!!videolar[ad])
  useEffect(() => {
    if (hazir) return
    videoDokusu(ad)
    const id = setInterval(() => { if (videolar[ad]) { setHazir(true); clearInterval(id) } }, 400)
    const bitir = setTimeout(() => clearInterval(id), 20000)
    return () => { clearInterval(id); clearTimeout(bitir) }
  }, [ad, hazir])
  return hazir
}

function Alev(props) {
  return useVideoHazir('alev') ? <VideoAlev {...props} /> : <ShaderAlev {...props} />
}

function ShaderAlev({ ton, tohum, olcek = 1 }) {
  const u = useMemo(() => ({ uT: { value: 0 }, uTohum: { value: tohum }, uParlak: { value: 1 }, uTon: { value: new THREE.Color(ton) } }), [])
  const hale = useMemo(() => ({ uTon: u.uTon, uParlak: u.uParlak }), [u])
  useFrame(({ clock }, dt) => {
    u.uT.value = clock.elapsedTime
    u.uTon.value.lerp(new THREE.Color(ton), 1 - Math.exp(-dt * 3))
    u.uParlak.value = 0.92 + Math.sin(clock.elapsedTime * 13 + tohum * 5) * 0.05 + Math.sin(clock.elapsedTime * 31 + tohum) * 0.03
  })
  return (
    <Billboard lockX lockZ>
      <mesh position={[0, 0.0095 * olcek, 0]} renderOrder={10}>
        <planeGeometry args={[0.024 * olcek, 0.022 * olcek]} />
        <shaderMaterial vertexShader={alevVs} fragmentShader={alevFs} uniforms={u} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, 0.008 * olcek, -0.001]} renderOrder={9}>
        <planeGeometry args={[0.07 * olcek, 0.07 * olcek]} />
        <shaderMaterial vertexShader={alevVs} fragmentShader={haleFs} uniforms={hale} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </Billboard>
  )
}

// Sürekli yükselen, kıvrılan ince duman ve arada uçuşan kıvılcımlar
const dumanVs = /* glsl */ `
uniform float uT; attribute float aTohum; attribute float aTur; varying float vA; varying float vTur;
void main(){
  float omur = aTur > .5 ? 2.2 : 7.0;
  float t = mod(uT * (aTur > .5 ? .9 : .55) + aTohum * omur, omur) / omur; // 0..1 yaşam
  vec3 p = position;
  float yuk = aTur > .5 ? .05 : .2;
  p.y += t * yuk;
  float kivrim = aTur > .5 ? .004 : .018 * t;
  p.x += sin(t * 9. + aTohum * 20. + uT * .6) * kivrim + t * t * .02 * sin(aTohum * 7.);
  p.z += cos(t * 7. + aTohum * 13.) * kivrim * .6;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  vTur = aTur;
  vA = aTur > .5 ? (1. - t) * step(.0, t) : smoothstep(0., .12, t) * (1. - t);
  float boy = aTur > .5 ? 2.2 : (6. + t * 70.);
  gl_PointSize = boy * 0.9 / -mv.z;
}`
const dumanFs = /* glsl */ `
uniform vec3 uDuman; uniform vec3 uKivilcim; varying float vA; varying float vTur;
void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, d);
  if (vTur > .5) gl_FragColor = vec4(uKivilcim * 1.6, a * a * vA);
  else gl_FragColor = vec4(uDuman, a * vA * .16); }`

function Duman({ konumlar, ton }) {
  const geo = useMemo(() => {
    const ADET = 70, KIV = 14
    const toplam = (ADET + KIV) * konumlar.length
    const p = new Float32Array(toplam * 3), t = new Float32Array(toplam), tur = new Float32Array(toplam)
    let k = 0
    konumlar.forEach(([x, z]) => {
      for (let i = 0; i < ADET + KIV; i++, k++) {
        p[k * 3] = x + (Math.random() - 0.5) * 0.003
        p[k * 3 + 1] = YATAK_Y + 0.026
        p[k * 3 + 2] = z
        t[k] = Math.random()
        tur[k] = i >= ADET ? 1 : 0
      }
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    g.setAttribute('aTohum', new THREE.BufferAttribute(t, 1))
    g.setAttribute('aTur', new THREE.BufferAttribute(tur, 1))
    return g
  }, [konumlar])
  const u = useMemo(() => ({ uT: { value: 0 }, uDuman: { value: new THREE.Color('#d9d2c8') }, uKivilcim: { value: new THREE.Color(ton) } }), [])
  useFrame(({ clock }) => {
    u.uT.value = clock.elapsedTime
    u.uKivilcim.value.set(ton).lerp(new THREE.Color('#ffb060'), 0.6)
  })
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={11}>
      <shaderMaterial vertexShader={dumanVs} fragmentShader={dumanFs} uniforms={u} transparent depthWrite={false} />
    </points>
  )
}

const FITIL_BOY = 0.0055 // mumun üstünde kalan kısım (kısa)

function AhsapFitil({ x, z }) {
  return (
    <group position={[x, YATAK_Y, z]}>
      {/* ince, yassı ahşap fitil: açık kraft ağaç rengi, lifli */}
      <mesh castShadow position={[0, FITIL_BOY / 2 - 0.0003, 0]}>
        <boxGeometry args={[0.0125, FITIL_BOY, 0.0006]} />
        <meshStandardMaterial color="#c9a27a" roughness={0.95} />
      </mesh>
      {/* yanmış ince uç */}
      <mesh position={[0, FITIL_BOY - 0.0003, 0]}>
        <boxGeometry args={[0.0123, 0.0009, 0.00065]} />
        <meshStandardMaterial color="#2a1a10" roughness={1} emissive="#ff6a20" emissiveIntensity={0.18} />
      </mesh>
      {/* fitil çevresinde erimiş, parlak mum gölü */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0003, 0]}>
        <circleGeometry args={[0.013, 32]} />
        <meshPhysicalMaterial color="#f6e9d0" roughness={0.06} clearcoat={1} transparent opacity={0.5} />
      </mesh>
    </group>
  )
}

export default function FitilAlev({ a = 0.098, ton = '#ffb46a', isik = true, duman = true }) {
  const konumlar = useMemo(() => fitilKonumlari(a), [a])
  const l = useRef()
  useFrame(({ clock }) => {
    if (!l.current) return
    const t = clock.elapsedTime
    l.current.intensity = 0.16 * (1 + Math.sin(t * 8.3) * 0.08 + Math.sin(t * 17.1) * 0.05 + Math.sin(t * 29.7) * 0.03)
  })
  return (
    <group>
      {konumlar.map(([x, z], i) => (
        <group key={i}>
          <AhsapFitil x={x} z={z} />
          <group position={[x, YATAK_Y + FITIL_BOY - 0.0006, z]}>
            <Alev ton={ton} tohum={i * 3.7 + a * 10} />
          </group>
        </group>
      ))}
      {isik && <pointLight ref={l} position={[0, YATAK_Y + 0.03, 0]} color={new THREE.Color(ton).lerp(new THREE.Color('#ffae5c'), 0.6)} intensity={0.16} distance={0.6} decay={2} />}
      {duman && <Duman konumlar={konumlar} ton={ton} />}
      {duman && konumlar.map(([x], i) => <VideoDuman key={i} x={x} />)}
    </group>
  )
}
