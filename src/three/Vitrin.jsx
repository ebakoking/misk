import { useMemo, useRef, useEffect, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useStudio } from '../store'
import { KONSEPTLER, KASE_RENKLERI, editorTasarimi } from '../data'
import UrunVideo, { onYukle } from './UrunVideo'
import { GERCEK } from '../gercek_kareler'

// Higgsfield'da üretilmiş konsept kareleri (public/konsept/<id>.jpg); olmayanlar boş ana kaseyi gösterir

// fotoğrafı olan figürler (Higgsfield, şeffaf): yalnız bunlar gerçek çekim kasede gösterilir
export const FOTO_FIGURLER = ['gul', 'ay', 'yildiz', 'kalp', 'cam_agaci']

const ARALIK = 0.3
const n = KONSEPTLER.length
const sar = (d) => ((d + n / 2) % n + n) % n - n / 2
const ad0 = (i, kayma) => Math.abs(sar(i - kayma.current))

// Misk Candle Special: havada süzülen gerçek Aurelia 02 kaseler (STL'den birebir), konseptin renginde.
// Gerçek 3D olduğu için seçimde kase gerçekten döner: geçişte yarım tura yakın döner, gidiş yönüne yatar,
// merkeze varınca canlanır; merkezdeki kase fareyi izler. Alev kaseyle birlikte sallanır.
const EGIM = 0.3 // kaseyi kameraya doğru eğ: ~3/4 üstten bakış

function SpecialKase({ k, i, kayma, onSec }) {
  const grup = useRef()
  const don = useRef()
  const golge = useRef()
  const renk = KASE_RENKLERI.find((x) => x.id === k.kaseRengi)?.r ?? '#e9e1d3'
  const faz = useMemo(() => i * 1.7, [i])
  const [gorunur, setGorunur] = useState(false)
  const [merkez, setMerkez] = useState(false)
  const [yerlesti, setYerlesti] = useState(false)
  const { size } = useThree()
  const hal = useRef({ merkezSure: 0, onceD: null, hiz: 0, yatis: 0, yatisH: 0, don: 0, donH: 0, pop: 0, popH: 0, merkezOnce: false })
  useFrame(({ clock, pointer }, dt0) => {
    if (!grup.current) return
    const dt = Math.min(dt0, 1 / 20)
    const d = sar(i - kayma.current)
    const ad = Math.abs(d)
    const t = clock.elapsedTime
    const h = hal.current
    const vd = h.onceD === null || dt === 0 ? 0 : sar(d - h.onceD) / dt
    h.onceD = d
    h.hiz = THREE.MathUtils.damp(h.hiz, vd, 12, dt)
    const gor = ad < 2.6
    if (gor !== gorunur) setGorunur(gor)
    grup.current.visible = gor
    grup.current.position.set(
      Math.sign(d) * Math.pow(ad, 0.85) * (size.width / size.height < 1 ? 0.165 : ARALIK),
      0.0 + Math.sin(t * 0.9 + faz) * 0.005 - ad * 0.016 + Math.min(Math.abs(h.hiz) * 0.006, 0.02),
      -ad * 0.17 - Math.min(Math.abs(h.hiz) * 0.01, 0.03),
    )
    // geçiş: gidiş yönüne yatış + dönüş, yay fiziğiyle taşıp toparlanır
    const yatisHedef = THREE.MathUtils.clamp(-h.hiz * 0.05, -0.12, 0.12)
    h.yatisH += ((yatisHedef - h.yatis) * 14 - h.yatisH * 7.5) * dt; h.yatis += h.yatisH * dt
    const donHedef = THREE.MathUtils.clamp(h.hiz * 0.22, -0.45, 0.45)
    h.donH += ((donHedef - h.don) * 10 - h.donH * 6.3) * dt; h.don += h.donH * dt
    const mz = ad < 0.5
    if (mz && !h.merkezOnce) h.popH += 0.9
    h.merkezOnce = mz
    h.popH += (-h.pop * 70 - h.popH * 8) * dt; h.pop += h.popH * dt
    // telefonda ortadaki kase biraz küçülür, öncekiyle sonraki kenarlardan görünür
    const dar = size.width / size.height < 1
    const s = THREE.MathUtils.lerp(dar ? 0.8 : 1, dar ? 0.5 : 0.62, Math.min(ad, 1.5) / 1.5) * (1 + h.pop * 0.07)
    grup.current.scale.setScalar(s)
    if (don.current) {
      const yakin = Math.max(0, 1 - ad)
      // 3/4 duruş: yavaş salınım, yandakiler merkeze döner, merkezdeki fareyi izler
      don.current.rotation.set(
        EGIM + Math.sin(t * 0.21 + faz * 1.3) * 0.03 - pointer.y * 0.06 * yakin,
        -0.42 + t * 0.16 + faz - d * 0.35 + h.don + pointer.x * 0.15 * yakin,
        h.yatis + Math.sin(t * 0.17 + faz) * 0.015,
        'XYZ',
      )
    }
    if (mz !== merkez) setMerkez(mz)
    // kase ortaya tam oturunca alevler yavaşça tutuşur
    const yer = ad < 0.16 && Math.abs(h.hiz) < 1.4 // kase ortaya yaklaşırken mumlar tutuşmaya başlar (bekletmez)
    if (yer !== yerlesti) {
      setYerlesti(yer)
      // ortadaki kase: geçişte sahne kararır, alevler tutuşunca aydınlanır (Bolumler'deki ışık perdesi dinler)
      if (merkez) window.dispatchEvent(new CustomEvent('misk-mum', { detail: yer }))
    }
    if (golge.current) golge.current.material.opacity = THREE.MathUtils.damp(golge.current.material.opacity, ad < 0.5 ? 0.5 : 0.25, 4, dt)
  })
  return (
    <group ref={grup}>
      {/* altta yumuşak ışık halesi: havada asılı hissi */}
      <mesh ref={golge} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[0.42, 0.24]} />
        <shaderMaterial
          transparent depthWrite={false} blending={THREE.AdditiveBlending}
          uniforms={{ uRenk: { value: new THREE.Color(k.tema.c) }, opacity: { value: 0.3 } }}
          vertexShader="varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }"
          fragmentShader="uniform vec3 uRenk; uniform float opacity; varying vec2 vUv; void main(){ float d=length((vUv-.5)*2.); float a=smoothstep(1.,0.,d); gl_FragColor=vec4(uRenk, a*a*opacity*.6); }"
        />
      </mesh>
      {/* aynı gerçek kase: yanlardaki alevsiz fotoğraf, ortaya oturunca yanan filme dönüşür */}
      <group ref={don} onClick={(e) => { e.stopPropagation(); onSec(i) }}>
        <UrunVideo yanik={yerlesti} saydam={merkez ? 1 : 0.9} faz={faz} kare={GERCEK.includes(k.id) ? `/konsept/${k.id}_g.jpg` : null} />
      </group>
    </group>
  )
}

function MerkezIsik({ ton }) {
  const l = useRef()
  const c = useMemo(() => new THREE.Color(), [])
  useFrame(({ clock }, dt) => {
    if (!l.current) return
    const t = clock.elapsedTime
    l.current.intensity = 0.004 * (1 + Math.sin(t * 8.3) * 0.08 + Math.sin(t * 17.1) * 0.05 + Math.sin(t * 29.7) * 0.03)
    l.current.color.lerp(c.set(ton).lerp(new THREE.Color('#ffae5c'), 0.6), 1 - Math.exp(-dt * 3))
  })
  return <pointLight ref={l} position={[0, 0.05, 0.03]} intensity={0.004} distance={0.5} decay={2} />
}

// bütün koleksiyon kareleri baştan yüklenir: kaydırırken yükleme/takılma yok
onYukle(KONSEPTLER.filter((k) => GERCEK.includes(k.id)).map((k) => `/konsept/${k.id}_g.jpg`))

export default function Vitrin({ gorunur }) {
  const konsept = useStudio((s) => s.konsept)
  const setKonsept = useStudio((s) => s.setKonsept)
  const kayma = useRef(konsept)
  const surukle = useRef(null)
  const kok = useRef()
  const { gl, size } = useThree()

  useEffect(() => {
    const el = gl.domElement
    const asagi = (e) => {
      if (!gorunur) return
      surukle.current = { x: e.clientX, bas: useStudio.getState().konsept, oynadi: false, kayma: 0 }
    }
    const hareket = (e) => {
      if (!surukle.current) return
      const dx = e.clientX - surukle.current.x
      if (Math.abs(dx) > 6) surukle.current.oynadi = true
      // parmağı takip eder ama bir koleksiyondan fazlasına kaymaz: tane tane, hissederek geçiş
      surukle.current.kayma = THREE.MathUtils.clamp(-dx / (size.width * 0.45), -1, 1)
    }
    const yukari = () => {
      if (!surukle.current) return
      const d = surukle.current
      surukle.current = null
      // kısa bir kaydırma da bir sonrakine geçer; her seferinde yalnız bir adım
      if (d.oynadi && Math.abs(d.kayma) > 0.18) setKonsept(d.bas + Math.sign(d.kayma))
    }
    const tus = (e) => {
      if (!gorunur) return
      if (e.key === 'ArrowRight') setKonsept(useStudio.getState().konsept + 1)
      if (e.key === 'ArrowLeft') setKonsept(useStudio.getState().konsept - 1)
    }
    el.addEventListener('pointerdown', asagi)
    window.addEventListener('pointermove', hareket)
    window.addEventListener('pointerup', yukari)
    window.addEventListener('pointercancel', yukari)
    window.addEventListener('keydown', tus)
    return () => {
      el.removeEventListener('pointerdown', asagi)
      window.removeEventListener('pointermove', hareket)
      window.removeEventListener('pointerup', yukari)
      window.removeEventListener('pointercancel', yukari)
      window.removeEventListener('keydown', tus)
    }
  }, [gl, size.width, gorunur, setKonsept])

  useFrame((_, dt) => {
    const hedef = konsept + (surukle.current ? surukle.current.kayma : 0)
    kayma.current += sar(hedef - kayma.current) * (1 - Math.exp(-dt * (surukle.current ? 9 : 1.7)))
    if (kok.current) {
      const y = gorunur ? 0 : 0.5
      kok.current.position.y = THREE.MathUtils.damp(kok.current.position.y, y, 3.5, dt)
      kok.current.visible = kok.current.position.y < 0.45
    }
  })

  return (
    <group ref={kok}>
      <MerkezIsik ton={KONSEPTLER[konsept].tema.c} />
      <group position={[0, size.width / size.height < 1 ? 0.04 : 0, 0]}>
        {KONSEPTLER.map((k, i) => (
          <SpecialKase key={k.id} k={k} i={i} kayma={kayma} onSec={setKonsept} />
        ))}
      </group>
    </group>
  )
}
