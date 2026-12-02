import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useStudio } from '../store'
import { KONSEPTLER } from '../data'

// Tam ekran, interaktif arka plan:
// - Konseptin paletinde akan ipek/kadife kıvrımlar (domain-warped fbm)
// - İmleç bir ışık gibi kıvrımları aydınlatır ve hafifçe iter
// - Konsept değişince yeni tema eskisinin üstünde mürekkep gibi yayılarak açılır
// - Higgsfield görseli varsa ipek, görselin üstünde ışık ve dalga olarak çalışır
const vs = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`

const fs = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uT, uGecis, uOran, uMum, uSade, uIsik, uKarart, uParla;
uniform vec2 uSpot;
uniform vec2 uMumYer;
uniform vec2 uFare;
uniform vec3 uA0, uB0, uC0, uA1, uB1, uC1;
uniform sampler2D uTex0, uTex1;
uniform float uVar0, uVar1, uTexOran0, uTexOran1;

float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0., a=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ v+=a*n2(p); p=m*p; a*=.5;} return v; }

vec3 tema(vec2 uv, vec3 A, vec3 B, vec3 C, sampler2D tex, float varMi, float texOran) {
  vec2 p = (uv - .5) * vec2(uOran, 1.) * 2.2;
  vec2 m = (uFare - .5) * vec2(uOran, 1.) * 2.2;
  float d = length(p - m);
  float itme = exp(-d * 2.2) * .35;
  float t = uT * .065;
  vec2 q = vec2(fbm(p * .9 + vec2(0., t)), fbm(p * .9 + vec2(5.2, 1.3) - t));
  q += (p - m) * itme;
  float r = fbm(p * .8 + q * 2.4 + vec2(t * .6, -t * .3));
  // ipek kıvrım: keskin ışık bantları
  float kivrim = sin(r * 9. + q.x * 4.);
  float parilti = pow(.5 + .5 * kivrim, 10.);
  vec3 col = mix(A, B, smoothstep(.25, .85, r));
  col = mix(col, B * 1.25, smoothstep(.55, .95, q.y) * .35);
  col += C * parilti * .22;
  // görsel varsa: ipek dalgasıyla bükülmüş fotoğraf, palet ile renklendirilmiş
  if (varMi > .5) {
    vec2 tuv = uv;
    float k = texOran / uOran;
    float dis = 0.;
    if (k > 1.) {
      // dikey ekranda (telefon) yalnız ortadaki şerit değil, görselin daha geniş kısmı görünsün:
      // yakınlaştırma azaltılır, üst/alttaki boşluk konseptin ipeğiyle doldurulur
      float kz = k > 1.4 ? pow(k, .72) : k;
      tuv.x = (tuv.x - .5) / kz + .5;
      tuv.y = (tuv.y - .5) * (k / kz) + .5;
      dis = max(-tuv.y, tuv.y - 1.);
    } else tuv.y = (tuv.y - .5) * k + .5;
    tuv += (q - .5) * .02 + (p - m) * itme * .02;
    vec3 img = texture2D(tex, clamp(tuv, .001, .999)).rgb;
    img = pow(img, vec3(1.05));
    vec3 foto = mix(img, img * .75 + col * .45, .28) + C * parilti * .06;
    col = mix(foto, col, smoothstep(-.09, .0, dis));
  }
  // imleç ışığı
  float isik = exp(-d * d * 1.6);
  col += C * isik * .16 + B * isik * .1;
  return col;
}

void main() {
  vec3 eski = tema(vUv, uA0, uB0, uC0, uTex0, uVar0, uTexOran0);
  vec3 yeni = tema(vUv, uA1, uB1, uC1, uTex1, uVar1, uTexOran1);
  // tek, yumuşak geçiş: eski dünya yenisine sakin bir şekilde karışır (sıçrama, ara renk yok)
  float g = smoothstep(0., 1., uGecis);
  vec3 col = mix(eski, yeni, g);
  // arka planda yükselen yoğun duman: kıvrılan ince teller + yumuşak sis perdesi
  {
    vec2 sp = (vUv - .5) * vec2(uOran, 1.);
    vec2 fm = (uFare - .5) * vec2(uOran, 1.);
    float t = uT;
    vec2 akis = vec2(fbm(sp * 1.6 + vec2(0., -t * .05)), fbm(sp * 1.6 + vec2(3.1, -t * .045)));
    vec2 sq = sp * vec2(2.4, 1.3) + (akis - .5) * 1.4 + vec2(0., -t * .07);
    sq += (sp - fm) * exp(-length(sp - fm) * 4.) * .6;  // imleç dumanı iter
    float d1 = fbm(sq);
    float d2 = fbm(sq * 2.1 + vec2(7.3, -t * .09));
    float tel = pow(smoothstep(.42, .8, d1), 2.) * (.6 + d2 * .8);
    float ince = pow(1. - abs(sin((d1 + d2 * .5) * 12. + sp.x * 3.)), 6.) * smoothstep(.35, .7, d1);
    float sis = smoothstep(.3, .9, fbm(sp * .9 + vec2(t * .015, -t * .03)));
    // yukarıda ve kasenin arkasında daha yoğun, altta seyrek
    float yer = smoothstep(-.45, .25, sp.y) * (.55 + .45 * exp(-sp.x * sp.x * 1.5));
    vec3 dumanRenk = mix(vec3(.78, .76, .74), mix(uC0, uC1, g) + .35, .25);
    float dYog = (tel * .42 + ince * .14 + sis * .2) * yer;
    col = mix(col, dumanRenk * (.55 + .45 * d2), clamp(dYog, 0., .55));
  }
  // mum ışığı: kasenin arkasında nefes alan sıcak bir hâle ve çevreye yayılan yumuşak ışık dalgaları
  {
    vec2 mp = (vUv - uMumYer) * vec2(uOran, 1.);
    float r = length(mp);
    float tit = 1. + .09 * sin(uT * 6.7) + .06 * sin(uT * 11.3 + 1.7) + .04 * sin(uT * 17.9 + .4);
    float hale = exp(-r * r * 3.2) * (.85 + .15 * sin(uT * 1.3));
    float dalga = pow(.5 + .5 * sin(r * 16. - uT * 1.6 + fbm(mp * 3. + uT * .05) * 3.), 3.) * exp(-r * 2.4);
    vec3 sicak = vec3(1., .6, .28);
    // gerçek alev gibi düzensiz titreme: yavaş nefes + ani küçük sıçramalar (gürültüden)
    float g1 = n2(vec2(uT * 2.3, 1.7)), g2 = n2(vec2(uT * 7.9, 4.1));
    float titreme = .82 + .12 * g1 + .1 * g2 * g2;
    // tutuşma anı: ışık kaseden dışa doğru açılır (uParla 1→0), sonra sakin ve titrek bir yanışa oturur
    float acilim = exp(-r * r * mix(3.2, 1.1, uParla));
    float isik = (hale * .2 + acilim * .1 * uParla + dalga * .02) * titreme * uIsik * uMum;
    col += sicak * isik;
    col *= 1. + isik * .55; // çevre, mum ışığıyla sıcak bir aydınlığa kavuşur
  }
  // özet (kutulu hâl): bembeyaz, ferah bir butik fonu; kutu tek başına öne çıkar
  {
    vec2 sp = (vUv - uSpot) * vec2(uOran, 1.);
    float r = length(sp * vec2(.8, 1.));
    vec3 fon = mix(vec3(1.), vec3(.955, .948, .94), smoothstep(.25, 1.2, r));
    col = mix(col, fon, uSade);
  }
  // vinyet + film greni
  float v = smoothstep(1.25, .25, length((vUv - .5) * vec2(uOran * .8, 1.)));
  col *= mix(mix(.45, 1., v), 1., uSade);
  // konsept geçişi: kısa, hafif kararma (yeni kasenin mumları yanınca açılır)
  // konsept geçişi: belirgin kararma; kenarlar daha çok, orta biraz daha az kararır (sinematik)
  float kenar = smoothstep(.15, 1.1, length((vUv - .5) * vec2(uOran * .8, 1.)));
  col *= 1. - uKarart * (.38 + .22 * kenar);
  col += (h(vUv * 900. + fract(uT) * 50.) - .5) * .025 * (1. - uSade);
  gl_FragColor = vec4(col, 1.);
}`

const yukleyici = new THREE.TextureLoader()
const onbellek = {}
function gorselYukle(ad) {
  if (!ad) return null
  if (!onbellek[ad]) {
    onbellek[ad] = yukleyici.load(`/arkaplan/${ad}.jpg`, (t) => { t.userData.hazir = true })
    onbellek[ad].colorSpace = THREE.NoColorSpace
  }
  return onbellek[ad]
}
// tasarım adımlarında atölye sahnesi (Higgsfield açılış görseli: bordo kadife)
const ATOLYE = { a: '#0c0405', b: '#4a1219', c: '#e0b27a', gorsel: 'acilis' }
// her adımda seçilen konseptin dünyası sürer (atölye teması yalnız yedek)
const temaBul = (adim, konsept) => KONSEPTLER[konsept]?.tema ?? ATOLYE

const bos = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
bos.needsUpdate = true

export default function IpekArkaPlan() {
  const konsept = useStudio((s) => s.konsept)
  const adim = useStudio((s) => s.adim)
  const anahtar = `k${konsept}`
  const { size } = useThree()
  const fare = useRef(new THREE.Vector2(0.5, 0.55))
  // ortadaki kasenin mumları yanıyor mu (Vitrin bildirir)
  const mumYanik = useRef(true)
  const karartBas = useRef(0)
  const oncekiYandi = useRef(true)
  useEffect(() => {
    const d = (e) => { mumYanik.current = !!e.detail; if (!e.detail) karartBas.current = performance.now() }
    window.addEventListener('misk-mum', d)
    return () => window.removeEventListener('misk-mum', d)
  }, [])
  const hedefFare = useRef(new THREE.Vector2(0.5, 0.55))
  const C = (h) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace)

  const uniforms = useMemo(() => {
    const t = temaBul(adim, konsept)
    return {
      uT: { value: 0 }, uGecis: { value: 1 }, uOran: { value: 1 }, uFare: { value: new THREE.Vector2(0.5, 0.5) },
      uA0: { value: C(t.a) }, uB0: { value: C(t.b) }, uC0: { value: C(t.c) },
      uA1: { value: C(t.a) }, uB1: { value: C(t.b) }, uC1: { value: C(t.c) },
      uTex0: { value: bos }, uTex1: { value: bos }, uVar0: { value: 0 }, uVar1: { value: 0 },
      uTexOran0: { value: 16 / 9 }, uTexOran1: { value: 16 / 9 }, uMum: { value: 0 }, uIsik: { value: 1 }, uKarart: { value: 0 }, uParla: { value: 0 }, uSade: { value: 0 }, uSpot: { value: new THREE.Vector2(0.67, 0.55) }, uMumYer: { value: new THREE.Vector2(0.5, 0.5) },
    }
  }, [])

  // konsept değişince: hedef görsel yüklenene kadar beklenir; sonra tek seferde yumuşak geçiş.
  // Geçiş sürerken yeni bir değişiklik gelirse ekranda o an baskın olan dünya "eski" kabul edilir (sıçrama olmaz).
  const bekleyen = useRef(null)
  const onceki = useRef(anahtar)
  useEffect(() => {
    // diğer koleksiyonların fon görselleri açılıştan hemen sonra yüklenir (ilk açılışı bekletmez; geçişte hazır olur)
    const ertele = setTimeout(() => { KONSEPTLER.forEach((k) => gorselYukle(k.tema?.gorsel)); gorselYukle(ATOLYE.gorsel) }, 1800)
    const t = temaBul(adim, konsept)
    const tex = gorselYukle(t.gorsel)
    if (tex) uniforms.uTex1.value = tex
    const hareket = (e) => hedefFare.current.set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight)
    window.addEventListener('pointermove', hareket)
    return () => { clearTimeout(ertele); window.removeEventListener('pointermove', hareket) }
  }, [])
  useEffect(() => {
    if (onceki.current === anahtar) return
    onceki.current = anahtar
    bekleyen.current = temaBul(adim, konsept)
  }, [anahtar])
  const gecisBaslat = (t) => {
    const u = uniforms
    if (u.uGecis.value >= 0.5) {
      u.uA0.value.copy(u.uA1.value); u.uB0.value.copy(u.uB1.value); u.uC0.value.copy(u.uC1.value)
      u.uTex0.value = u.uTex1.value; u.uVar0.value = u.uVar1.value; u.uTexOran0.value = u.uTexOran1.value
    }
    const L = THREE.LinearSRGBColorSpace
    u.uA1.value.setStyle(t.a, L); u.uB1.value.setStyle(t.b, L); u.uC1.value.setStyle(t.c, L)
    const tex = gorselYukle(t.gorsel)
    u.uTex1.value = tex ?? bos
    u.uVar1.value = tex ? 1 : 0
    if (tex?.image) u.uTexOran1.value = tex.image.width / tex.image.height
    u.uGecis.value = 0
  }

  useFrame(({ clock }, dt) => {
    const u = uniforms
    u.uT.value = clock.elapsedTime
    u.uOran.value = size.width / size.height
    fare.current.lerp(hedefFare.current, 1 - Math.exp(-dt * 3))
    u.uFare.value.copy(fare.current)
    // bekleyen tema görseli hazırsa geçişi başlat
    const b = bekleyen.current
    if (b) {
      const tx = gorselYukle(b.gorsel)
      if (!tx || tx.userData.hazir) { bekleyen.current = null; gecisBaslat(b) }
    }
    u.uGecis.value = Math.min(1, u.uGecis.value + dt * 0.65)
    // mum yanarken hâle; kase panelin yanına kaydığında hâle de onunla gider
    const ad = useStudio.getState().adim
    u.uSade.value = THREE.MathUtils.damp(u.uSade.value, ad === 'sepet' ? 1 : 0, 2.2, dt)
    u.uSpot.value.set(size.width / size.height < 1 ? 0.5 : 0.67, size.width / size.height < 1 ? 0.7 : 0.55)
    {
      const konseptte = ad === 'konsept'
      // kararma en az ~0.8 sn sürer; mumlar yanınca yavaşça açılır
      const simdi = performance.now()
      const yandi = !konseptte || (mumYanik.current && simdi - karartBas.current > 800)
      if (yandi && !oncekiYandi.current && konseptte) u.uParla.value = 1 // tutuşma parlaması
      oncekiYandi.current = yandi
      u.uParla.value = Math.max(0, u.uParla.value - dt / 1.8)
      u.uIsik.value = THREE.MathUtils.damp(u.uIsik.value, yandi ? 1 : 0.1, yandi ? 1.4 : 6, dt)
      u.uKarart.value = THREE.MathUtils.damp(u.uKarart.value, yandi ? 0 : 1, yandi ? 1.6 : 8, dt)
    }
    u.uMum.value = THREE.MathUtils.damp(u.uMum.value, ad === 'figur' || ad === 'sepet' ? 0.25 : 1, 1.6, dt)
    const dar = size.width / size.height < 1
    const hx = dar ? 0.5 : ad === 'konsept' ? 0.5 : ad === 'koku' ? 0.4 : 0.6
    const hy = dar ? (ad === 'konsept' ? 0.52 : 0.68) : ad === 'konsept' ? 0.5 : 0.55
    u.uMumYer.value.x = THREE.MathUtils.damp(u.uMumYer.value.x, hx, 2, dt)
    u.uMumYer.value.y = THREE.MathUtils.damp(u.uMumYer.value.y, hy, 2, dt)
    // görsel yüklendiyse göster
    const t1 = u.uTex1.value
    if (t1 !== bos && t1.userData.hazir) {
      u.uVar1.value = 1
      if (t1.image) u.uTexOran1.value = t1.image.width / t1.image.height
    }
    const t0 = u.uTex0.value
    if (t0 !== bos && t0.userData.hazir) u.uVar0.value = 1
  })

  return (
    <mesh renderOrder={-1000} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial vertexShader={vs} fragmentShader={fs} uniforms={uniforms} depthWrite={false} depthTest={false} toneMapped={false} />
    </mesh>
  )
}
