# Yetiş Yolculuğu: 3B oyun tasarım belgesi

Durum: Tasarım onaylı (Dilara, 19 Ara). Kodu P0 `main`'e girip `v0.2-mvp` etiketi atıldıktan sonra
yazılır (`AGENTS.md` 6a). Bayrak: `FEATURE_JOURNEY` (varsayılan 0). Bayrak kapalıyken öğrenci
ekranı bugünkü gibi çalışır; bunu test et.

## Görsel taslak
`docs/oyun/taslak-3b.html` tarayıcıda açılan, oynanabilir 3B taslaktır (Three.js 0.170, CDN). Ürün kodu değildir; G-3..G-6 için görsel ve davranış referansıdır. Sahne, ışık, gezegen üretimi, roket uçuşu ve eve dönüş buradaki gibi olmalı.

## 1. Fikir
Kaçırılan her ders saati bir gezegen. Çocuk o dersin telafi paketini çözdükçe roketi gezegene
yaklaşır, paket bitince gezegen "kurtarılır" ve haritada yanar. Bütün kaçırılan dersler bitince
roket sınıf istasyonuna kenetlenir: çocuk sınıfına "geri döndü".

Pedagojik ilke: emek ödüllenir, hız ve sıralama değil. Sıralama tablosu YOK, süre baskısı YOK,
can kaybı YOK, para/satın alma YOK, devamsızlık nedeni hiçbir yerde YOK.

## 2. Oyun döngüsü (mevcut paket akışına bağlanır)
| Paket adımı (T-18) | Gezegendeki istasyon | Oyundaki karşılığı |
|---|---|---|
| Kaçırdın (özet) | Kalkış rampası | Gezegen seçilir, roket kalkar |
| Örnek (çözülmüş örnek) | Gözlem kulesi | Kule ışığı yanar |
| Dene (3 soru) | 3 yakıt istasyonu | Her doğru cevap +1 yakıt; ipucu alıp doğru çözmek de +1 yakıt |
| Daha fazla öğren (F13/F30) | Keşif modülü (isteğe bağlı) | Bonus parça, zorunlu değil |
| Yetiş | İniş | Gezegen kurtarıldı animasyonu |

Yanlış cevapta yakıt azalmaz. Kutu maskotu cesaret verir ve ipucunu önerir.
Oyun yalnız sunum katmanıdır: ilerleme verisi T-15 `/progress` uç noktasından gelir, oyun yeni
API alanı EKLEMEZ, yapay zekâ çağırmaz. Yakıt, rozet ve parça ilerleme kayıtlarından kural ile
hesaplanır (`frontend/src/features/journey/rules.ts`, saf fonksiyon, testli). Atölye seçimleri
yalnız tarayıcıda (`localStorage`) tutulur.

## 3. Ekranlar
1. **Galaksi haritası** (`/student/:id/journey`): 3B uzay, kaçırılan her ders bir gezegen. Ders rengi
   gezegen rengi (v3 belirteçleri). Durum: "bekliyor", "yolda", "kurtarıldı". Durum yalnız renkle
   değil, etiket ve simgeyle de yazılır (kural 9). Ortada sınıf istasyonu (6/A).
2. **Gezegen yakın çekim**: kamera gezegene yumuşak geçer; istasyonlar gezegen etrafında; her
   istasyon mevcut paket adımının sayfasına gider (paket ekranı okunabilirlik için 2B kalır).
3. **Roket atölyesi**: kazanılan parçalarla roket rengi, kanat, çıkartma. Önizleme 3B döner.
4. **Rozet rafı**: "İlk gezegen", "İpucunu kullandı ve çözdü", "Üç gün üst üste" (seri T-07
   `streak`'ten), "Keşifçi" (Daha fazla öğren açıldı), "Eve dönüş" (hepsi kurtarıldı).
5. **Eve dönüş sahnesi**: roket istasyona kenetlenir, konfeti, Kutu el sallar. Tek seferlik.
6. **Öğretmen tarafı** (T-22 panosuna küçük ek): her çocuğun "x/y gezegen" ilerlemesi metin ve
   çubukla. Panoda 3B yok.

## 4. Görsel yön
- Stil: yumuşak düşük poligon (low-poly, yuvarlatılmış), oyuncak gibi, parlak ama göz yormayan.
  v3 paleti: çivit `#4338CA` gökyüzü gradyanı, güneş sarısı `#FFC83D` vurgu.
- **Hareket eden arka plan**: yavaş dönen yıldız alanı (drei `<Stars>`), uzakta süzülen 2-3 bulutsu
  (`<Cloud>` ya da gradyan küre), hafif paralaks (fare ile ±3°), arada bir kayan yıldız,
  gezegenlerde `<Float>` ile hafif süzülme. `prefers-reduced-motion` açıkken hepsi durur.
- Işık: güneş (yönlü) + ortam ışığı + `<Environment preset="night">`; gölge yalnız masaüstünde.
- Gezegenler kod ile üretilir (küre + renk + halka/ay); dış model dosyası zorunlu değil.
  Model gerekirse yalnız CC0 lisanslı (ör. Kenney, Quaternius), atıf `docs/oyun/atiflar.md`'ye.
- Ses: varsayılan kapalı, açma düğmesi; kısa efektler (kalkış, yakıt, iniş). Yalnız CC0.

## 5. Teknik tasarım
Önerilen bağımlılıklar (AGENTS.md "yeni bağımlılık ekleme" kuralı gereği PR açıklamasında gerekçe
yazılır, Dilara onaylar). React 19.3 ile uyum 19 Aralık'ta npm'de kontrol edildi:
| Paket | Sürüm | Neden |
|---|---|---|
| `three` | 0.187.x | 3B motor |
| `@react-three/fiber` | 9.8.x | three'yi React bileşeni olarak yazmak (peer: react >=19 <19.4) |
| `@react-three/drei` | 10.7.x | Hazır yıldız, bulut, kamera, `Html`, `Float`, `Environment` |
| `@react-three/postprocessing` | 3.2.x (isteğe bağlı) | Hafif parıltı (bloom), yalnız masaüstü. Gerekmezse ekleme |

Mimari:
```
frontend/src/features/journey/
  rules.ts            # saf: progress -> {planets, fuel, badges, parts}; testli
  rules.test.ts
  useJourney.ts       # API'den progress çeker, rules'a verir
  JourneyPage.tsx     # rota; WebGL yoksa ya da hareket azaltılmışsa 2B haritaya düşer
  Journey2D.tsx       # erişilebilir yedek: liste + SVG harita
  scene/              # yalnız 3B; React.lazy ile ayrı parça
    GalaxyScene.tsx  Planet.tsx  Rocket.tsx  Station.tsx  Starfield.tsx  CameraRig.tsx
  workshop/  badges/
```
- 3B sahne `React.lazy` + `Suspense` ile yüklenir; yüklenirken 2B harita görünür.
- Erişilebilirlik: sahnenin yanında gerçek `<button>` listesi (Tab ile gezilir, Enter seçer),
  3B tıklama ile aynı işi yapar. Odak halkası görünür. Canvas'a `aria-hidden`.
- Performans: okul tableti ve eski dizüstünde 30 fps; `dpr={[1, 1.5]}`, `<AdaptiveDpr>`,
  en fazla ~20 nesne, mobilde gölge kapalı.
- Çevrimdışı (F15) ile uyumlu: model/ses varsa `public/journey/` altında.
- Metinler yalnız `strings.ts` içinde (`journey.*` anahtarları; Sümeyye'ye haber ver).
- Bayrak: `FEATURE_JOURNEY` backend `config.py`'ye eklenir (İlayda'ya sor), `/features` ile arayüze gelir.

## 6. Ek öneriler (karmaşıklaştırmadan)
1. **Günlük küçük hedef**: "Bugün 1 istasyon"; tamamlanınca yıldız. Seri rozetini besler.
2. **Kutu'nun cümleleri**: kural tabanlı 15-20 hazır cümle (doğru, yanlış, ipucu, dönüş). YZ yok.
3. **Gezegen kartı**: kurtarılan gezegene tıklayınca o dersin tek cümlelik özeti (tekrar etkisi).
4. **Sınıf istasyonu ışıkları**: sınıfta kaç kişi yetişti, isimsiz sayı olarak (kıyas yok).
5. **Uçuş belgesi**: A4 sayfasına (T-19) küçük rozet şeridi.
Yapma: sıralama, puan karşılaştırma, süre, kaybetme, mağaza, sohbet.

## 7. Kabul kriterleri
- Bayrak kapalıyken hiçbir yeni öğe görünmez; mevcut testler geçer.
- WebGL yokken ya da `prefers-reduced-motion` açıkken 2B harita tam işlevli.
- Bütün etkileşimler klavyeyle yapılabilir; durumlar renk dışında metinle de yazılır.
- `rules.ts` için en az 10 birim testi (yakıt, ipucu, rozetler, eve dönüş).
- 3B parça ayrı yüklenir; ana paket boyutu büyümez.
- Ekran kaydı (GIF ya da mp4) PR'a eklenir.

## 8. Demo akışı (jüri için 40 saniye)
Öğrenci haritayı açar → matematik gezegeni "yolda" → bir soru çözer, yakıt dolar → gezegen
kurtarılır → roket atölyesinde kanat rengi seçer → öğretmen panosunda "2/3 gezegen".

## 9. Görev bölümü (her biri ayrı issue ve PR, sırayla)
| No | Görev | Dal | Tahmini |
|---|---|---|---|
| G-1 | `rules.ts` + testler + `FEATURE_JOURNEY` bayrağı | `feat/G1-journey-rules` | 1 sa |
| G-2 | 2B erişilebilir harita + rota + strings | `feat/G2-journey-2d` | 1,5 sa |
| G-3 | Bağımlılıklar + 3B galaksi sahnesi + hareketli arka plan (lazy) | `feat/G3-journey-3d` | 3 sa |
| G-4 | Gezegen yakın çekim + istasyonlar + paket adımlarına bağlantı | `feat/G4-planet-stations` | 2 sa |
| G-5 | Roket atölyesi + rozet rafı | `feat/G5-workshop-badges` | 2 sa |
| G-6 | Eve dönüş sahnesi + öğretmen panosu satırı + demo kaydı | `feat/G6-homecoming` | 1,5 sa |
