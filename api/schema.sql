-- MISK siparişleri (Cloudflare D1)
CREATE TABLE IF NOT EXISTS siparisler (
  no TEXT PRIMARY KEY,          -- MC-261202-1234AB
  gizli TEXT NOT NULL,          -- müşterinin kendi sipariş durumunu görmesi için anahtar
  olusturma TEXT NOT NULL,
  guncelleme TEXT NOT NULL,
  durum TEXT NOT NULL,          -- odeme_bekliyor | odendi | hazirlaniyor | kargoda | teslim_edildi | iptal | odeme_basarisiz
  tutar REAL NOT NULL,          -- TL, sunucuda hesaplanır
  musteri TEXT NOT NULL,        -- JSON: ad, soyad, eposta, tel, il, ilce, adres, postaKodu, video
  sepet TEXT NOT NULL,          -- JSON: kaseler (konsept, figürler, koku, kart, not, kime, kimden, Story No, miktar)
  odeme TEXT,                   -- JSON: iyzico paymentId, kart özeti (yalnız marka ve son 4 hane), hata
  kargo TEXT,                   -- kargo firması ve takip no
  notlar TEXT,                  -- atölye iç notu
  mod TEXT                      -- iyzico | iyzico-test | demo
);
CREATE INDEX IF NOT EXISTS siparis_durum ON siparisler (durum, olusturma);
CREATE TABLE IF NOT EXISTS ayarlar (anahtar TEXT PRIMARY KEY, deger TEXT);
