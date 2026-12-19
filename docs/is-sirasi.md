# İş sırası ve bağımlılıklar

Bu dosya 42 görevin birbirine nasıl bağlı olduğunu ve hangi sırayla yapılacağını gösterir.
Her issue'nun başında da "Önce bitmeli" ve "Bunu bekleyenler" satırları vardır.

## Altın kural
Bir görevin "Önce bitmeli" listesindeki issue'lar `main`'e birleşmeden o göreve başlanmaz.
Tek istisna arayüz: ekranlar sunucuyu beklemez, `docs/contracts/` örnek JSON'larıyla (T-04) çalışır.

## Kritik yol (gecikirse her şey gecikir)

```
T-01 → T-02 → T-08 → T-09 → T-10 → T-13 → T-14 → T-15 → T-22
                      ↑              ↑
                    T-06           T-12 ← T-11
```

Bu zincirin çoğu İlayda'da. Ona gelen her soru ve PR incelemesi önceliklidir.

## Bağımlılık grafiği

```mermaid
graph LR
  T01[T-01 Repo] --> T02[T-02 Sunucu iskeleti]
  T01 --> T03[T-03 Arayüz iskeleti]
  T01 --> T04[T-04 Örnek JSON]
  T01 --> T05[T-05 Sentetik sınıf]
  T01 --> T06[T-06 Kazanımlar]
  T01 --> T11[T-11 Kelime listeleri]
  T02 --> T07[T-07 Kaçırılan dersler]
  T05 --> T07
  T02 --> T08[T-08 YZ sağlayıcı]
  T06 --> T09[T-09 Kazanım eşleştirme]
  T08 --> T09
  T09 --> T10[T-10 Paket üretimi]
  T11 --> T12[T-12 Kurallar]
  T02 --> T12
  T10 --> T13[T-13 Kalite kapısı]
  T12 --> T13
  T13 --> T14[T-14 Paket API + SQLite]
  T07 --> T14
  T14 --> T15[T-15 İlerleme/pano/veli API]
  T03 --> T16[T-16 Bugün ekranı]
  T04 --> T16
  T16 --> T17[T-17 Paket inceleme]
  T03 --> T18[T-18 Öğrenci yolu]
  T04 --> T18
  T18 --> T19[T-19 A4]
  T03 --> T20[T-20 Veli mesajı bileşeni]
  T03 --> T21[T-21 strings.ts]
  T15 --> T22[T-22 Pano ekranı]
  T14 --> T23[T-23 Demo kayıtları]
  T06 --> T24[T-24 Ölçüm seti 1]
  T14 --> T25[T-25 Ölçüm seti 2]
  T24 --> T26[T-26 run_eval]
  T25 --> T26
  T14 --> T27[T-27 README/demo]
  T06 --> T28A[T-28A EBA/MEBİ]
  T06 --> T28B[T-28B PhET]
  T06 --> T28C[T-28C Video]
  T14 --> T40[T-40 Canlıya alma]
  T21 --> T29[T-29 Veli şablonları]
  T14 --> T30[T-30 Merdiven/ısınma API]
  T29 --> T30
  T07 --> T31[T-31 Yoklama girişi]
  T22 --> T32[T-32 Dalga 1 ekranları]
  T30 --> T32
  T31 --> T32
  T05 --> T33[T-33 Fen verisi]
  T06 --> T33
  T18 --> T34[T-34 SimulationCard]
  T28B --> T34
  T33 --> T35[T-35 Fen demo kaydı]
  T23 --> T35
  T31 --> T36[T-36 Dönüş planı]
  T18 --> T37[T-37 Sesli okuma]
  T18 --> T38[T-38 PWA]
  T26 --> T39[T-39 Ölçüm ekranı]
```

## Fazlar (19 Aralık öğleden itibaren)

Saatler yarışma programına göre kayar; sıra değişmez. Bir fazın kapısı geçilmeden bir sonraki faza
yalnız "Önce bitmeli" listesi tamamlanmış işler başlar.

| Faz | Dilara | İlayda | Batuhan | Sümeyye | Kapı |
|---|---|---|---|---|---|
| 0. İskelet | T-01 (dal koruması), T-03 | T-02 | T-05, T-06 | T-04, T-11 (Batuhan ile) | `/health` ve boş arayüz çalışıyor, veri `main`'de |
| 1. Akışın başı | T-16, T-18 | T-08, T-07 | T-11, T-28A | T-21, T-20, T-24 | Not → kazanım API'den çalışıyor |
| 2. Paket ve kapı | T-17, T-19 | T-09, T-10, T-12 | T-24 etiket, T-28C, T-28B | T-24 | `v0.1-flow`: not → paket → kapı → onay ekranda |
| 3. P0 tamam | T-15, T-22, T-40 | T-13, T-14, T-23 | T-19 baskı testi, T-23 | T-25, T-27 | `v0.2-mvp`: tüm P0, demo modu dahil |
| 4. Dalga 1 | T-32 | T-30, T-31 | T-33, T-35 | T-29, T-34 | `v0.3-plus`: bayraklar açık; kapalıyken çekirdek demo çalışıyor |
| 5. Gün 2 | T-36 ekran, T-38, hata | T-26, T-36 sunucu | Duman testi | T-37, T-39, slayt | Kod dondurma → `v1.0-demo` |

## Kim kimi bekliyor (hızlı bakış)

| Bekleyen | Neyi bekliyor | Beklerken ne yapabilir |
|---|---|---|
| Dilara (ekranlar) | T-14, T-15 | `docs/contracts/` örnekleriyle ekranları bitirir; sonra yalnız istemciyi gerçek API'ye bağlar |
| İlayda (T-09) | T-06 kazanımlar | T-08'i ve T-07'yi bitirir |
| İlayda (T-12) | T-11 kelime listeleri | T-09, T-10 |
| Sümeyye (T-25) | T-14 | Paket şeması bölüm 8.2'de sabit; temiz paketleri şimdiden yazabilir, yalnız kapıdan geçirme T-14'ü bekler |
| Batuhan (T-33, T-28*) | T-06 | T-11 ve T-24 etiketleme |
