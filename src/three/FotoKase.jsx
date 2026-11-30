import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'

// Gerçek çekim kase: Higgsfield ana görüntüsü (siyah zemin). Siyah zemin parlaklıktan anahtarlanır,
// kase gövdesi maske ile konseptin rengine boyanır, figür fotoğrafları mum yüzeyindeki yuvalara konur.
// Orta kasede video (yanan alev + duman), yandakilerde aynı karenin durağan hali kullanılır.

export const ANA = {
  video: '/video/ana.mp4',
  kare: '/ana/ana.jpg',
  maske: '/ana/govde_maske.png', // beyaz = boyanacak kase gövdesi
  oran: 16 / 9,
  // mum yüzeyindeki figür yuvaları (görsel koordinatı 0..1, sol-alt kökenli) ve ölçek
  // kare 1000x566 ölçeğinde ölçülen yuvalar (fitillerden uzak, mum yüzeyinde)
  yuvalar: [[255, 322], [392, 372], [562, 320], [722, 258], [655, 148]].map(([x, y]) => ({
    x: x / 1000, y: 1 - y / 566, s: 0.12 + 0.055 * (y / 566),
  })),
}

const vs = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const fs = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex, uMaske;
uniform vec3 uRenk; uniform float uRenkGuc, uSaydam;
void main(){
  vec3 c = texture2D(uTex, vUv).rgb;
  float lum = dot(c, vec3(.299, .587, .114));
  float m = texture2D(uMaske, vUv).r;
  // kase gövdesi: parlaklığı koruyarak renge boya (fildişi kase -> seçilen renk)
  float l = lum / .78;
  vec3 boya = uRenk * mix(.35, 1.25, clamp(l, 0., 1.4));
  c = mix(c, boya, m * uRenkGuc);
  // siyah zemini sil: duman yarı saydam, kase tam opak
  // kase/mum tam opak; maske dışındaki ince duman yumuşak ve beyazımsı
  float a = smoothstep(.05, .16, lum);
  float duman = (1. - step(.5, m)) * (1. - smoothstep(.2, .5, lum));
  a = mix(a, smoothstep(.03, .35, lum) * .8, duman * step(lum, .3));
  c = mix(c, vec3(.92, .9, .87) * (.6 + lum), duman * .7);
  a = max(a, m);
  c = c / max(a, .5);
  gl_FragColor = vec4(c, a * uSaydam);
}`

function kaynakVideo(src) {
  const v = document.createElement('video')
  v.src = src; v.loop = true; v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous'
  v.play().catch(() => {})
  const t = new THREE.VideoTexture(v)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
let paylasilanVideo = null

export default function FotoKase({ renk = '#e9e1d3', figurler = [], video = false, genislik = 0.42, saydam = 1 }) {
  const kare = useLoader(THREE.TextureLoader, ANA.kare)
  const maske = useLoader(THREE.TextureLoader, ANA.maske)
  kare.colorSpace = THREE.SRGBColorSpace
  const [vid, setVid] = useState(null)
  useEffect(() => {
    if (!video) return
    if (!paylasilanVideo) paylasilanVideo = kaynakVideo(ANA.video)
    const v = paylasilanVideo.image
    const hazir = () => setVid(paylasilanVideo)
    if (v.readyState >= 2) hazir(); else v.addEventListener('loadeddata', hazir, { once: true })
  }, [video])
  const u = useMemo(() => ({
    uTex: { value: kare }, uMaske: { value: maske }, uRenk: { value: new THREE.Color(renk) },
    uRenkGuc: { value: 1 }, uSaydam: { value: saydam },
  }), [kare, maske])
  const hedef = useMemo(() => new THREE.Color(), [])
  useFrame((_, dt) => {
    u.uTex.value = video && vid ? vid : kare
    u.uRenk.value.lerp(hedef.set(renk), 1 - Math.exp(-dt * 5))
    u.uSaydam.value = THREE.MathUtils.damp(u.uSaydam.value, saydam, 5, dt)
  })
  const g = genislik, h = genislik / ANA.oran
  return (
    <group>
      <mesh renderOrder={20}>
        <planeGeometry args={[g, h]} />
        <shaderMaterial vertexShader={vs} fragmentShader={fs} uniforms={u} transparent depthWrite={false} />
      </mesh>
      {figurler.slice(0, ANA.yuvalar.length).map((f, i) => (
        <FigurFoto key={`${f.id}-${i}`} id={f.id} yuva={ANA.yuvalar[i]} g={g} h={h} saydam={saydam} />
      ))}
      {figurler.slice(0, ANA.yuvalar.length).map((f, i) => (
        <FigurGolge key={`g${i}`} yuva={ANA.yuvalar[i]} g={g} h={h} />
      ))}
    </group>
  )
}

// figürün mum üzerindeki yumuşak temas gölgesi
function FigurGolge({ yuva, g, h }) {
  const boy = yuva.s * h
  return (
    <mesh position={[(yuva.x - 0.5) * g, (yuva.y - 0.5) * h + boy * 0.02, 0.0005]} renderOrder={20}>
      <planeGeometry args={[boy * 0.95, boy * 0.3]} />
      <shaderMaterial transparent depthWrite={false}
        vertexShader="varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }"
        fragmentShader="varying vec2 vUv; void main(){ float d=length((vUv-.5)*2.); gl_FragColor=vec4(.18,.1,.04, smoothstep(1.,.2,d)*.38); }" />
    </mesh>
  )
}

// figür fotoğrafı (şeffaf PNG): yuvaya tabanından oturur
function FigurFoto({ id, yuva, g, h, saydam }) {
  const tex = useLoader(THREE.TextureLoader, `/figur_foto/${id}.png`)
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = useRef()
  useFrame((_, dt) => { if (mat.current) mat.current.opacity = THREE.MathUtils.damp(mat.current.opacity, saydam, 5, dt) })
  const boy = yuva.s * h
  const x = (yuva.x - 0.5) * g, y = (yuva.y - 0.5) * h + boy / 2 - boy * 0.08
  return (
    <mesh position={[x, y, 0.001]} renderOrder={21 + Math.round((1 - yuva.y) * 10)}>
      <planeGeometry args={[boy, boy]} />
      <meshBasicMaterial ref={mat} map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
