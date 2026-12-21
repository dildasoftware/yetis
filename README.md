<p align="center">
  <img src="frontend/public/favicon.svg" width="68" height="68" alt="Yetiş logosu">
</p>

<h1 align="center">Yetiş</h1>

<p align="center"><strong>Kaçırılan dersten, nereden devam edeceğini bilen öğrenciye.</strong></p>

<p align="center">
  <a href="https://yetis-juri.vercel.app/"><strong>Canlı demoyu aç ↗</strong></a>
  · <a href="#üründen-kareler">Ekranlar</a>
  · <a href="#teknik-tasarım">Teknik tasarım</a>
  · <a href="#yerelde-çalıştır">Kurulum</a>
</p>

<p align="center">
  <a href="https://github.com/dildasoftware/yetis/actions/workflows/ci.yml"><img src="https://github.com/dildasoftware/yetis/actions/workflows/ci.yml/badge.svg?branch=main" alt="Ana dal CI durumu"></a>
</p>

## Öğrenci derse döndüğünde nereden başlayacak?

Bir ortaokul öğrencisi hastalık, sert kış koşulları veya ailesinin mevsimlik iş için yer değiştirmesi nedeniyle ders kaçırabiliyor. Sınıfa döndüğünde önce neyi kaçırdığını, sonra nasıl telafi edeceğini öğrenmesi gerekiyor. **Yetiş**, Fırat Üniversitesi BİLTAG Hackathon’da *Eğitim Eşitliğinde Yapay Zekâ* temasıyla bu problem için geliştirdiğimiz, 6. sınıf matematik ve fen akışlarını gösteren bir demo.

![Yetiş Bugün ekranında öğretmenin haftalık ders programı, kaçırılan dersler ve telafi durumu](docs/ekran/portfolio/teacher-dashboard.png)

## Demoda ne deneyebilirim?

[Canlı demoyu](https://yetis-juri.vercel.app/) açıp bir rol seç ve **Demo bilgilerini doldur** düğmesini kullan. İçerik örnek bir sınıf üzerinden çalışır.

| Rol | Deneyebileceğin akış |
| --- | --- |
| [Öğretmen](https://yetis-juri.vercel.app/giris/ogretmen) | **Bugün** ekranından kaçırılan dersleri gör. Paket incelemesini ve **Kim yetişti?** panosunu aç. |
| [Öğrenci](https://yetis-juri.vercel.app/giris/ogrenci) | **Telafilerim** bölümünde onaylı paketi aç. Konuyu oku, soruları çöz ve takıldığında ipucu al. |
| [Veli](https://yetis-juri.vercel.app/giris/veli) | Örnek öğrencinin telafi ilerlemesini ve okul mesajlarını aile panosunda gör. |

## Üründen kareler

<table>
  <tr>
    <th>Telafilerim ve dönüş planı</th>
    <th>Beceri Adası</th>
  </tr>
  <tr>
    <td><img src="docs/ekran/portfolio/student-mobile.png" width="280" alt="Mobil öğrenci ekranında bekleyen dersler ve tarih aralığıyla dönüş planı"></td>
    <td><img src="docs/ekran/portfolio/skill-island-mobile.png" width="280" alt="Beceri Adası oyununda öğrenci bir ders kristaline yaklaşırken"></td>
  </tr>
</table>

**FenLab, MatLab ve Bilge Kaplumbağa.** Öğrenci etkileşimli etkinliklerle konuyu çalışabilir ve Bilge’ye fen sorusu sorabilir. Görselde Bilge, bileşke kuvvet yanıtının hangi ders kitabı sayfasına dayandığını gösteriyor.

![MatLab etkinliği yanında Bilge Kaplumbağa’nın kaynak sayfası gösteren cevabı](docs/ekran/portfolio/lab-and-bilge.png)

## Teknik tasarım

**Sınıfın dijital ikizi.** Örnek okulun yoklaması, ders programı, haftalık planı, paketleri ve soru ilerlemesi birbirine bağlı. Sistem eksik ders saatini bulur ve öğrencinin dönüş planını bu kayıtlardan çıkarır.

**Öğretmen onaylı üretim.** Öğretmenin kısa notu MEB kazanımıyla eşleştirilir. Üretilen özet, alıştırmalar, ipuçları ve çözümler erişim, görsel bağımlılık, dil, cevap anahtarı ve konu uyumu açısından incelenir. Onaydan sonra paket öğrenciye açılır. [Paket inceleme ekranı](docs/ekran/T-17/inceleme-1440.png) · [A4 paket örneği](docs/ekran/T-19/yetis-paket-A4.pdf)

**Kaynaklı yanıt ve entegrasyonlar.** Bilge, RAG yaklaşımıyla yerel fen ders kitabı dizininde ilgili parçaları bulur ve kaynak sayfasını gösterir. Kazanım kataloğu MEB programına dayanır. EBA ve MEBİ için katalog bağlantıları, uygun etkinliklerde PhET için simülasyonlar kullanılır. e-Okul entegrasyonu, gerekli kurum izinleriyle değerlendirilecek bir yol haritası maddesidir. [Kaynak envanteri](backend/data/sources/README.md) · [Yol haritası](docs/PROJE.md#23-ileride-yapılacaklar-yol-haritası)

| Katman | Teknoloji |
| --- | --- |
| Arayüz | React, TypeScript, Vite, Vitest |
| Sunucu | Python 3.12, FastAPI, Pydantic, SQLite, pytest |
| Jüri yayını | Vercel, Neon/PostgreSQL üzerinde örnek okul oturumları |
| Yerel dağıtım | Tek servis Docker kurulumu |

[Mimari şeması ve API tasarımı](docs/PROJE.md) · [Veri akışı görseli](docs/mimari.png) · [Ölçüm yöntemi](backend/eval/README.md)

> Herkese açık demo sentetik okul ve öğrenci kayıtları kullanır. Yapay zekâ akışı kayıtlı demo yanıtlarıyla gösterilir. Veli SMS’i simüle edilir. Yazdırılabilir A4 desteği vardır. Çevrimdışı paket özelliği kodda bulunur ve bu yayında kapalıdır.

## Ekip

| Ekip üyesi | Katkı |
| --- | --- |
| [Dilara Bilişik](https://github.com/dildasoftware) | Proje liderliği, ürün akışı, arayüz, entegrasyon ve jüri yayını |
| [İlayda Şenocak](https://github.com/ilydasnck) | Sunucu, yapay zekâ ve kalite denetimleri |
| [Sümeyye Belinay Genç](https://github.com/sbelinaygenc) | Ölçüm verisi, arayüz metinleri ve demo sunumu |
| [Batuhan Ceylan](https://github.com/Batuhan-Ceylan) | Müfredat verisi, sentetik sınıf ve eğitim içerikleri |

## Yerelde çalıştır

<details>
<summary>Windows, macOS ve Linux kurulum adımları</summary>


Git, Python **3.12** ve Node.js **20.19 veya üstü** gerekir. Sürüm dayanakları
[backend teknoloji yığını](AGENTS.md#4-teknoloji) ve [frontend motor gereksinimi](frontend/package.json)
dosyalarındadır. Her iki terminali de `yetis` klasörünün oluşturulacağı dizinde
aç. Arayüzü yerel örneklerle başlatmak için klon adımı ve ikinci terminal yeterlidir.
Sunucu uç noktalarını da denemek için iki terminali birlikte kullan.

### Windows (PowerShell)

Birinci terminalde depoyu klonla ve demo ayarlarıyla sunucuyu başlat.

```powershell
git clone https://github.com/dildasoftware/yetis.git
Set-Location yetis
Copy-Item .env.example backend/.env
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

İkinci terminalde, ilk terminalin klonladığı deponun arayüzünü aç.

```powershell
Set-Location yetis/frontend
npm.cmd ci
$env:VITE_USE_MOCKS = '1'
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

### macOS ve Linux

Birinci terminalde depoyu klonla ve demo ayarlarıyla sunucuyu başlat.

```bash
git clone https://github.com/dildasoftware/yetis.git
cd yetis
cp .env.example backend/.env
cd backend
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

İkinci terminalde, ilk terminalin klonladığı deponun arayüzünü aç.

```bash
cd yetis/frontend
npm ci
VITE_USE_MOCKS=1 npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

[Yetiş arayüzünü](http://127.0.0.1:5173) aç ve **Demo modu** rozetini kontrol et.
Sunucu çalışıyorsa [sağlık yanıtı](http://127.0.0.1:8000/api/v1/health) ve
[OpenAPI belgesi](http://127.0.0.1:8000/docs) üzerinden uç noktaları inceleyebilirsin.

### Demo modları

- **Arayüz demosu.** `VITE_USE_MOCKS` açıkken arayüz
  [sözleşme örneklerini](docs/contracts/README.md) kullanır. [Jüri demosu](docs/demo-script.md)
  öğretmen, öğrenci, veli, A4 ve pano akışını bu yerel oturumda gösterir.
- **Sunucu demosu.** `DEMO_MODE` açıkken FastAPI kayıtlı yapay zekâ yanıtlarını
  kullanır. Arayüzden sunucu uç noktalarını denemek için `VITE_USE_MOCKS` ayarını
  kapatıp Vite'ı yeniden başlat. Jüri karşısında çekirdek akışı göstermek için
  hazır arayüz demosunu kullan.

### Ortam değişkenleri

Sunucu ayarları [kök örnek ortam dosyasında](.env.example), arayüz ayarları
[frontend örnek ortam dosyasında](frontend/.env.example) listelenir.

| Değişken | İşlev |
| --- | --- |
| `DEMO_MODE` | Sunucuda kayıtlı yapay zekâ yanıtlarıyla çalışma |
| `AI_PROVIDER`, `AI_API_KEY` | Canlı yapay zekâ sağlayıcısı ve sunucu kimlik bilgisi |
| `MODEL_GENERATE`, `MODEL_CHECK`, `AI_TIMEOUT_S` | Üretim ve denetim modelleri, çağrı süresi sınırı |
| `GUIDANCE_THRESHOLD_DAYS` | Rehberlik uyarısı eşiği |
| `LADDER_NOT_STARTED_DAYS`, `RETURN_PLAN_PACKAGES` | Telafi merdiveni ve dönüş planı sınırları |
| `FEATURE_TTS`, `FEATURE_CONTENT_LINKS`, `FEATURE_OFFLINE` | Sesli okuma, ek içerik ve çevrimdışı kullanım bayrakları |
| `FEATURE_LADDER`, `FEATURE_PARENT_ABSENCE_COUNT`, `FEATURE_MANUAL_ATTENDANCE` | Telafi merdiveni, veli özeti ve yoklama girişi bayrakları |
| `FEATURE_WARMUP`, `FEATURE_RETURN_PLAN` | Isınma ve dönüş planı bayrakları |
| `LIVE_PIN`, `LIVE_RATE_PER_MIN` | Canlı yayın için PIN ve çağrı sınırı ayarları |
| `VITE_USE_MOCKS`, `VITE_API_BASE` | Arayüzün veri kaynağı ve API taban yolu |

Canlı sağlayıcı kimlik bilgilerini sunucu ortamında tut. Yerel `.env` dosyalarını
depoya ekleme.

</details>

## Proje belgeleri

[90 saniyelik sunum](docs/demo-script.md) · [Jüri soru ve cevapları](docs/jury-qa.md) ·
[Slayt iskeleti](docs/slides-outline.md) · [Sentetik veri](backend/data/seed/README.md) ·
[Veri kuralları](AGENTS.md#7-değişmez-kurallar) · [Render dağıtım rehberi](docs/render.md)
