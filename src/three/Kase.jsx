import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useKaseler } from './varliklar'
import { katmanNormalHaritasi, balmumuPuruzu } from '../textures'

// 3D baskı oval kase + kokulu dolgu yatağı. Renk yumuşak geçer.
export default function Kase({ adet = 5, renk = '#e9e1d3', yatakRengi = '#f3e2c8', children }) {
  const { nodes } = useKaseler()
  const katman = useMemo(katmanNormalHaritasi, [])
  const puruz = useMemo(balmumuPuruzu, [])
  const kaseMat = useRef()
  const yatakMat = useRef()
  const h1 = useMemo(() => new THREE.Color(), [])
  const h2 = useMemo(() => new THREE.Color(), [])

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 6)
    if (kaseMat.current) kaseMat.current.color.lerp(h1.set(renk), k)
    if (yatakMat.current) yatakMat.current.color.lerp(h2.set(yatakRengi), k)
  })

  const kase = nodes[`Kase_${adet}`]
  const yatak = nodes[`Yatak_${adet}`]
  if (!kase || !yatak) return null

  return (
    <group>
      <mesh geometry={kase.geometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          ref={kaseMat}
          color={renk}
          roughness={0.8}
          normalMap={katman}
          normalScale={[0.35, 0.35]}
          envMapIntensity={0.55}
        />
      </mesh>
      <mesh geometry={yatak.geometry} receiveShadow name="yatak">
        <meshPhysicalMaterial
          ref={yatakMat}
          color={yatakRengi}
          roughness={0.6}
          roughnessMap={puruz}
          bumpMap={puruz}
          bumpScale={0.5}
          sheen={0.5}
          sheenRoughness={0.6}
          sheenColor="#fff4e6"
          clearcoat={0.08}
          clearcoatRoughness={0.7}
          envMapIntensity={0.45}
        />
      </mesh>
      {children}
    </group>
  )
}
