import { useEffect } from 'react'

// Masaüstünde fare tekerleği / touchpad: bir hareket = bir bölüm. Sayfa iki bölüm arasında "arafta" kalmaz.
// Panel içinde kaydırılabilir bir alan varsa (koku listesi, özet) önce o kayar; ucuna gelince sayfa geçer.
function icKaydirilabilir(el, yon) {
  while (el && el !== document.body && el !== document.documentElement) {
    const s = getComputedStyle(el)
    if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 2) {
      if (yon > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 2) return true
      if (yon < 0 && el.scrollTop > 2) return true
    }
    el = el.parentElement
  }
  return false
}

export function useSayfaKaydir() {
  useEffect(() => {
    // her açılış ilk adımdan başlar (tarayıcı eski kaydırma yerini iki adımın arasına geri getirmesin)
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    if (!location.hash) window.scrollTo(0, 0)
    const masaustu = window.matchMedia('(min-width: 761px) and (pointer: fine)')
    let kilit = 0
    let birikim = 0
    let sifirla = 0

    const bolumler = () => [...document.querySelectorAll('.bolum')]
    const simdiki = () => {
      const y = window.scrollY
      let en = 0, fark = Infinity
      bolumler().forEach((b, i) => { const d = Math.abs(b.offsetTop - y); if (d < fark) { fark = d; en = i } })
      return en
    }
    const git = (i) => {
      const b = bolumler()[i]
      if (!b) return
      kilit = performance.now() + 850
      window.scrollTo({ top: b.offsetTop, behavior: 'smooth' })
    }

    const tekerlek = (e) => {
      if (!masaustu.matches || e.ctrlKey) return
      if (document.querySelector('.cekmece.acik, .paylas-arka')) return // sepet / paylaş açıkken karışma
      const yon = Math.sign(e.deltaY)
      if (!yon || icKaydirilabilir(e.target, yon)) return
      e.preventDefault()
      const simdi = performance.now()
      // touchpad ataleti: kilit sürerken gelen olaylar kilidi biraz uzatır, ikinci sayfaya atlamaz
      if (simdi < kilit) { kilit = Math.max(kilit, simdi + 140); return }
      birikim += e.deltaY
      clearTimeout(sifirla)
      sifirla = setTimeout(() => { birikim = 0 }, 180)
      if (Math.abs(birikim) < 30) return // touchpad'deki küçük titremeler
      birikim = 0
      const n = bolumler().length
      git(Math.max(0, Math.min(n - 1, simdiki() + yon)))
    }

    // klavye ile de bölüm bölüm
    const tus = (e) => {
      if (!masaustu.matches || /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return
      const yon = ['PageDown', 'ArrowDown', ' '].includes(e.key) ? 1 : ['PageUp', 'ArrowUp'].includes(e.key) ? -1 : 0
      if (!yon) return
      e.preventDefault()
      if (performance.now() < kilit) return
      git(Math.max(0, Math.min(bolumler().length - 1, simdiki() + yon)))
    }

    // dokunmatik/mobil: parmak kalkıp kaydırma durunca sayfa en yakın adıma oturur (iki bölüm arasında kalmaz)
    let dokunuyor = false, bekle = 0
    // yazı alanı odaktayken (telefon klavyesi açık) ya da ekran boyu yeni değiştiyse sayfa yerinden oynatılmaz
    let yazarken = false, boyDegisti = 0
    const yaziMi = (el) => !!el && /INPUT|TEXTAREA|SELECT/.test(el.tagName)
    const odak = (e) => { if (yaziMi(e.target)) { yazarken = true; document.documentElement.classList.add('yaziyor') } }
    const odakBitti = () => { yazarken = false; boyDegisti = performance.now() + 900; document.documentElement.classList.remove('yaziyor') }
    const boyut = () => { boyDegisti = performance.now() + 900; clearTimeout(bekle); bekle = setTimeout(otur, 1000) }
    const otur = () => {
      if (yazarken || yaziMi(document.activeElement) || performance.now() < boyDegisti || document.documentElement.classList.contains('not-yaziyor') || document.documentElement.classList.contains('not-odak')) return
      if (masaustu.matches || dokunuyor || performance.now() < kilit) return
      if (document.querySelector('.cekmece.acik, .paylas-arka')) return
      const y = window.scrollY
      const b = bolumler()[simdiki()]
      if (b && Math.abs(b.offsetTop - y) > 2) { kilit = performance.now() + 700; window.scrollTo({ top: b.offsetTop, behavior: 'smooth' }) }
    }
    const kaydi = () => { clearTimeout(bekle); bekle = setTimeout(otur, 160) }
    const dBas = () => { dokunuyor = true }
    const dBit = () => { dokunuyor = false; kaydi() }
    window.addEventListener('scroll', kaydi, { passive: true })
    window.addEventListener('touchstart', dBas, { passive: true })
    window.addEventListener('touchend', dBit, { passive: true })
    window.addEventListener('touchcancel', dBit, { passive: true })

    window.addEventListener('focusin', odak)
    window.addEventListener('focusout', odakBitti)
    window.addEventListener('resize', boyut)
    window.visualViewport?.addEventListener('resize', boyut)
    window.addEventListener('wheel', tekerlek, { passive: false })
    window.addEventListener('keydown', tus)
    return () => {
      window.removeEventListener('focusin', odak); window.removeEventListener('focusout', odakBitti); window.removeEventListener('resize', boyut); window.visualViewport?.removeEventListener('resize', boyut)
      window.removeEventListener('wheel', tekerlek); window.removeEventListener('keydown', tus); clearTimeout(sifirla); clearTimeout(bekle)
      window.removeEventListener('scroll', kaydi); window.removeEventListener('touchstart', dBas); window.removeEventListener('touchend', dBit); window.removeEventListener('touchcancel', dBit)
    }
  }, [])
}
