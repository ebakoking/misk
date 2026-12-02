// MiskCandle taslak verisi. Fiyatlar TASLAK; gerçek maliyetle güncellenecek.

// mumun üstüne yatık (rölyef gibi) konan figürler; diğerleri dik durur. Kullanıcı tek dokunuşla değiştirebilir.
export const YATAY_FIGURLER = ['yildiz', 'ay', 'papatya', 'cicek', 'yaprak', 'deniz_yildizi', 'deniz_kabugu', 'kurabiye', 'limon', 'kahve_cekirdegi', 'lokum', 'mektup', 'kurdele', 'kemik', 'isim_plakasi', 'pati', 'kelebek', 'makaron', 'cikolata', 'jelibon', 'seker']
export const FIGUR_ADLARI = {
  kalp: 'Kalp', yildiz: 'Yıldız', ay: 'Ay', gul: 'Gül', papatya: 'Papatya', lale: 'Lale', cicek: 'Çiçek',
  sakayik: 'Şakayık', lavanta: 'Lavanta', aycicegi: 'Ayçiçeği', mantar: 'Mantar', agac: 'Minik ağaç',
  cam_agaci: 'Çam ağacı', kozalak: 'Kozalak', palamut: 'Meşe palamudu', yaprak: 'Yaprak', kulube: 'Orman kulübesi',
  deniz_yildizi: 'Deniz yıldızı', mercan: 'Mercan', denizati: 'Denizatı', deniz_kabugu: 'Deniz kabuğu',
  balik: 'Balık', kaplumbaga: 'Kaplumbağa', inci: 'İnci', kruvasan: 'Kruvasan', makaron: 'Makaron',
  donut: 'Donut', cupcake: 'Cupcake', kurabiye: 'Kurabiye', tart: 'Tart', kaktus: 'Kaktüs', sukulent: 'Sukulent',
  kaya: 'Kaya', bulut: 'Bulut', gezegen: 'Gezegen', saturn: 'Satürn', goktasi: 'Göktaşı', kristal: 'Kristal',
  iksir: 'İksir şişesi', kazan: 'Küçük kazan', gotik_cicek: 'Gotik çiçek', balkabagi: 'Balkabağı',
  kestane: 'Kestane', elma: 'Elma', cilek: 'Çilek', kiraz: 'Kiraz', uzum: 'Üzüm', limon: 'Limon',
  seftali: 'Şeftali', zeytin: 'Zeytin dalı', portakal: 'Portakal', amfora: 'Amfora', fincan: 'Fincan',
  kahve_cekirdegi: 'Kahve çekirdeği', moka: 'Moka pot', lolipop: 'Lolipop', seker: 'Şekerleme',
  cikolata: 'Çikolata', lokum: 'Lokum', jelibon: 'Jelibon', tas: 'Zen taşları', bonsai: 'Bonsai',
  sakura: 'Sakura', fener: 'Taş fener', peri_evi: 'Peri evi', kelebek: 'Kelebek', kopek: 'Köpek',
  kedi: 'Kedi', pati: 'Pati', kemik: 'Kemik', isim_plakasi: 'İsim plakası', kitap: 'Kitap', gozluk: 'Gözlük',
  mum: 'Küçük mum', daktilo: 'Daktilo', kuzgun: 'Kuzgun', anahtar: 'Antika anahtar', saat: 'Cep saati',
  mumluk: 'Mumluk', kafatasi: 'Kafatası', pasta_dilimi: 'Pasta dilimi', kurdele: 'Kurdele', hediye: 'Hediye paketi',
  rakam: 'Rakam', domates: 'Domates', havuc: 'Havuç', patlican: 'Patlıcan', misir: 'Mısır', sepet: 'Sepet',
  ananas: 'Ananas', flamingo: 'Flamingo', palmiye: 'Palmiye', hindistan_cevizi: 'Hindistan cevizi',
  tropik_cicek: 'Tropik çiçek', dinozor: 'Dinozor', yumurta: 'Dino yumurtası', volkan: 'Volkan', fosil: 'Fosil',
  siyah_gul: 'Siyah gül', yarasa: 'Yarasa', yuzuk_kutusu: 'Yüzük kutusu', mektup: 'Mektup', ask_kilidi: 'Aşk kilidi',
  ev: 'Ev', kardan_adam: 'Kardan adam', kar_tanesi: 'Kar tanesi', geyik: 'Geyik',
}

// figürlerin balmumu renkleri
export const MUM_RENKLERI = [
  { ad: 'Krem', r: '#efe6d6' }, { ad: 'Kar', r: '#f7f5f0' }, { ad: 'Pudra', r: '#ecc4be' },
  { ad: 'Gül kurusu', r: '#c98b8b' }, { ad: 'Kırmızı', r: '#b8323c' }, { ad: 'Bordo', r: '#6c1d29' },
  { ad: 'Lavanta', r: '#b9a8cf' }, { ad: 'Gök', r: '#a9c3d9' }, { ad: 'Gece', r: '#2a3552' },
  { ad: 'Adaçayı', r: '#a7b394' }, { ad: 'Zeytin', r: '#6f7650' }, { ad: 'Bal', r: '#e2b45c' },
  { ad: 'Hardal', r: '#c99a2e' }, { ad: 'Turuncu', r: '#e0874a' }, { ad: 'Terracotta', r: '#b3643f' },
  { ad: 'Çikolata', r: '#5a3a2a' }, { ad: 'Siyah', r: '#1c1a1b' }, { ad: 'Altın', r: '#cfae6a' },
]

export const KASE_RENKLERI = [
  { id: 'krem', ad: 'Krem', r: '#e9e1d3' }, { id: 'kum', ad: 'Kum', r: '#d6c3a5' },
  { id: 'pudra', ad: 'Pudra', r: '#dcb3ab' }, { id: 'bordo', ad: 'Bordo', r: '#5a1822' },
  { id: 'adacayi', ad: 'Adaçayı', r: '#9aa58c' }, { id: 'lavanta', ad: 'Lavanta', r: '#a99cbd' },
  { id: 'kil', ad: 'Kil', r: '#b8714f' }, { id: 'gece', ad: 'Gece', r: '#26211f' },
]

// koleksiyon başına sınırlı ve uyumlu seçim: en fazla 3 kase rengi, 5 figür rengi (ilki "Doğal": figürün kendi rengi)
// Not: tedarikçi renk kodları araştırması sonrası (filament + mum boyası) bu tonlar güncellenecek.
const M = Object.fromEntries(MUM_RENKLERI.map((x) => [x.ad, x]))
const fp = (...adlar) => [{ ad: 'Doğal', r: '#efe6d6' }, ...adlar.map((a) => M[a])]
export const PALETLER = {
  love: { kase: ['bordo', 'pudra', 'krem'], figur: fp('Pudra', 'Gül kurusu', 'Kırmızı', 'Altın') },
  moon: { kase: ['gece', 'lavanta', 'krem'], figur: fp('Kar', 'Lavanta', 'Gök', 'Altın') },
  forest: { kase: ['adacayi', 'kum', 'gece'], figur: fp('Adaçayı', 'Zeytin', 'Bal', 'Çikolata') },
  flower: { kase: ['pudra', 'krem', 'lavanta'], figur: fp('Pudra', 'Lavanta', 'Adaçayı', 'Bal') },
  orchard: { kase: ['pudra', 'krem', 'kil'], figur: fp('Kırmızı', 'Turuncu', 'Bal', 'Adaçayı') },
  autumn: { kase: ['kil', 'kum', 'bordo'], figur: fp('Turuncu', 'Terracotta', 'Hardal', 'Çikolata') },
  winter: { kase: ['krem', 'gece', 'adacayi'], figur: fp('Kar', 'Gök', 'Altın', 'Kırmızı') },
  sea: { kase: ['kum', 'krem', 'gece'], figur: fp('Kar', 'Gök', 'Pudra', 'Altın') },
  birthday: { kase: ['lavanta', 'pudra', 'krem'], figur: fp('Pudra', 'Lavanta', 'Bal', 'Altın') },
  coffee: { kase: ['gece', 'kum', 'kil'], figur: fp('Bal', 'Terracotta', 'Çikolata', 'Kar') },
}
const VARSAYILAN_PALET = { kase: ['krem', 'kum', 'pudra'], figur: fp('Pudra', 'Adaçayı', 'Bal', 'Altın') }
export const paletBul = (id) => PALETLER[id] ?? VARSAYILAN_PALET
export const kaseSecenekleri = (id) => paletBul(id).kase.map((k) => KASE_RENKLERI.find((x) => x.id === k)).filter(Boolean)

export const KASELER = [
  { adet: 5, olcu: '196 × 106 mm', derinlik: '59 mm', fiyat: 950, desi: 1, gram: '~600 g', a: 0.098, b: 0.053 },
]

export const KOKULAR = [
  { id: 'kokusuz', ad: 'Kokusuz', kucuk: true, notalar: 'Saf soya mumu · alerji dostu', aciklama: 'Koku hassasiyeti olanlar için.', hikaye: 'Bazen en güzel koku hiç koku olmamasıdır. Alerjisi ya da koku hassasiyeti olanlar için saf, yumuşak soya mumu; sadece ışık ve sıcaklık.', renk: '#efe7da' },
  { id: 'vanilya', ad: 'Vanilya & Kehribar', notalar: 'Madagaskar vanilyası · kehribar · tonka', aciklama: 'Sıcak, yumuşak ve sarıcı. Odayı battaniye gibi saran, en çok sevilen hediye kokusu.', hikaye: 'Kışın ilk karı yağarken annenin mutfağından gelen o sıcaklık. Kehribarın yumuşaklığı vanilyaya karışır; ev, bir anda daha çok ev olur.', renk: '#e8cf9e' },
  { id: 'gul', ad: 'Gül & Şakayık', notalar: 'Isparta gülü · şakayık · beyaz misk', aciklama: 'Taze kesilmiş bir buket. Romantik ama ağır değil.', hikaye: 'Isparta\'da şafakta toplanan güller, sabah çiyi daha kurumadan. Şakayık ona tazelik, beyaz misk tene yakın bir yumuşaklık katar.', renk: '#e7b3b6' },
  { id: 'sandal', ad: 'Sandal Ağacı & Misk', notalar: 'Sandal ağacı · beyaz misk · sedir', aciklama: 'Kadifemsi, odunsu ve sakin. Akşamları kitapla iyi gider.', hikaye: 'Eski bir kütüphanenin ahşap rafları, sayfaları çevrilen bir kitap. Sandal ağacı sakinleştirir, misk akşamı uzatır.', renk: '#c9a98a' },
  { id: 'lavanta', ad: 'Lavanta & Bergamot', notalar: 'Lavanta · bergamot · adaçayı', aciklama: 'Uyku öncesi rahatlatan, temiz ve aromatik.', hikaye: 'Provence\'ta gün batımı, rüzgârda sallanan mor tarlalar. Bergamotun ferahlığıyla zihni susturan, uykuya davet eden bir koku.', renk: '#b8acd3' },
  { id: 'tarcin', ad: 'Tarçın & Portakal', notalar: 'Tarçın · portakal kabuğu · karanfil', aciklama: 'Kış akşamlarının kokusu. Yılbaşı kaseleri için birebir.', hikaye: 'Yılbaşı gecesi fırından çıkan kurabiyeler, soyulan portakalın kabuğu. Tarçın ve karanfil, kalabalık sofraların sıcaklığını taşır.', renk: '#d59a62' },
  { id: 'kahve', ad: 'Kahve & Karamel', notalar: 'Kavrulmuş kahve · karamel · vanilya', aciklama: 'Sabah kahvesi kadar uyandırıcı, tatlı bir dokunuşla.', hikaye: 'Pazar sabahı, yeni kavrulmuş çekirdeklerin kokusu ve karamelin tatlılığı. Güne yavaş başlamanın kokusu.', renk: '#a57c5e' },
  { id: 'beyazcay', ad: 'Beyaz Çay & Zambak', notalar: 'Beyaz çay · zambak · armut', aciklama: 'Hafif, ferah ve pudralı. Kokuya hassas olanlar için.', hikaye: 'Bir Japon çay bahçesinde sessiz bir öğleden sonra. Beyaz çay ve zambak, havayı hafifletir; armut tatlı bir dokunuş bırakır.', renk: '#e6e4d4' },
  { id: 'deniz', ad: 'Deniz Tuzu & Ada Çayı', notalar: 'Deniz tuzu · ada çayı · bergamot', aciklama: 'Ege kıyısında bir sabah. Temiz ve havadar.', hikaye: 'Ege\'de bir sabah, ıslak taşlar ve tuzlu rüzgâr. Ada çayı ve bergamot, pencereyi denize açmış gibi ferahlatır.', renk: '#b9d0d4' },
]

export const KARTLAR = [
  { id: 'fildisi', ad: 'Fildişi & altın varak', aciklama: 'Pamuk kâğıdı, yırtık kenar, çift varak çerçeve', zemin: '#f3ece0', yazi: '#3a2e26', vurgu: '#9a7a3e', cerceve: 'varak', varakYazi: true, deckle: true, fiyat: 0 },
  { id: 'bordo', ad: 'Bordo & mum mühür', aciklama: 'Kadife dokulu bordo, altın yazı, el basması mühür', zemin: '#4a0f1a', yazi: '#f3e3c8', vurgu: '#d9b46a', koyu: true, cerceve: 'varak', varakYazi: true, muhur: true, fiyat: 0 },
  { id: 'gece', ad: 'Gece mavisi & yıldız varak', aciklama: 'Lacivert kart, altın takımyıldız', zemin: '#141c36', yazi: '#efe3c8', vurgu: '#d4b06a', koyu: true, cerceve: 'varak', varakYazi: true, fiyat: 0 },
  { id: 'cicek', ad: 'Preslenmiş çiçek', aciklama: 'El yapımı kâğıt, gerçek kurutulmuş çiçek', zemin: '#f2e8df', yazi: '#4a3434', vurgu: '#a8707b', cerceve: 'kabartma', deckle: true, fiyat: 0 },
  { id: 'siyah', ad: 'Siyah & yaldız kenar', aciklama: 'Kalın siyah karton, kenarı altın yaldızlı', zemin: '#141213', yazi: '#efe6d6', vurgu: '#d6b470', koyu: true, varakYazi: true, fiyat: 0 },
]
// not kartı: harfler ve boşluklar dahil en fazla bu kadar karakter (kartta zarif, okunur boyutta kalır)
export const NOT_KARAKTER_SINIRI = 180

// Sahne temaları: a = en derin ton, b = ipek kıvrımların orta tonu, c = metalik ışık (vurgu),
// isik = sahne ışığı, parcacik = ortam efekti, gorsel = Higgsfield arka planı (varsa)
const T = (a, b, c, isik, parcacik, pr, gorsel) => ({ a, b, c, isik, parcacik, pr, gorsel })

// tüm koleksiyon fikirleri; sitede şimdilik seçilmiş 10 tanesi yayında
export const TUM_KONSEPTLER = [
  { no: '01', id: 'orchard', en: 'My Little Orchard', hikaye: 'Yaz sabahı toplanmış çilekler, kirazlar ve bal rengi şeftaliler. Tatlı, taze ve neşeli bir küçük bahçe.', kahraman: 'cilek', figurler: ['cilek', 'uzum', 'kiraz', 'limon', 'seftali', 'elma', 'portakal', 'sepet', 'yaprak', 'cicek', 'kalp', 'papatya', 'domates', 'havuc', 'misir'], palet: ['#b8323c', '#7a4a7e', '#efe6d6', '#e2b45c', '#a7b394'], koku: 'beyazcay', kaseRengi: 'krem', tema: T('#1c0a0d', '#5c1a24', '#f0b9a0', '#ffd9c4', 'toz', '#ffd2b0', 'orchard') },
  { no: '02', id: 'flower', en: 'Forever Flower Garden', hikaye: 'Hiç solmayacak bir buket: gül, şakayık, lavanta. Sevdiğin birine "her zaman" demenin en zarif yolu.', kahraman: 'gul', figurler: ['gul', 'lale', 'sakayik', 'papatya', 'lavanta', 'aycicegi', 'cicek', 'sakura', 'kelebek', 'yaprak', 'kalp', 'kurdele', 'tropik_cicek', 'sukulent', 'sepet'], palet: ['#ecc4be', '#c98b8b', '#f7f5f0', '#b9a8cf', '#a7b394'], koku: 'gul', kaseRengi: 'pudra', tema: T('#1a0c12', '#6b3346', '#f3c9cf', '#ffe0e6', 'yaprak_pembe', '#f6c3cf', 'flower') },
  { no: '03', id: 'forest', en: 'Enchanted Forest', hikaye: 'Sisli bir ormanın derinliğinde saklı bir kulübe, mantarlar ve ateş böcekleri. Masalsı ve huzurlu.', kahraman: 'mantar', figurler: ['mantar', 'agac', 'cam_agaci', 'kozalak', 'palamut', 'yaprak', 'kulube', 'peri_evi', 'kelebek', 'kaya', 'yildiz', 'ay', 'bonsai', 'fener', 'tas'], palet: ['#b3643f', '#6f7650', '#efe6d6', '#a7b394', '#5a3a2a'], koku: 'sandal', kaseRengi: 'adacayi', tema: T('#050f0b', '#173d2c', '#c9b46a', '#d8f0c8', 'atesbocegi', '#f2e38a', 'forest') },
  { no: '04', id: 'sea', en: 'Under the Sea', hikaye: 'Dalgaların altındaki sessiz dünya: mercanlar, deniz kabukları ve bir inci. Denizi özleyenlere.', kahraman: 'deniz_yildizi', figurler: ['deniz_yildizi', 'mercan', 'denizati', 'deniz_kabugu', 'balik', 'kaplumbaga', 'inci', 'kaya', 'kalp', 'yildiz', 'palmiye', 'flamingo', 'hindistan_cevizi', 'tas', 'amfora'], palet: ['#e0874a', '#ecc4be', '#a9c3d9', '#f7f5f0', '#2a3552'], koku: 'deniz', kaseRengi: 'krem', tema: T('#03111a', '#0d4a5c', '#9fe3e0', '#c8f2ff', 'kabarcik', '#bff4ff', 'sea') },
  { no: '05', id: 'bakery', en: 'Little French Bakery', hikaye: 'Paris\'te bir sabah: kruvasan, makaron ve kahve. Tatlıya düşkün olanlar için sıcacık bir vitrin.', kahraman: 'kruvasan', figurler: ['kruvasan', 'makaron', 'donut', 'cupcake', 'kurabiye', 'tart', 'pasta_dilimi', 'fincan', 'kahve_cekirdegi', 'cilek', 'kalp', 'kurdele'], palet: ['#e2b45c', '#ecc4be', '#b9a8cf', '#5a3a2a', '#efe6d6'], koku: 'vanilya', kaseRengi: 'pudra', tema: T('#160c08', '#5a3a2c', '#f1cf9c', '#ffe6c8', 'toz', '#ffe2b8') },
  { no: '06', id: 'desert', en: 'Desert Bloom', hikaye: 'Kuraklıkta bile açan çiçekler. Sabrın ve dayanıklılığın küçük bir anıtı.', kahraman: 'kaktus', figurler: ['kaktus', 'sukulent', 'kaya', 'cicek', 'tropik_cicek', 'tas', 'yaprak', 'kelebek', 'yildiz', 'ay'], palet: ['#a7b394', '#6f7650', '#e0874a', '#ecc4be', '#d6c3a5'], koku: 'sandal', kaseRengi: 'kil', tema: T('#170b06', '#7a3a22', '#f2b77c', '#ffd4a8', 'toz', '#ffc98c') },
  { no: '07', id: 'moon', en: 'Moon & Stars', hikaye: 'Gece boyu yanında olacağının sözü. Ay, yıldızlar ve gezegenlerle dolu küçük bir gökyüzü.', kahraman: 'ay', figurler: ['ay', 'yildiz', 'gezegen', 'saturn', 'bulut', 'goktasi', 'kristal', 'kalp', 'inci', 'mum', 'fener', 'mumluk', 'kelebek', 'kitap', 'saat'], palet: ['#f7f5f0', '#cfae6a', '#a9c3d9', '#2a3552', '#b9a8cf'], koku: 'lavanta', kaseRengi: 'gece', tema: T('#03040f', '#141c4a', '#d8bf80', '#c8d4ff', 'yildiz', '#fff3d6', 'moon') },
  { no: '08', id: 'witch', en: "Witch's Garden", hikaye: 'Kristaller, iksir şişeleri ve dolunay. Biraz büyü, biraz gizem, bolca karakter.', kahraman: 'kristal', figurler: ['kristal', 'mantar', 'iksir', 'kazan', 'ay', 'gotik_cicek', 'yildiz', 'kuzgun', 'mum', 'kitap', 'anahtar', 'yarasa'], palet: ['#b9a8cf', '#2a3552', '#6f7650', '#1c1a1b', '#cfae6a'], koku: 'lavanta', kaseRengi: 'gece', tema: T('#08040f', '#38205a', '#c6a8ff', '#d6c0ff', 'atesbocegi', '#d8b8ff') },
  { no: '09', id: 'autumn', en: 'Cozy Autumn', hikaye: 'Yağmurlu bir öğleden sonra, örgü bir battaniye ve sıcak bir fincan. Sonbaharın en sıcak hâli.', kahraman: 'balkabagi', figurler: ['balkabagi', 'kestane', 'yaprak', 'kozalak', 'elma', 'mantar', 'palamut', 'fincan', 'mum', 'kurabiye', 'kitap', 'fener', 'misir', 'saat', 'kedi'], palet: ['#e0874a', '#b3643f', '#c99a2e', '#5a3a2a', '#efe6d6'], koku: 'tarcin', kaseRengi: 'kil', tema: T('#140803', '#6b2c10', '#f0a95a', '#ffc58a', 'yaprak', '#e88a3c', 'autumn') },
  { no: '10', id: 'winter', en: 'Winter Wonderland', hikaye: 'Dışarıda kar yağarken içeride sıcacık bir ev. Yılbaşının en masalsı hediyesi.', kahraman: 'cam_agaci', figurler: ['cam_agaci', 'kardan_adam', 'kar_tanesi', 'ev', 'geyik', 'hediye', 'yildiz', 'kurabiye', 'mum', 'kurdele', 'kalp', 'fener', 'mumluk', 'saat', 'kitap'], palet: ['#f7f5f0', '#6f7650', '#b8323c', '#cfae6a', '#a9c3d9'], koku: 'tarcin', kaseRengi: 'krem', tema: T('#040812', '#1c3352', '#e4eefc', '#e2ecff', 'kar', '#ffffff', 'winter') },
  { no: '11', id: 'love', en: 'Love Story', hikaye: 'İlk mektuptan yüzük kutusuna kadar bir aşkın hikâyesi. Sevgililer günü ve yıl dönümleri için.', kahraman: 'kalp', figurler: ['kalp', 'gul', 'yuzuk_kutusu', 'mektup', 'ask_kilidi', 'kurdele', 'lale', 'papatya', 'inci', 'yildiz', 'ay', 'sakayik', 'hediye', 'cikolata', 'mum'], palet: ['#b8323c', '#ecc4be', '#f7f5f0', '#6c1d29', '#cfae6a'], koku: 'gul', kaseRengi: 'bordo', tema: T('#150307', '#6e0f22', '#f0a08c', '#ffc2c8', 'yaprak_pembe', '#e0485c', 'love') },
  { no: '12', id: 'coffee', en: "Coffee Lover's World", hikaye: 'Günün en güzel ilk yudumu: fincan, moka pot ve taze kruvasan. Kahvesiz olmayanlara.', kahraman: 'fincan', figurler: ['fincan', 'kahve_cekirdegi', 'kruvasan', 'moka', 'kurabiye', 'kitap', 'kalp', 'donut', 'makaron', 'mum', 'cikolata', 'tart', 'saat', 'gozluk', 'daktilo'], palet: ['#5a3a2a', '#efe6d6', '#c99a2e', '#b3643f', '#1c1a1b'], koku: 'kahve', kaseRengi: 'kum', tema: T('#0f0806', '#4a2e22', '#d9a878', '#ffd2a6', 'buhar', '#ffffff', 'coffee') },
  { no: '13', id: 'candy', en: 'Sweet Candy Shop', hikaye: 'Çocukluğun renkli kavanozları: lolipoplar, jelibonlar, lokumlar. Neşe dolu bir sürpriz.', kahraman: 'lolipop', figurler: ['seker', 'lolipop', 'jelibon', 'cikolata', 'lokum', 'kalp', 'donut', 'cupcake', 'makaron', 'yildiz', 'kurdele'], palet: ['#ecc4be', '#b9a8cf', '#a9c3d9', '#e2b45c', '#b8323c'], koku: 'vanilya', kaseRengi: 'pudra', tema: T('#14060f', '#5e2350', '#ffb3dc', '#ffd0f0', 'sim', '#ffc2ea') },
  { no: '14', id: 'med', en: 'Mediterranean Escape', hikaye: 'Limon ağaçları, zeytin dalları ve masmavi bir kapı. Bir yaz tatilinin kokusu.', kahraman: 'limon', figurler: ['limon', 'zeytin', 'amfora', 'deniz_kabugu', 'portakal', 'cicek', 'deniz_yildizi', 'balik', 'papatya', 'yaprak', 'kaya'], palet: ['#e2b45c', '#6f7650', '#a9c3d9', '#f7f5f0', '#e0874a'], koku: 'deniz', kaseRengi: 'krem', tema: T('#03101c', '#11466e', '#f4d27a', '#fff0cc', 'toz', '#fff2c4') },
  { no: '15', id: 'zen', en: 'Japanese Zen Garden', hikaye: 'Taşlar, bonsai ve sakura. Bir nefeslik sessizlik isteyenler için sade ve dingin.', kahraman: 'bonsai', figurler: ['tas', 'bonsai', 'sakura', 'fener', 'kaya', 'yaprak', 'ay', 'kelebek', 'mum', 'kristal'], palet: ['#ecc4be', '#a7b394', '#d6c3a5', '#1c1a1b', '#f7f5f0'], koku: 'beyazcay', kaseRengi: 'kum', tema: T('#0b0b0c', '#3a3234', '#f2c4cc', '#ffe6ea', 'yaprak_pembe', '#f7c7d2') },
  { no: '16', id: 'fairy', en: 'Fairy Village', hikaye: 'Mantarların altında minik kapılar, kelebekler ve yıldız tozu. Hayal gücü geniş olanlara.', kahraman: 'peri_evi', figurler: ['peri_evi', 'mantar', 'kelebek', 'cicek', 'yildiz', 'kulube', 'ay', 'papatya', 'sakura', 'kristal', 'agac'], palet: ['#b9a8cf', '#ecc4be', '#a7b394', '#e2b45c', '#f7f5f0'], koku: 'gul', kaseRengi: 'lavanta', tema: T('#0a0612', '#3e2a5e', '#f3d98c', '#f0d8ff', 'atesbocegi', '#fff0a8') },
  { no: '17', id: 'pet', en: "My Pet's Garden", hikaye: 'Evin en sevilen üyesine: pati, kemik ve onun adı. Dostluğun en tatlı hâli.', kahraman: 'pati', figurler: ['kopek', 'kedi', 'pati', 'kemik', 'kalp', 'isim_plakasi', 'yildiz', 'kurdele', 'cicek', 'ev'], palet: ['#d6c3a5', '#5a3a2a', '#efe6d6', '#a9c3d9', '#c98b8b'], koku: 'beyazcay', kaseRengi: 'adacayi', tema: T('#0d0b08', '#3f3626', '#e8cf9e', '#ffe9c8', 'toz', '#ffe9c8') },
  { no: '18', id: 'book', en: "Book Lover's Corner", hikaye: 'Bir fincan kahve, yarım kalmış bir roman ve gözlük. Kitap kurtlarına sessiz bir selam.', kahraman: 'kitap', figurler: ['kitap', 'gozluk', 'fincan', 'mum', 'daktilo', 'yildiz', 'ay', 'kahve_cekirdegi', 'mektup', 'saat', 'anahtar'], palet: ['#6c1d29', '#2a3552', '#efe6d6', '#5a3a2a', '#cfae6a'], koku: 'sandal', kaseRengi: 'bordo', tema: T('#0e0806', '#3b2418', '#e2b06a', '#ffd7a0', 'toz', '#ffcf8a') },
  { no: '19', id: 'academia', en: 'Dark Academia', hikaye: 'Mum ışığında eski bir kütüphane: antika anahtarlar, kuzgunlar ve cep saatleri.', kahraman: 'anahtar', figurler: ['kitap', 'kuzgun', 'anahtar', 'saat', 'mumluk', 'kafatasi', 'gozluk', 'daktilo', 'mektup', 'mum', 'gotik_cicek', 'siyah_gul'], palet: ['#1c1a1b', '#6c1d29', '#cfae6a', '#5a3a2a', '#efe6d6'], koku: 'sandal', kaseRengi: 'gece', tema: T('#070504', '#2a1c14', '#c99a52', '#ffc98a', 'toz', '#ffb870') },
  { no: '20', id: 'birthday', en: 'Birthday Cake Studio', hikaye: 'Mumları üflemeden önceki o dilek: pasta dilimi, hediye ve yaşını gösteren bir rakam.', kahraman: 'pasta_dilimi', figurler: ['pasta_dilimi', 'mum', 'kurdele', 'hediye', 'yildiz', 'rakam', 'cupcake', 'kalp', 'makaron', 'lolipop', 'donut', 'seker', 'jelibon', 'cikolata', 'tart'], palet: ['#ecc4be', '#f7f5f0', '#cfae6a', '#a9c3d9', '#b9a8cf'], koku: 'vanilya', kaseRengi: 'pudra', tema: T('#12060d', '#5c2a48', '#f6d58a', '#ffe0f0', 'sim', '#ffd27a', 'birthday') },
  { no: '21', id: 'farmers', en: 'Farmers Market', hikaye: 'Cumartesi sabahı pazarın renkleri: domates, havuç, mısır ve dolu bir sepet.', kahraman: 'domates', figurler: ['domates', 'havuc', 'patlican', 'misir', 'balkabagi', 'elma', 'sepet', 'cilek', 'limon', 'uzum', 'yaprak'], palet: ['#b8323c', '#e0874a', '#6f7650', '#e2b45c', '#7a4a7e'], koku: 'beyazcay', kaseRengi: 'kum', tema: T('#0c0c05', '#3d4a1c', '#f0c96a', '#fff0c0', 'toz', '#fff0c0') },
  { no: '22', id: 'tropical', en: 'Tropical Paradise', hikaye: 'Palmiyelerin altında bir tatil hayali: ananas, flamingo ve hindistan cevizi.', kahraman: 'ananas', figurler: ['ananas', 'flamingo', 'palmiye', 'hindistan_cevizi', 'tropik_cicek', 'deniz_kabugu', 'limon', 'portakal', 'kelebek', 'deniz_yildizi'], palet: ['#e2b45c', '#ecc4be', '#a7b394', '#e0874a', '#f7f5f0'], koku: 'deniz', kaseRengi: 'krem', tema: T('#02100c', '#0f5444', '#f7c46a', '#fff2c0', 'atesbocegi', '#ffe48a') },
  { no: '23', id: 'dino', en: 'Little Dino World', hikaye: 'Volkanların gölgesinde minik dinozorlar ve yumurtalar. Küçükler ve içindeki çocuk için.', kahraman: 'dinozor', figurler: ['dinozor', 'yumurta', 'volkan', 'yaprak', 'fosil', 'kaya', 'agac', 'palmiye', 'yildiz', 'kalp'], palet: ['#a7b394', '#6f7650', '#e0874a', '#d6c3a5', '#efe6d6'], koku: 'beyazcay', kaseRengi: 'adacayi', tema: T('#080c04', '#34461c', '#f2a65a', '#ffe0b0', 'toz', '#ffd090') },
  { no: '24', id: 'gothic', en: 'Gothic Romance', hikaye: 'Siyah güller, antika bir anahtar ve inci. Karanlık ama sonsuza kadar romantik.', kahraman: 'siyah_gul', figurler: ['siyah_gul', 'kalp', 'ay', 'anahtar', 'yarasa', 'inci', 'mumluk', 'gotik_cicek', 'kuzgun', 'kristal', 'yildiz'], palet: ['#1c1a1b', '#6c1d29', '#f7f5f0', '#cfae6a', '#b8323c'], koku: 'gul', kaseRengi: 'gece', tema: T('#080205', '#3a0a1c', '#d6a3b2', '#ffb8c8', 'yaprak_pembe', '#8a1a30') },
]

// ilk etapta yayındaki 10 koleksiyon (sıra = vitrindeki sıra); numaralar 01–10
export const YAYINDA = ['love', 'moon', 'forest', 'flower', 'orchard', 'autumn', 'winter', 'sea', 'birthday', 'coffee']
const RENK_EZ = { moon: 'gece', love: 'bordo', forest: 'adacayi', flower: 'pudra', orchard: 'pudra', autumn: 'kil', winter: 'krem', sea: 'kum', birthday: 'lavanta', coffee: 'gece' }
export const KONSEPTLER = YAYINDA.map((id, i) => {
  const k = TUM_KONSEPTLER.find((x) => x.id === id)
  return { ...k, no: String(i + 1).padStart(2, '0'), kaseRengi: RENK_EZ[id] ?? k.kaseRengi }
})

// Editörün hazır tasarımı: konseptin ilk figürlerinden, paletle boyanmış, zikzak düzen
export function editorTasarimi(k, adet = 5, liste = null) {
  const kase = KASELER.find((x) => x.adet === adet)
  const ra = kase.a - 0.026, rb = kase.b - 0.02
  const figurler = []
  for (let i = 0; i < adet; i++) {
    // fitillerin çevresinde, önden arkaya dengeli bir halka (ön tarafta daha çok figür)
    const t = -Math.PI / 2 + (i - (adet - 1) / 2) * (Math.PI * 2 / adet) * 0.92
    figurler.push({
      uid: `e${i}`,
      id: (liste ?? k.figurler)[i % (liste ?? k.figurler).length],
      x: Math.cos(t) * ra,
      z: -Math.sin(t) * rb,
      rot: (i % 2 ? -0.3 : 0.25),
      renk: k.palet[i % k.palet.length],
    })
  }
  return figurler
}

// Misk Candle Special: hazır tasarım, kart ve koku dahil
export const TEK_FIYAT = 950
export const editorFiyati = () => TEK_FIYAT

export const TL = (n) => `${n.toLocaleString('tr-TR')} ₺`
