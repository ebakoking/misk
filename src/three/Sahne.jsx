import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { useStudio, kaseOlcusu } from '../store'
import { KONSEPTLER, KOKULAR, KASE_RENKLERI } from '../data'
import GercekKase from './GercekKase'
import UrunVideo from './UrunVideo'
import { GERCEK, RENKLI } from '../gercek_kareler'
import { onYukle } from './UrunVideo'
import MumFigur from './MumFigur'
import Yerlesim from './Yerlesim'
import Vitrin from './Vitrin'
import IpekArkaPlan from './IpekArkaPlan'
import Parcaciklar from './Parcaciklar'
import NotKarti from './NotKarti'
import { YATAK_Y } from './varliklar'

// kendi tasarımın renk kaseleri de baştan yüklenir
onYukle(RENKLI.map((r) => `/kase/${r}_g.jpg`))

// adım başına kamera: [konum, bakış]
const KAMERA = {
  konsept: [[0, 0.3, 0.6], [0, 0.025, 0]],
  // fotoğraf kase hep kameraya döner: mesafe = boyut. Kase ekrana tam sığar, figür adımında biraz daha yakın
  kase: [[0.0, 0.16, 0.5], [0, 0.03, 0]],
  figur: [[0.0, 0.13, 0.43], [0, 0.03, 0]],
  koku: [[0.0, 0.16, 0.5], [0, 0.03, 0]],
  not: [[0.0, 0.18, 0.56], [0.0, 0.03, 0]],
  sepet: [[0.0, 0.16, 0.48], [0.0, 0.035, 0]],
}

// not adımında kase sola çekilip biraz küçülür, kart sağında durur: üst üste binmez, denge kurulur
// gizle: son adımda (kutulu hâl) kase ve figürleri tamamen sahneden çekilir; kutunun arkasında hiçbir şey kıpırdamaz
// Not adımında kase + kart ikilisi ekranda gerçekten görünen genişliğe sığdırılır (her telefon ve pencere boyunda)
const notSigdir = { f: 1 }
function sigdirmaHesapla(camera, size) {
  const dar = size.width / size.height < 1
  const uzaklik = camera.position.length()
  const gorunenEn = 2 * uzaklik * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect
  // panelsiz kalan alan: telefonda tüm genişlik, masaüstünde panelin sağı
  const bos = dar ? gorunenEn * 0.9 : gorunenEn * 0.6
  const icerik = dar ? 0.38 : 0.31
  return THREE.MathUtils.clamp(bos / icerik, 0.45, 1)
}

function NotDengesi({ not, gizle = false, mobilGizle = false, children }) {
  const ref = useRef()
  const { size } = useThree()
  useFrame(({ camera }, dt) => {
    const g = ref.current
    if (!g) return
    const dar = size.width / size.height < 1
    const f = (notSigdir.f = THREE.MathUtils.damp(notSigdir.f, sigdirmaHesapla(camera, size), 4, dt))
    const hx = not ? (dar ? -0.09 : -0.05) * f : 0
    const hy = not ? (dar ? 0.012 : 0.03) : 0.03
    const gizli = gizle || mobilGizle // figür adımında her ekranda üstten bakış tahtası kullanılır
    const hs = gizli ? 0.0001 : not ? (dar ? 0.95 : 0.8) * f : 1
    g.position.x = THREE.MathUtils.damp(g.position.x, hx, 3, dt)
    g.position.y = THREE.MathUtils.damp(g.position.y, hy, 3, dt)
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, hs, gizli ? 6 : 3, dt))
    g.visible = g.scale.x > 0.02
  })
  return <group ref={ref} position={[0, 0.03, 0]}>{children}</group>
}
function NotKartiYeri({ gorunur }) {
  const { size } = useThree()
  const ref = useRef()
  const dar = size.width / size.height < 1
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const f = notSigdir.f
    g.position.set((dar ? 0.088 : 0.095) * f, dar ? -0.075 : -0.012, dar ? 0.02 : 0.03)
    g.scale.setScalar(f)
  })
  return <group ref={ref}><NotKarti gorunur={gorunur} buyuk olcek={dar ? 1.7 : 1.12} /></group>
}

function KameraSurucu() {
  const adim = useStudio((s) => s.adim)
  const adet = useStudio((s) => s.kaseAdet)
  const { camera, size, pointer } = useThree()
  const bak = useRef(new THREE.Vector3(0, 0.1, 0))
  const hk = useMemo(() => new THREE.Vector3(), [])
  const hb = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    const [p, t] = KAMERA[adim] ?? KAMERA.kase
    const dar = size.width / size.height < 1
    const buyuk = adim === 'konsept' ? 1 : kaseOlcusu(adet).a / 0.1
    const uzak = (dar ? (adim === 'konsept' ? 1.7 : adim === 'figur' ? 2.25 : 2.3) : 1) * (0.85 + 0.15 * buyuk) * (adim === 'konsept' ? 1 : buyuk ** 0.6)
    hk.set(p[0] * uzak, p[1] * uzak, p[2] * uzak)
    hb.set(...t)
    // yan panel varken kaseyi boş tarafa kaydır
    const yan = { kase: -1, figur: -1, koku: 1, not: -1, sepet: -1 }[adim] ?? 0
    if (!dar && yan) {
      const kay = 0.068 * buyuk
      hk.x += yan * kay
      hb.x += yan * kay
    }
    // mobilde panel ekranın alt yarısında: kaseyi üst yarıya al
    // figür adımında panel daha uzun: kase ekranın üst kısmına, tamamı görünür
    if (dar && adim === 'figur') { hb.y -= 0.118 * buyuk }
    else if (dar && adim === 'not') { hb.y -= 0.125 * buyuk; hk.multiplyScalar(1.25) }
    else if (dar && adim === 'sepet') { hb.y -= 0.085 * buyuk; hk.multiplyScalar(1.25); hb.x = 0.07; hk.x = 0.07 }
    else if (dar && adim === 'koku') { hb.y -= 0.125 * buyuk; hk.multiplyScalar(1.12) } // koku panelinin üstünde kalsın
    else if (dar && adim !== 'konsept') { hb.y -= 0.085 * buyuk }
    // hafif fare paralaksı (figür adımında kapalı: yerleştirme sabit kalsın)
    if (adim !== 'figur') {
      hk.x += pointer.x * 0.02
      hk.y += pointer.y * 0.01
    }
    camera.position.x = THREE.MathUtils.damp(camera.position.x, hk.x, 2.6, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, hk.y, 2.6, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, hk.z, 2.6, dt)
    bak.current.lerp(hb, 1 - Math.exp(-dt * 2.6))
    camera.lookAt(bak.current)
  })
  return null
}

function MumIsigi({ renk }) {
  const ref = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const tit = Math.sin(t * 7.1) * 0.05 + Math.sin(t * 13.7 + 1.3) * 0.035 + Math.sin(t * 23.3) * 0.02
    if (ref.current) ref.current.intensity = 0.14 * (1 + tit)
  })
  return <pointLight ref={ref} position={[-0.18, 0.14, 0.14]} color={renk} intensity={0.22} distance={1.4} decay={2} />
}

// kaseyi adımına göre döndür (figür adımında düz)
function KaseDonen({ children }) {
  const adim = useStudio((s) => s.adim)
  const ref = useRef()
  useFrame((_, dt) => {
    if (!ref.current) return
    const capraz = adim === 'kase' || adim === 'sepet' || adim === 'not'
    if (capraz) {
      ref.current.rotation.y = THREE.MathUtils.damp(ref.current.rotation.y, -0.55 + Math.sin(performance.now() / 3200) * 0.18, 2, dt)
    } else {
      // en yakın tam tura dön
      const r = ref.current.rotation.y
      const hedef = Math.round(r / (Math.PI * 2)) * Math.PI * 2 + (adim === 'koku' ? -0.35 : 0)
      ref.current.rotation.y = THREE.MathUtils.damp(r, hedef, 3, dt)
    }
  })
  return <group ref={ref}>{children}</group>
}

function KokuDumani({ gorunur, renk }) {
  return gorunur ? (
    <Parcaciklar tur="buhar" renk={renk} adet={55} kutu={[0.1, 0.2, 0.04]} merkez={[0, 0.13, 0]} />
  ) : null
}

// Telefonda kase, üst menünün altı ile adım panelinin üstü arasındaki boş alana tam sığar.
// Panel büyürse (koku hikâyesi açılınca gibi) kase kendiliğinden küçülüp yukarı kayar; hiçbir zaman panelin altında kalmaz.
const CERCEVE_ADIMLAR = ['kase', 'koku', 'not']
const _v = new THREE.Vector3()
function MobilCerceve({ adim }) {
  const { camera, size, scene } = useThree()
  const d = useRef({ s: 1, x: 0, y: 0, bant: null, sayac: 0 })
  useEffect(() => () => { camera.clearViewOffset(); camera.updateProjectionMatrix() }, [camera])
  useFrame((_, dt) => {
    const dar = size.width / size.height < 1
    const o = d.current
    const etkin = dar && CERCEVE_ADIMLAR.includes(adim)
    // boş alanı her 10 karede bir ölç (düzen ölçümü pahalı)
    if (etkin && (o.sayac++ % 6 === 0 || !o.bant)) {
      const sec = document.getElementById(`b-${adim}`)
      const panel = sec?.querySelector('.panel')
      const ust = document.querySelector('header.ust')
      if (sec && panel) {
        const sabit = document.documentElement.classList.contains('not-odak')
        const pTop = sabit ? panel.getBoundingClientRect().top : panel.getBoundingClientRect().top - sec.getBoundingClientRect().top // bölüm içindeki yeri (kaydırmadan bağımsız)
        const hAlt = ust ? ust.getBoundingClientRect().bottom : 100
        o.bant = [hAlt + 6, Math.min(pTop, size.height) - 8]
      }
    }
    const obj = scene.getObjectByName('urunKare')
    let hs = 1, hx = 0, hy = 0
    if (etkin && o.bant && obj) {
      camera.clearViewOffset(); camera.updateProjectionMatrix()
      // ekrandaki kutu: kase (karenin dolu kısmı) + not adımında kart; ikisi birlikte ortalanır
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
      const ekle = (o3, noktalar) => {
        o3.updateWorldMatrix(true, false)
        for (const [lx, ly] of noktalar) {
          _v.set(lx, ly, 0).applyMatrix4(o3.matrixWorld).project(camera)
          const px = (_v.x * 0.5 + 0.5) * size.width, py = (-_v.y * 0.5 + 0.5) * size.height
          x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py)
        }
      }
      ekle(obj, [[-0.44, -0.31], [0.44, -0.31], [-0.44, 0.31], [0.44, 0.31]])
      const kart = adim === 'not' ? scene.getObjectByName('notKarti') : null
      if (kart && kart.visible && kart.parent?.visible !== false) {
        const wp = kart.getWorldScale(_v.clone())
        if (wp.x > 0.05) ekle(kart, [[-0.045, -0.063], [0.045, -0.063], [-0.045, 0.063], [0.045, 0.063]])
      }
      const [b0, b1] = o.bant
      const bantH = Math.max(60, b1 - b0)
      hs = Math.min(1.15, (bantH * 0.9) / (y1 - y0), (size.width * 0.94) / (x1 - x0))
      hx = (x0 + x1) / 2 - size.width / (2 * hs)
      hy = (y0 + y1) / 2 - (b0 + b1) / 2 / hs
    }
    const k = 1 - Math.exp(-dt * 6)
    o.s += (hs - o.s) * k; o.x += (hx - o.x) * k; o.y += (hy - o.y) * k
    if (!etkin && Math.abs(o.s - 1) < 0.002 && Math.abs(o.y) < 0.5 && Math.abs(o.x) < 0.5) { if (camera.view?.enabled) { camera.clearViewOffset(); camera.updateProjectionMatrix() } return }
    camera.setViewOffset(size.width, size.height, o.x, o.y, size.width / o.s, size.height / o.s)
    camera.updateProjectionMatrix()
  })
  return null
}

export default function Sahne() {
  const s = useStudio()
  const k = KONSEPTLER[s.konsept]
  const konseptte = s.adim === 'konsept'
  const renkId = KASE_RENKLERI.find((r) => r.r === s.kaseRengi)?.id
  // her adımda aynı gerçek fotoğraf kase (Special: konseptin kasesi, kendi tasarım: seçilen renk + kullanıcının figürleri)
  const fotoKase = !konseptte
  const kareYolu = s.mod === 'special' && GERCEK.includes(k.id) ? `/konsept/${k.id}_g.jpg`
    : RENKLI.includes(renkId) ? `/kase/${renkId}_g.jpg` : null
  const koku = KOKULAR.find((x) => x.id === s.koku)
  const yatakRengi = '#f3e2c8'

  return (
    <>
      <ambientLight intensity={0.08} color={konseptte ? k.tema.isik : "#fff3e6"} />
      <MumIsigi renk="#ffb070" />
      <MobilCerceve adim={s.adim} />
      <directionalLight
        position={[0.2, 0.55, 0.25]}
        intensity={1.0}
        color="#fff4ea"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-0.3}
        shadow-camera-right={0.3}
        shadow-camera-top={0.45}
        shadow-camera-bottom={-0.3}
        shadow-camera-near={0.05}
        shadow-camera-far={1.6}
        shadow-bias={-0.0003}
        shadow-normalBias={0.001}
      />
      <spotLight position={[0.25, 0.35, -0.4]} angle={0.6} penumbra={1} intensity={konseptte ? 0.6 : 0.25} color={k.tema.isik} distance={2.2} />

      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#1a0d0e']} />
        <Lightformer form="rect" intensity={1.3} color="#fff4ea" position={[-2, 2, 2]} scale={[3, 2, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[2, 3, -1]} scale={[2, 3, 1]} />
        <Lightformer form="ring" intensity={0.3} color="#ffb47a" position={[-1.5, 0.6, 1]} scale={0.8} />
        <Lightformer form="rect" intensity={0.25} color="#ffd9b8" position={[0, 1, -3]} scale={[4, 1, 1]} />
      </Environment>

      <IpekArkaPlan />
      <Vitrin gorunur={konseptte} />

      {/* gerçek fotoğraf kase: Special'da tüm adımlarda konseptin kasesi, kendi tasarımda renk adımında seçilen renk */}
      {fotoKase && (
        <NotDengesi not={s.adim === 'not'} gizle={s.adim === 'sepet'} mobilGizle={s.adim === 'figur' && s.mod !== 'special'}>
          <UrunVideo ad="urunKare" key={kareYolu ?? 'sonuk'} kare={kareYolu} yanik={s.adim !== 'figur'} parlak={s.adim === 'not' || s.adim === 'sepet'} saydam={s.adim === 'sepet' ? 0 : 1}
            figurler={s.mod !== 'special'} etkilesim={s.adim === 'figur' && s.mod !== 'special'} />
        </NotDengesi>
      )}

      <KaseDonen>
        {!konseptte && !fotoKase && (
          <GercekKase renk={s.kaseRengi} yatakRengi={yatakRengi} yanik={s.adim !== 'figur'}>
            <Yerlesim etkilesim={s.adim === 'figur'} />
          </GercekKase>
        )}
        <KokuDumani gorunur={s.adim === 'koku' && !!koku && koku.id !== 'kokusuz'} renk={koku?.renk ?? '#ffffff'} />
      </KaseDonen>

      <NotKartiYeri gorunur={s.adim === 'not'} />

      {!konseptte && !fotoKase && <ContactShadows position={[0, 0.0003, 0]} opacity={0.7} scale={0.9} blur={2.4} far={0.12} resolution={1024} color="#000000" />}
      {s.adim !== 'sepet' && <Parcaciklar tur={k.tema.parcacik} renk={k.tema.pr} />}
      {/* özet: kasenin çevresinde altın kıvılcımlar (satın alma sevinci) */}
      <KameraSurucu />
      {/* alevin gerçek parlaması: yalnız çok parlak pikseller */}
      <EffectComposer multisampling={4} disableNormalPass>
        <Bloom mipmapBlur intensity={0.3} luminanceThreshold={0.99} luminanceSmoothing={0.05} radius={0.35} />
      </EffectComposer>
    </>
  )
}
