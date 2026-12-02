import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStudio, kaseOlcusu } from '../store'
import {
  KONSEPTLER, FIGUR_ADLARI, MUM_RENKLERI, KASE_RENKLERI, KASELER, KOKULAR, KARTLAR,
  NOT_KARAKTER_SINIRI, editorFiyati, TL, paletBul, kaseSecenekleri,
} from '../data'

import { kartCiz, W as KW, H as KH } from '../three/NotKarti'
import { RENKLI } from '../gercek_kareler'
import Paylas, { Kutlama } from './Paylas'
import UstGorunum, { yuvayaYerlestir, siradakiYuva } from './UstGorunum'
import { yol } from '../yol'
import { apiIstek } from '../api'

// kart önizlemesi: 3D karttaki çizimin küçük hali (gerçek kâğıt, varak, mühür)
const onizlemeler = {}
function kartOnizleme(k) {
  if (!onizlemeler[k.id]) {
    const c = document.createElement('canvas'); c.width = KW; c.height = KH
    kartCiz(c, k, { kime: 'Ayşe', metin: 'Bu kase, birlikte geçirdiğimiz bütün güzel akşamlar için.', kimden: 'Deniz', storyNo: 124 })
    onizlemeler[k.id] = c.toDataURL('image/png')
  }
  return onizlemeler[k.id]
}

export const ADIMLAR = [
  { id: 'konsept', ad: 'Konsept' },
  { id: 'kase', ad: 'Kase' },
  { id: 'figur', ad: 'Figürler' },
  { id: 'koku', ad: 'Koku' },
  { id: 'not', ad: 'Not' },
  { id: 'sepet', ad: 'Sepet' },
]

export const git = (id) => document.getElementById(`b-${id}`)?.scrollIntoView({ behavior: 'smooth' })

function Bolum({ id, children, hiza = 'orta' }) {
  return (
    <section id={`b-${id}`} data-adim={id} className={`bolum hiza-${hiza}`}>
      {children}
    </section>
  )
}

// sitenin alt bilgisi: yasal sayfalar ve güvenli ödeme (iyzico üye işyeri koşulu)
function AltBilgi() {
  const b = [['mesafeli-satis', 'Mesafeli satış sözleşmesi'], ['on-bilgilendirme', 'Ön bilgilendirme'], ['iade', 'İade ve cayma'], ['kvkk', 'KVKK']]
  return (
    <footer className="alt-bilgi">
      <nav aria-label="Yasal bilgiler">
        {b.map(([d, ad]) => <a key={d} href={yol(`/yasal/${d}.html`)} target="_blank" rel="noopener">{ad}</a>)}
      </nav>
      <img className="alt-odeme" src={yol('/odeme/logo_band_colored.svg')} alt="iyzico ile Öde · Mastercard · Visa · American Express · Troy" width="420" height="24" loading="lazy" />
      <p className="alt-telif">© {new Date().getFullYear()} MISK Candle Atelier</p>
    </footer>
  )
}

// konsept geçişinde hafif kararma, ortadaki kasenin mumları yanınca sıcak bir aydınlanma
function KonseptIsigi() {
  const [yanik, setYanik] = useState(true)
  useEffect(() => {
    const d = (e) => setYanik(!!e.detail)
    window.addEventListener('misk-mum', d)
    return () => window.removeEventListener('misk-mum', d)
  }, [])
  return (
    <>
      <div className={`perde-karart ${yanik ? '' : 'acik'}`} aria-hidden />
      <div className={`perde-isik ${yanik ? 'acik' : ''}`} aria-hidden />
    </>
  )
}

function KonseptBolumu() {
  const { konsept, setKonsept, specialSec } = useStudio()
  const k = KONSEPTLER[konsept]
  const special = () => { specialSec(); git('not') }
  const kendim = () => { useStudio.getState().yeniTasarim(); git('kase') }
  return (
    <Bolum id="konsept">
      <div className="konsept-ust">
        <p className="ust-yazi"><span className="cizgi" />Misk Candle Special<span className="cizgi" /></p>
        <h1><span className="satir">Her kase,</span><span className="satir"><em>sana özel</em> bir hikâye</span></h1>
      </div>
      <div className="konsept-alt">
        <button className="ok" aria-label="Önceki koleksiyon" onClick={() => setKonsept(konsept - 1)}>←</button>
        <div className="konsept-bilgi" key={k.id}>
          <div className="konsept-no">N° {k.no} <span>— {KONSEPTLER.length}</span></div>
          <h2>{k.en}</h2>
          <p className="konsept-aciklama">{k.hikaye}</p>
          <div className="eylemler">
            <button className="dugme birincil" onClick={special}>
              Bu Special'ı seç
              <small>Hazır kase · notunu ekle, sepete gönder</small>
            </button>
            <button className="dugme cerceve" onClick={kendim}>
              Kendi kaseni tasarla
              <small>Kase, figür, koku ve not senden</small>
            </button>
          </div>
        </div>
        <button className="ok" aria-label="Sonraki koleksiyon" onClick={() => setKonsept(konsept + 1)}>→</button>
      </div>
      <div className="nokta-dizisi" aria-hidden>
        {KONSEPTLER.map((x, i) => <i key={x.id} className={i === konsept ? 'aktif' : ''} />)}
      </div>
    </Bolum>
  )
}

function KaseBolumu() {
  const { kaseRengi, setKaseRengi, konsept } = useStudio()
  return (
    <Bolum id="kase" hiza="sol">
      <div className="panel yan">
        <p className="adim-no">Adım 1 / 5</p>
        <h2>Kase rengini seç</h2>
        <div className="kase-bilgi">
          <b>Aurelia 02</b>
          <span>196 × 106 mm · yükseklik 59 mm</span>
          <span>Yarısına kadar elle dökülmüş kokulu soya mumuyla dolu</span>
        </div>
        <div className="renkler">
          {kaseSecenekleri(KONSEPTLER[konsept]?.id).map((r) => (
            <button key={r.id} title={r.ad} aria-label={r.ad} className={kaseRengi === r.r ? 'secili' : ''} style={{ '--r': r.r }} onClick={() => setKaseRengi(r.r)}>
              <span>{r.ad}</span>
            </button>
          ))}
        </div>
        <button className="dugme birincil tam" onClick={() => git('figur')}>Figürlere geç ↓</button>
      </div>
    </Bolum>
  )
}

const UCUSTA = new Set() // uçuşu süren figürlerin hedef yuvaları (art arda dokunuşlar aynı yuvaya gitmesin)
// figür kartı: dokununca sıradaki yuvaya oturur; basılı tutup kasedeki bir yuvaya sürükleyince oraya oturur
function FigurKarti({ id }) {
  const surukle = useRef(null)
  const isaretle = (el) => {
    document.querySelectorAll('.ust-yuva.hedef').forEach((e) => e !== el && e.classList.remove('hedef'))
    el?.classList.add('hedef')
  }
  // dokununca: figür kartından kalkıp kasedeki sıradaki yuvaya süzülür, sonra oraya oturur
  const ucur = (kart) => {
    const i = siradakiYuva(UCUSTA)
    const hedef = i >= 0 && document.querySelector(`.ust-yuva[data-yuva="${i}"]`)
    const img = kart.querySelector('img')
    if (!hedef || !img || !img.animate) { yuvayaYerlestir(id); return }
    const a = img.getBoundingClientRect(), b = hedef.getBoundingClientRect()
    const k = img.cloneNode(); k.className = 'figur-ucan'
    Object.assign(k.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` })
    document.body.appendChild(k)
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), sc = b.width / a.width
    const an = k.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 40}px) scale(${(1 + sc) / 2 * 1.1})`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${sc})`, opacity: 1 },
    ], { duration: 520, easing: 'cubic-bezier(.3,.7,.3,1)' })
    UCUSTA.add(i)
    an.onfinish = () => { UCUSTA.delete(i); yuvayaYerlestir(id, i); k.remove() }
  }
  // Sürükleme: figür, parmağın tuttuğu yerden kalkar ve parmağı birebir izler (sayfanın en üst katmanında çizilir).
  // Kasenin üzerinde bırakılınca en yakın yuvaya mıknatısla oturur; yanlış yere bırakılsa bile yuvaya optimize olur.
  const enYakinYuva = (x, y) => {
    const yuvalar = [...document.querySelectorAll('.ust-yuva')]
    const kase = document.querySelector('.ust-kase')?.getBoundingClientRect()
    const panel = document.querySelector('#b-figur .panel')?.getBoundingClientRect()
    if (!kase || !yuvalar.length) return null
    // kasenin üstünde ya da kase ile panel arasındaki boşlukta bırakıldıysa geçerli
    const sinir = panel ? Math.min(panel.top, kase.bottom + 90) : kase.bottom + 60
    if (y > sinir || y < kase.top - 70 || x < kase.left - 40 || x > kase.right + 40) return null
    let enBos = null, dBos = Infinity, en = null, dEn = Infinity
    yuvalar.forEach((el) => {
      const r = el.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y)
      if (d < dEn) { dEn = d; en = el }
      if (!el.classList.contains('dolu') && d < dBos) { dBos = d; enBos = el }
    })
    // boş yuva varsa ona; parmak doğrudan dolu bir yuvanın üstündeyse o figürü değiştir
    if (en && en.classList.contains('dolu') && dEn < en.getBoundingClientRect().width * 0.55) return en
    return enBos ?? en
  }
  const bas = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    const img = e.currentTarget.querySelector('img').getBoundingClientRect()
    surukle.current = { x: e.clientX, y: e.clientY, aktif: false, img, kart: e.currentTarget }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const kay = (e) => {
    const d = surukle.current
    if (!d) return
    if (!d.aktif && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) {
      d.aktif = true
      const g = document.createElement('img')
      g.src = yol(`/figurler/${id}.png`); g.className = 'figur-hayalet'; g.alt = ''
      Object.assign(g.style, { left: `${d.img.left}px`, top: `${d.img.top}px`, width: `${d.img.width}px`, height: `${d.img.height}px` })
      document.body.appendChild(g)
      d.hayalet = g
      d.kart.classList.add('surukleniyor')
    }
    if (!d.aktif) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    d.hayalet.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.12)`
    // figürün merkezi hedefi belirler (parmağın değil): kullanıcı figürü nereye götürdüğünü görür
    const cx = d.img.left + d.img.width / 2 + dx, cy = d.img.top + d.img.height / 2 + dy
    d.hedef = enYakinYuva(cx, cy)
    isaretle(d.hedef)
  }
  const temizle = (d) => { d?.kart?.classList.remove('surukleniyor'); isaretle(null) }
  const birak = (e) => {
    const d = surukle.current
    surukle.current = null
    if (!d) return
    if (!d.aktif) { temizle(d); ucur(e.currentTarget); return }
    const g = d.hayalet, hedef = d.hedef
    temizle(d)
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (hedef && g.animate) {
      // yuvaya mıknatısla otur
      const b = hedef.getBoundingClientRect(), sc = b.width / d.img.width
      const tx = b.left + b.width / 2 - (d.img.left + d.img.width / 2), ty = b.top + b.height / 2 - (d.img.top + d.img.height / 2)
      const i = Number(hedef.dataset.yuva)
      g.animate([{ transform: `translate3d(${dx}px, ${dy}px, 0) scale(1.12)` }, { transform: `translate3d(${tx}px, ${ty}px, 0) scale(${sc})` }],
        { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }).onfinish = () => { yuvayaYerlestir(id, i); g.remove() }
    } else if (g?.animate) {
      // kasenin dışına bırakıldı: kartına geri döner
      g.animate([{ transform: `translate3d(${dx}px, ${dy}px, 0) scale(1.12)` }, { transform: 'translate3d(0,0,0) scale(1)', opacity: 0.4 }],
        { duration: 240, easing: 'ease-out', fill: 'forwards' }).onfinish = () => g.remove()
    } else g?.remove()
  }
  const iptal = () => { const d = surukle.current; surukle.current = null; d?.hayalet?.remove(); temizle(d) }
  return (
    <>
      <button className="figur-kart" onPointerDown={bas} onPointerMove={kay} onPointerUp={birak}
        onPointerCancel={iptal} onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ucur(e.currentTarget) } }}
        title="Dokun ya da kasedeki bir yuvaya sürükle">
        <img src={yol(`/figurler/${id}.png`)} alt="" loading="lazy" draggable={false} />
        <span>{FIGUR_ADLARI[id]}</span>
      </button>
    </>
  )
}

function FigurBolumu() {
  const s = useStudio()
  const k = KONSEPTLER[s.konsept]
  // yalnız seçili koleksiyonun figürleri (sınırsız seçim yok)
  const liste = k.figurler
  const secili = s.figurler.find((f) => f.uid === s.secili)
  const dolu = s.figurler.length >= s.kaseAdet
  const aktifRenk = secili ? secili.renk : s.eldeRenk
  return (
    <Bolum id="figur" hiza="sol">
      {s.mod !== 'special' && <UstGorunum />}
      <div className="panel yan genis">
        <p className="adim-no">Adım 2 / 5 · {k.en}</p>
        <h2>Figürlerini diz <small className="h2-sayac">{s.figurler.length} / {s.kaseAdet}</small></h2>
        <p className="aciklama">
          {dolu ? 'Kasen tamam. Bir figüre dokunup rengini değiştirebilir, başka yuvaya taşıyabilirsin.'
            : 'Figüre dokun, sıradaki yuvaya otursun; ya da kasedeki istediğin yuvaya sürükle. Her figür yaklaşık 3 cm.'}
        </p>
        <div className="sayac">
          {Array.from({ length: s.kaseAdet }).map((_, i) => <i key={i} className={i < s.figurler.length ? 'dolu' : ''} />)}
          <span>{s.figurler.length} / {s.kaseAdet}</span>
        </div>
        <p className="koleksiyon-etiket">{k.en} koleksiyonunun figürleri</p>
        <div className="figur-izgara">
          {liste.map((f) => (
            <FigurKarti key={f} id={f} />
          ))}
        </div>
        <div className="figur-alt">
          <div className="figur-renk">
            <label className="etiket">{secili ? `${FIGUR_ADLARI[secili.id]} rengi` : 'Figür rengi'}</label>
            <div className="mum-renkleri">
              {paletBul(k.id).figur.map((r) => (
                <button key={r.r} title={r.ad} aria-label={r.ad} className={aktifRenk === r.r ? 'secili' : ''} style={{ '--r': r.r }}
                  onClick={() => (secili ? s.figurBoya(secili.uid, r.r) : s.setEldeRenk(r.r))} />
              ))}
            </div>
          </div>
          <div className="satir">
            {s.figurler.length > 0 && <button className="dugme metin bosalt" onClick={s.temizle} aria-label="Kaseyi boşalt" title="Kaseyi boşalt">↺</button>}
            <button className="dugme birincil" onClick={() => git('koku')}>Kokuya geç ↓</button>
          </div>
        </div>
        {secili && (
          <div className="secili-arac">
            <span>{FIGUR_ADLARI[secili.id]}</span>
            <button onClick={() => s.figurSil(secili.uid)}>Kaldır</button>
          </div>
        )}
      </div>
    </Bolum>
  )
}

function KokuBolumu() {
  const { koku, setKoku } = useStudio()
  return (
    <Bolum id="koku" hiza="sag">
      <div className="panel yan">
        <p className="adim-no">Adım 3 / 5</p>
        <h2>Mumun kokusu</h2>
        <p className="aciklama">Her kokunun bir hikâyesi var. Mum yandıkça odaya bu hikâye yayılır.</p>
        <div className="kokular">
          {KOKULAR.filter((k) => !k.kucuk).map((k) => (
            <button key={k.id} className={`koku-kart ${koku === k.id ? 'secili' : ''}`} style={{ '--koku': k.renk }} onClick={() => setKoku(k.id)}>
              <b>{k.ad}</b>
              <small>{k.notalar}</small>
            </button>
          ))}
        </div>
        <button className={`kokusuz-dugme ${koku === 'kokusuz' ? 'secili' : ''}`} onClick={() => setKoku('kokusuz')}>
          <i aria-hidden /> Kokusuz olsun <small>saf soya mumu · alerji dostu</small>
        </button>
        {(() => {
          const d = KOKULAR.find((k) => k.id === koku)
          return d ? (
            <div className="koku-detay" style={{ '--koku': d.renk }} key={d.id}>
              <i aria-hidden />
              <div>
                <b>{d.ad}</b>
                <p>{d.hikaye}</p>
                <small>{d.aciklama}</small>
              </div>
            </div>
          ) : <p className="koku-ipucu">Bir kokuya dokun; hikâyesi burada açılsın.</p>
        })()}
        <button className="dugme birincil tam" onClick={() => git('not')}>Nota geç ↓</button>
      </div>
    </Bolum>
  )
}

// Telefonda not yazarken: sayfa olduğu yerde kilitlenir, yazı alanı klavyenin hemen üstüne yapışır;
// üstte kase ve kart görünür kalır, yazılan her harf kartta canlı belirir.
function useNotOdak(panelRef) {
  const [odak, setOdak] = useState(false)
  useEffect(() => {
    if (!odak) return
    const h = document.documentElement
    const y = window.scrollY
    h.classList.add('not-odak')
    document.body.style.top = `-${y}px`
    const vv = window.visualViewport
    const klavye = () => {
      const k = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0
      h.style.setProperty('--klavye', `${k}px`)
    }
    klavye()
    vv?.addEventListener('resize', klavye); vv?.addEventListener('scroll', klavye)
    return () => {
      vv?.removeEventListener('resize', klavye); vv?.removeEventListener('scroll', klavye)
      h.classList.remove('not-odak'); h.style.removeProperty('--klavye')
      document.body.style.top = ''
      window.scrollTo(0, y)
    }
  }, [odak])
  const dar = () => window.matchMedia('(max-width: 760px)').matches
  return {
    odak,
    onFocus: () => { if (dar()) setOdak(true) },
    // odak panelin içinde başka bir alana geçiyorsa mod kapanmaz
    onBlur: (e) => { if (!panelRef.current?.contains(e.relatedTarget)) setOdak(false) },
    bitir: () => { document.activeElement?.blur?.(); setOdak(false) },
  }
}

function NotBolumu() {
  const { kart, setKart, notMetni, setNot, kime, setKime, kimden, setKimden, mod, konsept, hediye, setHediye } = useStudio()
  // her harf ve her boşluk sayılır (Türkçe karakterler dahil, emoji tek karakter)
  const karakter = [...notMetni].length
  const panelRef = useRef(null)
  const yazim = useNotOdak(panelRef)
  const alan = { onFocus: yazim.onFocus, onBlur: yazim.onBlur }
  return (
    <Bolum id="not" hiza="sol">
      <div className="panel yan" ref={panelRef}>
        <p className="adim-no">{mod === 'special' ? `Misk Candle Special · ${KONSEPTLER[konsept].en}` : 'Adım 4 / 5'}</p>
        <div className="not-ust">
          <h2>Notunu iliştir</h2>
          <div className="kimin-mini" role="group" aria-label="Bu kase kimin için">
            <button className={hediye ? 'secili' : ''} onClick={() => setHediye(true)}>Hediye</button>
            <button className={!hediye ? 'secili' : ''} onClick={() => setHediye(false)}>Kendim için</button>
          </div>
        </div>
        {mod === 'special' && <p className="aciklama">Kasen hazır: atölyemiz figürleri, rengi ve kokuyu senin için seçti. Şimdi sadece sözlerin kaldı.</p>}
        <div className="kartlar mini" role="radiogroup" aria-label="Kart">
          {KARTLAR.map((k) => (
            <button key={k.id} role="radio" aria-checked={kart === k.id} aria-label={k.ad} className={`kart-secim ${kart === k.id ? 'secili' : ''}`} onClick={() => setKart(k.id)} title={k.ad}>
              <img className="kagit" src={kartOnizleme(k)} alt="" />
            </button>
          ))}
        </div>
        {(() => { const sk = KARTLAR.find((k) => k.id === kart); return <p className="kart-aciklama"><b>{sk?.ad}</b> · {sk?.aciklama}</p> })()}
        <div className="not-yazim">
          {hediye ? <div className="iki">
            <label>Kime<input {...alan} value={kime} maxLength={40} onChange={(e) => setKime(e.target.value)} placeholder="Ayşe" enterKeyHint="next" /></label>
            <label>Kimden<input {...alan} value={kimden} maxLength={40} onChange={(e) => setKimden(e.target.value)} placeholder="Senin adın" enterKeyHint="next" /></label>
          </div> : <div className="iki tek">
            <label>Kartın başı<input value="Sevgili kendim," readOnly tabIndex={-1} /></label>
            <label>İmza<input {...alan} value={kimden} maxLength={40} onChange={(e) => setKimden(e.target.value)} placeholder="İsteğe bağlı" /></label>
          </div>}
          <label className="etiket not-etiket">Notun <span className={karakter >= NOT_KARAKTER_SINIRI ? 'uyari' : ''}>{karakter} / {NOT_KARAKTER_SINIRI}</span></label>
          <textarea {...alan} rows={2} value={notMetni} onChange={(e) => setNot([...e.target.value].slice(0, NOT_KARAKTER_SINIRI).join(''))}
            placeholder={hediye ? 'Kendi cümlelerinle yaz; kartta anında görünür.' : 'Kendine söylemek istediğin o cümle…'} />
          {yazim.odak && <button className="dugme birincil not-bitti" onMouseDown={(e) => e.preventDefault()} onClick={yazim.bitir}>Bitti</button>}
        </div>
        <button className="dugme birincil tam" onClick={() => git('sepet')}>Özete geç ↓</button>
      </div>
    </Bolum>
  )
}

// özet: seçimlerden kişisel bir hikâye kurar (figürler, renk, koku uyumu, not) ve satışı kapatır
function hikayeYaz(s, k, koku, kart) {
  const adlar = s.figurler.map((f) => FIGUR_ADLARI[f.id]?.toLocaleLowerCase('tr'))
  const say = {}
  adlar.forEach((a) => { say[a] = (say[a] ?? 0) + 1 })
  const sayilar = ['', '', 'iki', 'üç', 'dört', 'beş']
  const liste = Object.entries(say).map(([a, n]) => (n > 1 ? `${sayilar[n]} ${a}` : a))
  const figurCumle = liste.length > 1 ? `${liste.slice(0, -1).join(', ')} ve ${liste.at(-1)}` : (liste[0] ?? '')
  const renk = KASE_RENKLERI.find((r) => r.r === s.kaseRengi)?.ad?.toLocaleLowerCase('tr') ?? 'fildişi'
  const kime = s.kime?.trim()
  const kimden = s.kimden?.trim()
  const parcalar = []
  parcalar.push(s.hediye ? `${kime ? `${kime} için` : 'Sevdiğin biri için'} hazırlanan bu kase, ${k.en} dünyasından doğdu.` : `Kendine hazırladığın bu kase, ${k.en} dünyasından doğdu.`)
  const kokuParca = koku?.id === 'kokusuz' ? 'kokusuz, saf soya mumuyla' : koku ? `${koku.ad.toLocaleLowerCase('tr')} kokusuyla` : ''
  const Renk = renk[0].toLocaleUpperCase('tr') + renk.slice(1)
  if (figurCumle) parcalar.push(`${Renk} Aurelia kasede ${figurCumle}${kokuParca ? `, ${kokuParca}` : ''} buluşuyor.`)
  else if (kokuParca) parcalar.push(`${Renk} Aurelia kase, ${kokuParca} hazırlanıyor.`)
  parcalar.push(s.hediye ? (s.notMetni?.trim() ? `Son cümle, mühürlü zarftaki notun${kimden ? `; imza: ${kimden}` : ''}.` : 'Geriye yalnızca zarfa koyacağın birkaç cümle kalıyor.') : 'Her yandığında sana bu anı hatırlatacak.')
  return parcalar.join(' ')
}

// kargoya çıkacak hâli: mühürlü zarf + numaralı hikâye kartı + MISK kutusu
function PaketVitrini({ s, kart }) {
  const no = String(s.storyNo).padStart(6, '0')
  const ad = s.hediye ? s.kime?.trim() : s.kimden?.trim()
  return (
    <figure className={`paket ${s.adim === 'sepet' ? 'aktif' : ''} ${s.eklendi ? 'muhurlendi' : ''}`}>
      {/* arka plansız kutu: sahnede havada süzülür, altında yumuşak gölge */}
      <div className="paket-sahne">
        <div className="paket-suzul">
          <img src={yol('/paket/kutu.png')} alt="Siyah şeritli, ince siyah fiyonklu turuncu MISK kutusu; mühürlü zarf içeride" />
        </div>
        <div className="paket-golge" aria-hidden />
      </div>
    </figure>
  )
}

function SepetBolumu() {
  const s = useStudio()
  const k = KONSEPTLER[s.konsept]
  const kase = kaseOlcusu(s.kaseAdet)
  const kart = KARTLAR.find((x) => x.id === s.kart)
  const koku = KOKULAR.find((x) => x.id === s.koku)
  const special = s.mod === 'special'
  const fiyat = editorFiyati()
  const [miktar, setMiktar] = useState(1)
  const [paylasAcik, setPaylasAcik] = useState(false)
  const eksik = [s.figurler.length === 0 && 'en az bir figür', !s.koku && 'koku'].filter(Boolean)
  return (
    <Bolum id="sepet" hiza="sol">
      <div className="panel yan">
        <Kutlama aktif={s.adim === 'sepet'} />
        <p className="adim-no">{special ? 'Misk Candle Special' : 'Adım 5 / 5'}</p>
        <div className={`kutlama-baslik ${s.adim === 'sepet' ? 'aktif' : ''}`}>
          <span>✦</span>
          <h2>Harika bir hikâye yazdın</h2>
          <p>Kasen atölyemizde senin için elle dökülmeye hazır.</p>
        </div>
        <div className="ozet kisa">
          <div className="story">Story N° {String(s.storyNo).padStart(6, '0')}</div>
          <p className="hikaye-metni">{hikayeYaz(s, k, koku, kart)}</p>
          <ul className="cipler">
            <li><small>Koleksiyon</small>{k.en}</li>
            <li><small>Kase</small>{KASE_RENKLERI.find((r) => r.r === s.kaseRengi)?.ad}</li>
            <li><small>Figür</small>{s.figurler.length || (special ? 5 : 0)} adet</li>
            <li><small>Koku</small>{koku?.ad ?? '—'}</li>
          </ul>
          <div className="miktar-satir">
            <span>Adet</span>
            <div className="miktar">
              <button aria-label="Azalt" onClick={() => setMiktar(Math.max(1, miktar - 1))}>−</button>
              <b>{miktar}</b>
              <button aria-label="Artır" onClick={() => setMiktar(Math.min(20, miktar + 1))}>+</button>
            </div>
          </div>
          <div className="toplam"><span>Toplam</span><b>{TL(fiyat * miktar)}</b></div>
        </div>
        {special && <button className="dugme metin" onClick={() => { const st = useStudio.getState(); st.yeniTasarim(); const r = KASE_RENKLERI.find((x) => x.id === k.kaseRengi)?.r; if (r) st.setKaseRengi(r); git('figur') }}>Bu koleksiyondan kendi kaseni tasarla</button>}
        {eksik.length > 0 && <p className="uyari-kutu">Eksik: {eksik.join(', ')}.</p>}
        <button className="dugme birincil tam nabiz" disabled={eksik.length > 0} onClick={() => { s.tasarimSepete(fiyat, miktar); setMiktar(1); window.dispatchEvent(new Event('misk-odeme')) }}>
          {miktar > 1 ? `${miktar} adet · satın al` : 'Satın al'} · {TL(fiyat * miktar)}
        </button>
        {s.eklendi && (
          <div className="eklendi">
            <p>Sepetine eklendi. Hikâyeni paylaş, bir sonraki koleksiyondan kase kazan!</p>
            <button className="dugme birincil tam paylas-dugme" onClick={() => setPaylasAcik(true)}>✦ Paylaş & kazan</button>
            <div className="iki-dugme">
              <button className="dugme cerceve" onClick={() => { s.yeniTasarim(); git('konsept') }}>Yeni kase tasarla</button>
              <button className="dugme cerceve" onClick={() => s.setSepetAcik(true)}>Sepete git</button>
            </div>
          </div>
        )}
      </div>
      <PaketVitrini s={s} kart={kart} />
      <Paylas acik={paylasAcik} kapat={() => setPaylasAcik(false)} />
      <AltBilgi />
    </Bolum>
  )
}

// sepetteki tasarımın küçük görseli: Special'da koleksiyon kasesi, kendi tasarımda seçilen renkteki kase
function sepetGorseli(x) {
  if (x.tur === 'special') return `/konsept/${x.konsept}_g.jpg`
  const id = KASE_RENKLERI.find((r) => r.r === x.kaseRengi)?.id
  return id && RENKLI.includes(id) ? `/kase/${id}_g.jpg` : `/konsept/${x.konsept}_g.jpg`
}

const TESLIMAT_ANAHTAR = 'misk-teslimat-v1'
const teslimatOku = () => { try { return JSON.parse(localStorage.getItem(TESLIMAT_ANAHTAR)) || {} } catch { return {} } }

export function SepetCekmecesi() {
  const s = useStudio()
  const kayitli = useMemo(teslimatOku, [])
  const [asama, setAsama] = useState('sepet') // sepet | teslimat
  const [m, setM] = useState({ ad: '', soyad: '', eposta: '', tel: '', il: '', ilce: '', adres: '', postaKodu: '', ...kayitli })
  const [video, setVideo] = useState(true)
  const [onay, setOnay] = useState(false)
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [hata, setHata] = useState('')
  const alan = (k) => ({ value: m[k] ?? '', onChange: (e) => setM((x) => ({ ...x, [k]: e.target.value })) })
  const toplam = s.sepet.reduce((a, x) => a + x.fiyat * (x.miktar ?? 1), 0)
  const adetToplam = s.sepet.reduce((a, x) => a + (x.miktar ?? 1), 0)
  const telGecerli = /^(\+?90)?\s?0?5\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$/.test((m.tel || '').replace(/[()-]/g, '').trim())
  const epostaGecerli = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((m.eposta || '').trim())
  const teslimatTamam = m.ad.trim() && m.soyad.trim() && epostaGecerli && telGecerli && m.il.trim() && m.ilce.trim() && m.adres.trim().length >= 10
  useEffect(() => { if (!s.sepetAcik) { setAsama('sepet'); setHata('') } }, [s.sepetAcik])
  // özetteki "Satın al": sepet açılır ve doğrudan teslimat/ödeme adımına geçer
  useEffect(() => { const d = () => setAsama('teslimat'); window.addEventListener('misk-odeme', d); return () => window.removeEventListener('misk-odeme', d) }, [])

  const ode = async () => {
    setHata(''); setGonderiliyor(true)
    try {
      const { ad, soyad, eposta, tel, il, ilce, adres, postaKodu } = m
      try { localStorage.setItem(TESLIMAT_ANAHTAR, JSON.stringify({ ad, soyad, eposta, tel, il, ilce, adres, postaKodu })) } catch {}
      const r = await apiIstek('/api/siparis', { method: 'POST', body: JSON.stringify({ sozlesme: onay, musteri: { ...m, video }, sepet: s.sepet }) })
      try { sessionStorage.setItem('misk-son-siparis', JSON.stringify({ no: r.no, g: r.gizli })) } catch {}
      window.location.href = r.odemeUrl // iyzico'nun güvenli ödeme sayfası
    } catch (e) {
      setHata(e.message || 'Ödeme başlatılamadı'); setGonderiliyor(false)
    }
  }

  return (
    <>
      <div className={`cekmece-perde ${s.sepetAcik ? 'acik' : ''}`} onClick={() => s.setSepetAcik(false)} aria-hidden />
      <aside className={`cekmece ${s.sepetAcik ? 'acik' : ''}`} aria-hidden={!s.sepetAcik} aria-label="Sepet">
        <div className="cekmece-ust">
          <div>
            <p className="cekmece-marka">MISK · Candle Atelier</p>
            <h3>{asama === 'teslimat' ? 'Teslimat bilgileri' : 'Sepetin'}</h3>
          </div>
          <button className="cekmece-kapat" onClick={() => s.setSepetAcik(false)} aria-label="Kapat">✕</button>
        </div>

        {asama === 'sepet' && (s.sepet.length === 0 ? (
          <div className="bos">
            <p>Sepetin şimdilik boş.</p>
            <button className="dugme birincil" onClick={() => { s.setSepetAcik(false); git('konsept') }}>Koleksiyonları keşfet</button>
          </div>
        ) : (
          <ul className="sepet-liste">
            {s.sepet.map((x) => {
              const koku = KOKULAR.find((k) => k.id === x.koku)
              const kart = KARTLAR.find((k) => k.id === x.kart)
              return (
                <li key={x.uid}>
                  <img className="sepet-gorsel" src={yol(sepetGorseli(x))} alt="" />
                  <div className="sepet-bilgi">
                    <p className="sepet-ust">{x.tur === 'special' ? 'Misk Candle Special' : 'Senin tasarımın'}</p>
                    <b>{x.konseptAd}</b>
                    <small>Story N° {String(x.storyNo ?? 0).padStart(6, '0')}</small>
                    <small>{x.figurler.map((f) => FIGUR_ADLARI[f.id]).join(' · ')}</small>
                    <small>{koku?.ad ?? 'Koku seçilmedi'}{kart ? ` · ${kart.ad}` : ''}</small>
                    <div className="sepet-alt">
                      <div className="miktar kucuk">
                        <button aria-label="Azalt" onClick={() => s.setMiktar(x.uid, (x.miktar ?? 1) - 1)}>−</button>
                        <b>{x.miktar ?? 1}</b>
                        <button aria-label="Artır" onClick={() => s.setMiktar(x.uid, (x.miktar ?? 1) + 1)}>+</button>
                      </div>
                      <button className="kaldir" onClick={() => s.sepettenCikar(x.uid)}>Kaldır</button>
                    </div>
                  </div>
                  <span className="sepet-fiyat">{TL(x.fiyat * (x.miktar ?? 1))}</span>
                </li>
              )
            })}
          </ul>
        ))}

        {s.sepet.length > 0 && asama === 'sepet' && (
          <div className="odeme">
            <div className="odeme-satir"><span>Ara toplam · {adetToplam} kase</span><span>{TL(toplam)}</span></div>
            <div className="odeme-satir"><span>MISK hediye kutusu, kurdele ve mühürlü zarf</span><span>Dahil</span></div>
            <div className="odeme-satir"><span>Kargo</span><span>Ücretsiz</span></div>
            <div className="odeme-satir toplam-satir"><span>Toplam</span><b>{TL(toplam)}</b></div>
            <button className="dugme birincil tam odeme-dugme" onClick={() => setAsama('teslimat')}>Teslimat bilgilerine geç</button>
            <button className="dugme metin tam" onClick={() => { s.setSepetAcik(false); s.yeniTasarim(); git('konsept') }}>+ Bir kase daha tasarla</button>
          </div>
        )}

        {s.sepet.length > 0 && asama === 'teslimat' && (
          <div className="odeme teslimat">
            <button className="geri-don" onClick={() => setAsama('sepet')}>← Sepete dön</button>
            <div className="iki-alan">
              <label className="alan">Ad<input autoComplete="given-name" {...alan('ad')} /></label>
              <label className="alan">Soyad<input autoComplete="family-name" {...alan('soyad')} /></label>
            </div>
            <label className="alan">E-posta<input type="email" autoComplete="email" inputMode="email" {...alan('eposta')} placeholder="ornek@mail.com" /></label>
            <label className="alan">WhatsApp numaran
              <input inputMode="tel" autoComplete="tel" {...alan('tel')} placeholder="05xx xxx xx xx" />
              <small>Sipariş durumu ve kargo takibi bu numaraya WhatsApp'tan gelir.</small>
            </label>
            <div className="iki-alan">
              <label className="alan">İl<input autoComplete="address-level1" {...alan('il')} placeholder="İstanbul" /></label>
              <label className="alan">İlçe<input autoComplete="address-level2" {...alan('ilce')} placeholder="Kadıköy" /></label>
            </div>
            <label className="alan">Açık adres<textarea rows={3} autoComplete="street-address" {...alan('adres')} placeholder="Mahalle, cadde, sokak, bina ve daire no" /></label>
            <label className="alan">Posta kodu (isteğe bağlı)<input inputMode="numeric" autoComplete="postal-code" {...alan('postaKodu')} /></label>

            <label className="anahtar">
              <input type="checkbox" checked={video} onChange={(e) => setVideo(e.target.checked)} />
              <i aria-hidden /> <span>Kasemin hazırlanış videosunu da gönderin</span>
            </label>
            <label className="onay">
              <input type="checkbox" checked={onay} onChange={(e) => setOnay(e.target.checked)} />
              <i aria-hidden /> <span><a href={yol('/yasal/mesafeli-satis.html')} target="_blank" rel="noopener">Mesafeli satış sözleşmesini</a>, <a href={yol('/yasal/on-bilgilendirme.html')} target="_blank" rel="noopener">ön bilgilendirme formunu</a> ve <a href={yol('/yasal/kvkk.html')} target="_blank" rel="noopener">KVKK aydınlatma metnini</a> okudum, kabul ediyorum.</span>
            </label>
            <div className="odeme-satir toplam-satir"><span>Ödenecek tutar</span><b>{TL(toplam)}</b></div>
            {hata && <p className="odeme-hata" role="alert">{hata}</p>}
            <button className="dugme birincil tam odeme-dugme" disabled={!teslimatTamam || !onay || gonderiliyor} onClick={ode}>
              {gonderiliyor ? 'Güvenli ödeme sayfası açılıyor…' : `Güvenli ödeme · ${TL(toplam)}`}
            </button>
            <img className="odeme-logo" src={yol('/odeme/logo_band_colored.svg')} alt="iyzico ile Öde · Mastercard · Visa · American Express · Troy" />
            <p className="guven">Kart bilgilerin iyzico'nun güvenli ödeme sayfasında girilir; MISK kart bilgisi görmez ve saklamaz.</p>
          </div>
        )}
      </aside>
      <OdemeSonucu />
    </>
  )
}

// iyzico'dan dönüşte: sipariş sonucu (sunucudan doğrulanır), başarılıysa sepet boşalır
function OdemeSonucu() {
  const [d, setD] = useState(null)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    const no = p.get('siparis'), g = p.get('g'), sonuc = p.get('odeme')
    if (!no || !g || !sonuc) return
    window.history.replaceState(null, '', window.location.pathname)
    setD({ no, yukleniyor: true })
    apiIstek(`/api/siparis/${encodeURIComponent(no)}?g=${encodeURIComponent(g)}`)
      .then((r) => {
        const ok = r.durum !== 'odeme_bekliyor' && r.durum !== 'odeme_basarisiz' && r.durum !== 'iptal'
        if (ok) useStudio.getState().sepetiBosalt()
        setD({ ...r, ok })
      })
      .catch(() => setD({ no, ok: false, hata: true }))
  }, [])
  if (!d) return null
  return (
    <div className="odeme-sonuc-perde" role="dialog" aria-modal="true" aria-label="Sipariş sonucu">
      <div className="odeme-sonuc">
        <p className="cekmece-marka">MISK · Candle Atelier</p>
        {d.yukleniyor ? <h3>Ödemen kontrol ediliyor…</h3> : d.ok ? (
          <>
            <h3>Teşekkürler{d.ad ? `, ${d.ad}` : ''}. Kasen hazırlanmaya başlıyor.</h3>
            <p>Sipariş numaran <b>{d.no}</b>. {d.adet} kase · {TL(d.tutar)}</p>
            <p>Hazırlık ve kargo bilgileri WhatsApp'tan gelecek. Atölyemiz her kaseyi elde döküyor; kargoya verilmesi genellikle 3-5 iş günü sürer.</p>
          </>
        ) : (
          <>
            <h3>Ödeme tamamlanamadı</h3>
            <p>Kartından para çekilmedi. Sepetin olduğu gibi duruyor; tekrar deneyebilir ya da farklı bir kart kullanabilirsin.</p>
            {d.no && <p className="soluk">Sipariş denemesi: {d.no}</p>}
          </>
        )}
        {!d.yukleniyor && (
          <button className="dugme birincil tam odeme-dugme" onClick={() => { setD(null); if (!d.ok) useStudio.getState().setSepetAcik(true) }}>
            {d.ok ? 'Tamam' : 'Sepete dön'}
          </button>
        )}
      </div>
    </div>
  )
}

export function UstCubuk() {
  const { adim, sepet, setSepetAcik } = useStudio()
  const adet = sepet.reduce((a, x) => a + (x.miktar ?? 1), 0)
  return (
    <header className="ust">
      <div className="marka" onClick={() => git('konsept')} role="link" aria-label="Misk Candle ana sayfa">
        <span className="marka-ad">MISK</span>
        <span className="marka-alt"><i />Candle Atelier<i /></span>
      </div>
      <nav className="adimlar">
        {ADIMLAR.map((a, i) => (
          // Sepet adımı tek yerde: sepette ürün varken ve zaten bu adımdaysan sepet çekmecesini açar
          <button key={a.id} className={adim === a.id ? 'aktif' : ''}
            onClick={() => (a.id === 'sepet' && adim === 'sepet' && adet > 0 ? setSepetAcik(true) : git(a.id))}>
            <i>{i === 0 ? '·' : i}</i>{a.ad}{a.id === 'sepet' && adet > 0 && <b className="adim-sayi">{adet}</b>}
          </button>
        ))}
      </nav>
    </header>
  )
}

export default function Bolumler() {
  const setAdim = useStudio((s) => s.setAdim)
  useEffect(() => {
    const els = [...document.querySelectorAll('.bolum')]
    const obs = new IntersectionObserver(
      (girdiler) => {
        girdiler.forEach((g) => { if (g.isIntersecting) setAdim(g.target.dataset.adim) })
      },
      { threshold: 0.55 },
    )
    els.forEach((e) => obs.observe(e))
    return () => obs.disconnect()
  }, [setAdim])
  return (
    <main className="bolumler">
      <KonseptBolumu />
      <KaseBolumu />
      <FigurBolumu />
      <KokuBolumu />
      <NotBolumu />
      <SepetBolumu />
    </main>
  )
}
