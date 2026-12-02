import { create } from 'zustand'
import { GERCEK_FIGURLER } from './gercek_kareler'
import { KONSEPTLER, KASE_RENKLERI, KASELER, editorTasarimi, KARTLAR, YATAY_FIGURLER, kaseSecenekleri } from './data'

let uidSayac = 0
const SEPET_ANAHTAR = 'misk-sepet-v1'
const sepetOku = () => { try { return JSON.parse(localStorage.getItem(SEPET_ANAHTAR)) ?? [] } catch { return [] } }
const sepetYaz = (s) => { try { localStorage.setItem(SEPET_ANAHTAR, JSON.stringify(s)) } catch {} }
const yeniStory = () => 124 + Math.floor(Math.random() * 400)
const yeniUid = () => `f${Date.now().toString(36)}${(uidSayac++).toString(36)}`

const kaseRengiHex = (id) => KASE_RENKLERI.find((k) => k.id === id)?.r ?? KASE_RENKLERI[0].r

export const useStudio = create((set, get) => ({
  adim: 'konsept', // konsept | kase | figur | koku | not | sepet
  setAdim: (adim) => set({ adim }),

  // konsept rafı
  konsept: 0, // Love Story ile aç
  setKonsept: (i) => {
    const n = KONSEPTLER.length
    const k = ((i % n) + n) % n
    set({ konsept: k })
    // Special seçiliyken koleksiyon değişirse figürler, renk ve koku yeni koleksiyona göre yenilenir
    if (get().mod === 'special') get().specialSec()
  },

  // tasarım
  kaseAdet: 5,
  kaseRengi: KASE_RENKLERI[0].r,
  figurler: [], // {uid, id, x, z, rot, renk}
  secili: null, // yerleştirilmiş figür uid
  elde: null, // yerleştirilmeyi bekleyen figür id
  eldeRenk: '#efe6d6',
  koku: null,
  kart: KARTLAR[0].id,
  notMetni: '',
  hediye: true, // hediye mi, kendisi için mi
  setHediye: (hediye) => set({ hediye }),
  kime: '',
  kimden: '',

  setKase: (kaseAdet) =>
    set((s) => ({ kaseAdet, figurler: s.figurler.slice(0, kaseAdet), mod: 'ozel' })),
  setKaseRengi: (kaseRengi) => set({ kaseRengi, mod: 'ozel' }),
  figurAl: (id) => set((s) => (s.figurler.length >= s.kaseAdet ? {} : { elde: s.elde === id ? null : id, secili: null })),
  setEldeRenk: (eldeRenk) => set({ eldeRenk }),
  figurKoy: (x, z) =>
    set((s) => {
      if (!s.elde || s.figurler.length >= s.kaseAdet) return {}
      const f = { uid: yeniUid(), id: s.elde, x, z, rot: 0, yat: YATAY_FIGURLER.includes(s.elde) ? 1 : 0, renk: s.eldeRenk }
      const figurler = [...s.figurler, f]
      return { figurler, elde: figurler.length >= s.kaseAdet ? null : s.elde, secili: f.uid, mod: 'ozel' }
    }),
  figurSec: (uid) => set({ secili: uid, elde: null }),
  figurTasi: (uid, x, z) => set((s) => ({ figurler: s.figurler.map((f) => (f.uid === uid ? { ...f, x, z } : f)) })),
  figurYatir: (uid) => set((s) => ({ figurler: s.figurler.map((f) => (f.uid === uid ? { ...f, yat: f.yat ? 0 : 1 } : f)) })),
  figurDurus: (uid, rot, yat) => set((s) => ({ figurler: s.figurler.map((f) => (f.uid === uid ? { ...f, rot, yat } : f)) })),
  figurDondur: (uid, d) => set((s) => ({ figurler: s.figurler.map((f) => (f.uid === uid ? { ...f, rot: f.rot + d } : f)) })),
  // dik figürü kameraya doğru hafif eğ (figür net görünsün)
  figurEg: (uid) => set((s) => ({ figurler: s.figurler.map((f) => (f.uid === uid ? { ...f, egim: f.egim ? 0 : 0.42 } : f)) })),
  figurBoya: (uid, renk) => set((s) => ({ figurler: s.figurler.map((f) => (f.uid === uid ? { ...f, renk } : f)), eldeRenk: renk })),
  figurSil: (uid) => set((s) => ({ figurler: s.figurler.filter((f) => f.uid !== uid), secili: null, mod: 'ozel' })),
  temizle: () => set({ figurler: [], secili: null, elde: null, mod: 'ozel' }),

  setKoku: (koku) => set({ koku }),
  setKart: (kart) => set({ kart }),
  setNot: (notMetni) => set({ notMetni }),
  setKime: (kime) => set({ kime }),
  setKimden: (kimden) => set({ kimden }),

  // sipariş modu: 'ozel' = müşterinin tasarımı, 'special' = Misk Candle Special (hazır)
  mod: 'ozel',
  specialSec: () => {
    const s = get()
    const k = KONSEPTLER[s.konsept]
    set({
      mod: 'special', kaseAdet: 5, kaseRengi: kaseRengiHex(k.kaseRengi), figurler: editorTasarimi(k, 5, GERCEK_FIGURLER[k.id]),
      koku: k.koku, secili: null, elde: null,
    })
  },
  ozeleDon: () => set({ mod: 'ozel' }),
  yeniTasarim: () => set({
    mod: 'ozel', figurler: [], secili: null, elde: null, eldeRenk: '#efe6d6', koku: null, notMetni: '', kime: '', kimden: '', hediye: true,
    kaseAdet: 5, kaseRengi: (kaseSecenekleri(KONSEPTLER[get().konsept]?.id)[0] ?? KASE_RENKLERI[0]).r, kart: KARTLAR[0].id, storyNo: yeniStory(), eklendi: false,
  }),

  // sepet (tarayıcıda saklanır; sayfa yenilense de kalır)
  sepet: sepetOku(),
  sepetAcik: false,
  eklendi: false,
  setSepetAcik: (sepetAcik) => set({ sepetAcik }),
  storyNo: yeniStory(),
  tasarimSepete: (fiyat, miktar = 1) => {
    const s = get()
    const k = KONSEPTLER[s.konsept]
    const sepet = [...s.sepet, {
      uid: yeniUid(), tur: s.mod, konsept: k.id, konseptAd: k.en, storyNo: s.storyNo,
      baslik: s.mod === 'special' ? `Misk Candle Special · ${k.en}` : `${k.en} · senin tasarımın`,
      adet: s.kaseAdet, kaseRengi: s.kaseRengi, figurler: s.figurler, koku: s.koku, kart: s.kart,
      not: s.notMetni, kime: s.kime, kimden: s.kimden, fiyat, miktar,
    }]
    sepetYaz(sepet)
    set({ sepet, sepetAcik: true, eklendi: true })
  },
  setMiktar: (uid, miktar) => {
    const sepet = get().sepet.map((x) => (x.uid === uid ? { ...x, miktar: Math.max(1, Math.min(20, miktar)) } : x))
    sepetYaz(sepet)
    set({ sepet })
  },
  sepetiBosalt: () => { sepetYaz([]); set({ sepet: [] }) },
  sepettenCikar: (uid) => {
    const sepet = get().sepet.filter((x) => x.uid !== uid)
    sepetYaz(sepet)
    set({ sepet })
  },
}))

export const kaseOlcusu = (adet) => KASELER.find((k) => k.adet === adet)
