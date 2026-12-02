import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { useProgress } from '@react-three/drei'
import * as THREE from 'three'
import Sahne from './three/Sahne.jsx'
import Bolumler, { SepetCekmecesi, UstCubuk } from './ui/Bolumler.jsx'
import { useSayfaKaydir } from './ui/sayfaKaydir.js'
import { useTemaRenk } from './ui/temaRenk.js'
import { useEffect } from 'react'
import { useStudio } from './store'

function Yukleniyor() {
  const { progress, active } = useProgress()
  return (
    <div className={`yukleniyor ${active ? '' : 'bitti'}`}>
      <span>Kaseler hazırlanıyor</span>
      <i style={{ width: `${progress}%` }} />
    </div>
  )
}

export default function App() {
  useSayfaKaydir()
  useTemaRenk()
  // son adım (kutulu hâl): bütün arayüz beyaz butik temasına geçer
  const adim = useStudio((s) => s.adim)
  useEffect(() => { document.documentElement.classList.toggle('son-adim', adim === 'sepet') }, [adim])
  return (
    <>
      <div className="tuval">
        <Canvas
          shadows
          dpr={[1, typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches ? 1.5 : 1.75]}
          performance={{ min: 0.6 }}
          camera={{ position: [0, 0.24, 0.74], fov: 32, near: 0.01, far: 5 }}
          gl={{ antialias: true, alpha: false, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.92, preserveDrawingBuffer: import.meta.env.DEV }}
          style={{ touchAction: 'pan-y' }}
        >
          <Suspense fallback={null}>
            <Sahne />
          </Suspense>
        </Canvas>
      </div>
      <UstCubuk />
      <Bolumler />
      <SepetCekmecesi />
      <Yukleniyor />
    </>
  )
}
