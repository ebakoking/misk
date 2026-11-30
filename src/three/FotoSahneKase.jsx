import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import KonseptKare from './KonseptKare'
import KARE_ALEVLERI from '../konsept_kareleri'

// Alt sayfalarda (Special seçilince) koleksiyon ekranıyla aynı gerçek çekim kase:
// aynı açı, aynı fotoğraf kalitesi, canlı alev. Kameraya dönük durur, yavaşça salınır ve fareyi izler.
export default function FotoSahneKase({ konsept, genislik = 0.26, ...props }) {
  const camera = useThree((s) => s.camera)
  const don = useRef()
  const kok = useRef()
  useFrame(({ clock, pointer, size }, dt) => {
    if (!don.current) return
    const t = clock.elapsedTime
    don.current.lookAt(camera.position)
    don.current.rotateY(Math.sin(t * 0.3) * 0.12 + pointer.x * 0.14)
    don.current.rotateX(Math.sin(t * 0.25) * 0.05 - 0.04 - pointer.y * 0.08)
    don.current.rotateZ(Math.sin(t * 0.2) * 0.025)
    if (kok.current) {
      const dar = size.width / size.height < 1
      const s = THREE.MathUtils.damp(kok.current.scale.x, dar ? 0.82 : 1, 4, dt)
      kok.current.scale.setScalar(s)
      kok.current.position.x = THREE.MathUtils.damp(kok.current.position.x, dar ? 0.045 : 0, 4, dt)
      kok.current.position.y = 0.035 + Math.sin(t * 0.9) * 0.004
    }
  })
  const var_ = !!KARE_ALEVLERI[konsept.id]
  return (
    <group ref={kok} scale={0.6} {...props}>
      <group ref={don}>
        <KonseptKare id={var_ ? konsept.id : '_ana'} alev={KARE_ALEVLERI[konsept.id]} aktif genislik={genislik} />
      </group>
    </group>
  )
}
