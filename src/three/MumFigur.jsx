import { useMemo, useRef, forwardRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useFigurGeometrileri, FIGUR_OLCEK } from './varliklar'

// Balmumu malzemesi: yumuşak parlaklık + kenarda sıcak ışık geçirgenliği hissi (sheen)
export const MumMalzeme = forwardRef(function MumMalzeme({ renk, secili, hayalet, gecersiz, map, normalMap }, ref) {
  return (
    <meshPhysicalMaterial
      ref={ref}
      color={gecersiz ? '#d0554f' : renk}
      map={map ?? null}
      normalMap={normalMap ?? null}
      roughness={0.46}
      sheen={0.85}
      sheenRoughness={0.42}
      sheenColor="#fff4ea"
      clearcoat={0.12}
      clearcoatRoughness={0.55}
      emissive={secili ? '#ffb070' : '#000000'}
      emissiveIntensity={secili ? 0.12 : 0}
      transparent={!!hayalet}
      opacity={hayalet ? 0.55 : 1}
      depthWrite={!hayalet}
      envMapIntensity={0.9}
    />
  )
})

export default function MumFigur({ id, renk, olcek = FIGUR_OLCEK, dus = false, secili, hayalet, gecersiz, ...props }) {
  const geos = useFigurGeometrileri()
  const kayit = geos[id]
  const geo = kayit?.geometry
  const mat = useRef()
  const ref = useRef()
  const hedef = useMemo(() => new THREE.Color(), [])
  const t = useRef(dus ? 0 : 1)

  useFrame((_, dt) => {
    if (mat.current && !gecersiz) mat.current.color.lerp(hedef.set(renk), 1 - Math.exp(-dt * 6))
    if (ref.current && t.current < 1) {
      t.current = Math.min(1, t.current + dt * 2.2)
      const k = t.current
      const sekme = Math.sin(k * Math.PI) * (1 - k)
      ref.current.position.y = (1 - k) * (1 - k) * 0.04 + sekme * 0.004
      ref.current.scale.setScalar(olcek * (0.7 + 0.3 * Math.min(1, k * 1.5)))
    }
  })

  if (!geo) return null
  return (
    <group {...props}>
      <mesh ref={ref} geometry={geo} castShadow={!hayalet} receiveShadow scale={olcek} {...(hayalet ? { raycast: () => null } : {})}>
        <MumMalzeme ref={mat} renk={renk} secili={secili} hayalet={hayalet} gecersiz={gecersiz} map={kayit.map} normalMap={kayit.normalMap} />
      </mesh>
    </group>
  )
}
