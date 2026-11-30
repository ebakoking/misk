import { useEffect, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useStudio, kaseOlcusu } from '../store'
import MumFigur from './MumFigur'
import { YATAK_Y, alanaSiniirla, fitilKonumlari } from './varliklar'

const MIN_ARALIK = 0.025 // iki figür merkezi arası en az (≈ 2 cm figür, hafif üst üste binme payı)

// Kullanıcının kasesindeki figürler: yerleştirme, seçme, sürükleme.
// Etkileşim yalnız "figur" adımında açık; diğer adımlarda yalnız gösterim.
export default function Yerlesim({ etkilesim }) {
  const { camera, gl } = useThree()
  const s = useStudio()
  const kase = kaseOlcusu(s.kaseAdet)
  const [hayalet, setHayalet] = useState(null) // {x, z, gecerli}
  const surukle = useRef(null) // uid
  const grup = useRef()
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const duzlem = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -YATAK_Y), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const nokta = useMemo(() => new THREE.Vector3(), [])

  // ekran noktasını kase yerel düzleminde x,z'ye çevir
  const yereNokta = (e) => {
    const r = gl.domElement.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    if (!grup.current) return null
    const m = grup.current.matrixWorld
    const yerel = duzlem.clone().applyMatrix4(m)
    if (!ray.ray.intersectPlane(yerel, nokta)) return null
    const p = grup.current.worldToLocal(nokta.clone())
    return [p.x, p.z]
  }

  // figürler birbirine ve yanan fitillere çok yaklaşamaz
  const cakisiyor = (x, z, haric) =>
    useStudio.getState().figurler.some((f) => f.uid !== haric && Math.hypot(f.x - x, f.z - z) < MIN_ARALIK) ||
    fitilKonumlari(kase.a).some(([fx, fz]) => Math.hypot(fx - x, fz - z) < 0.013)

  useEffect(() => {
    if (!etkilesim) {
      setHayalet(null)
      return
    }
    const hareket = (e) => {
      const st = useStudio.getState()
      const p = yereNokta(e)
      if (!p) return
      const [x, z, icinde] = alanaSiniirla(p[0], p[1], kase.a, kase.b)
      if (surukle.current) {
        if (!cakisiyor(x, z, surukle.current)) st.figurTasi(surukle.current, x, z)
        return
      }
      if (st.elde) {
        const uzak = Math.hypot(p[0] - x, p[1] - z) > 0.03
        setHayalet(uzak ? null : { x, z, gecerli: icinde && !cakisiyor(x, z) })
      } else if (hayalet) setHayalet(null)
    }
    const birak = () => {
      if (surukle.current) {
        surukle.current = null
        gl.domElement.style.cursor = ''
      }
    }
    window.addEventListener('pointermove', hareket)
    window.addEventListener('pointerup', birak)
    return () => {
      window.removeEventListener('pointermove', hareket)
      window.removeEventListener('pointerup', birak)
    }
  }, [etkilesim, kase.a, kase.b, camera, gl])

  const yatagaTikla = (e) => {
    if (!etkilesim) return
    e.stopPropagation()
    const st = useStudio.getState()
    if (st.elde) {
      // dokunmatik ekranda hover yok: konumu tıklamadan hesapla
      const p = yereNokta(e.nativeEvent)
      if (!p) return
      const [x, z, icinde] = alanaSiniirla(p[0], p[1], kase.a, kase.b)
      if (icinde && !cakisiyor(x, z)) {
        st.figurKoy(x, z)
        setHayalet(null)
      }
    } else st.figurSec(null)
  }

  return (
    <group ref={grup}>
      {/* yatak yüzeyini yakalayan görünmez düzlem */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, YATAK_Y + 0.0004, 0]} onClick={yatagaTikla}>
        <planeGeometry args={[kase.a * 2, kase.b * 2]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {s.figurler.map((f) => (
        <MumFigur
          key={f.uid}
          id={f.id}
          renk={f.renk}
          dus
          secili={etkilesim && s.secili === f.uid}
          position={[f.x, YATAK_Y - 0.0006, f.z]}
          rotation={[f.egim ?? 0, f.rot, 0, 'YXZ']}
          onPointerDown={(e) => {
            if (!etkilesim) return
            e.stopPropagation()
            s.figurSec(f.uid)
            surukle.current = f.uid
            gl.domElement.style.cursor = 'grabbing'
          }}
          onPointerOver={() => etkilesim && (gl.domElement.style.cursor = 'grab')}
          onPointerOut={() => !surukle.current && (gl.domElement.style.cursor = '')}
        />
      ))}

      {etkilesim && s.elde && hayalet && (
        <MumFigur
          id={s.elde}
          renk={s.eldeRenk}
          hayalet
          gecersiz={!hayalet.gecerli}
          position={[hayalet.x, YATAK_Y - 0.0006, hayalet.z]}
        />
      )}
    </group>
  )
}
