# Yetiş arayüz kararları (tasarım oturumu, 19 Aralık 2026)

Kaynak tasarım: Claude'daki "Yetiş arayüz taslağı" tuvali (12 ekran + tasarım sistemi).
Bu dosya arayüzü kodlayan herkes ve her yapay zekâ aracı içindir. Belge ile çelişirse Dilara'ya sor.

## Kimlik
- İşaret: kesik çizgili bir ders saati kutusu, alttan sarıyla dolar (kaçırılan ders → telafi).
- Yazı: Atkinson Hyperlegible Next (az gören okurlar için çizilmiş; Türkçe harflerin hepsi var).
  `npm i @fontsource-variable/atkinson-hyperlegible-next`; Türkçe harfler için latin-ext alt kümesini de yükle.
- `<html lang="tr">`. Büyük harf dönüşümü (`text-transform: uppercase`) kullanılmaz (İ/ı sorunu).

## Renk değişkenleri
| Ad | Değer | Kullanım |
|---|---|---|
| --ink | #1F2328 | metin, birincil düğme |
| --marker | #F5C518 | işaret, seçili, bulgu vurgusu; yazı rengi olarak kullanılmaz |
| --paper | #F6F7F5 | zemin |
| --line | #DADFDC | çizgi |
| --muted | #5B636C | ikincil metin |
| --done | #1A7F4B | yetişti |
| --progress | #2F5FD0 | devam ediyor, odak halkası |
| --stuck | #B4530A | takıldı |
| --guidance | #6E3FA3 | rehberlik |
Kırmızı yok: devamsızlık suç değildir.

## Durum dili (biçim + söz, renk tek başına değil)
Başlamadı = kesik çerçeve · Devam = yarım dolu · Yetişti = dolu + tik · Takıldı = kalın çerçeve + "!" · Rehberlikte = çizgili.

## Belgeden bilinçli sapmalar ve eklemeler (öneri; Dilara onaylar)
1. Paket incelemede "Öneriyi uygula": ANSWER bulgusunda kuralın hesapladığı anahtar, VISUAL bulgusunda kalıp düzeltmesi tek tıkla uygulanır; paket yeniden denetlenir, sürüm artar. Yapay zekâ çağrısı yok.
2. Öğrenci: ilk yanlışta ipucu, ikinci yanlışta adım adım çözüm (4 seçenekte 3 yanlıştan sonra zaten tek seçenek kalır). Cevaplamadan önce "Takıldım, ipucu ver" düğmesi.
3. Üst çubukta rol geçişi (Öğretmen / Öğrenci / Veli): jüri demosunda ekranlar arası geçiş.
4. Pano başlığı "Kim yetişti?"; ızgara ders saati × öğrenci.
5. Ölçüm ekranı gerçek sonuç gelene kadar "[—]" gösterir; asla örnek sayı yazılmaz.
6. Öğrenciye "devamsız" denmez: "seni bekleyen dersler".

## Teknik öneri (bölüm 7.1'deki "Stil" satırı için)
- Stil: CSS değişkenleri (yukarıdaki tablo) + CSS Modules. Ek bileşen kütüphanesi yok; tek pencere (uzun devamsızlık) için yerel `<dialog>`.
- İkonlar: satır içi SVG ya da lucide-react (yalnız biri).
- Her ekran telefon genişliğinde (390 px) ve masaüstünde (1440 px) denenir.
- Dokunma alanı en az 44 px; odak halkası 3 px #2F5FD0; `prefers-reduced-motion` desteklenir.

## Eklemeler (19 Aralık, Dilara onayladı)
1. **Okunabilirlik ayarı:** Öğrenci üst çubuğunda yazı boyutu (A / A+ / A++) ve yüksek kontrast düğmesi; seçim `localStorage`'da (T-18, #18).
2. **MEBİ indirme notu:** "Daha fazla öğren" kartında MEBİ için "okulda indir, evde internetsiz izle" notu (T-34, #36).
3. **Veli e-Okul cümlesi:** "e-Okul'da gördüğünüz devamsızlığın telafisi burada." Yalnız metin, gerçek bağlantı yok (T-20, #20).
4. **KANKA sorusu:** Jüri soru-cevap listesine ve slayta eklenir (T-27, #27).

## Ekran genişlikleri
Dört genişlikte tasarlanır ve denenir: 390 (telefon), 768 (tablet dik), 1024 (tablet yatay / küçük laptop), 1440 (masaüstü). 768 altında yan menü alt gezintiye döner; tablolar kartlara dönüşür; yatay kaydırma yok. Isınma ekranı projeksiyon için 1920 × 1080.
