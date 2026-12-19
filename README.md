# Yetiş

Yetiş, ortaokul öğrencisinin kaçırdığı ders saatini yoklama ve ders programından
bulur. Öğretmenin kısa notunu bir kazanımla eşleştirip özet, alıştırma, ipucu ve
çözüm içeren bir telafi paketi hazırlar. Paket kalite kapısından ve öğretmen
onayından geçince öğrenci ekranında ve A4 çıktıda açılır. Öğretmen telafi
durumunu panoda görür, veli için SMS önizlemesi oluşur.

![Paket incelemesinde özet, sorular ve kalite bulguları](docs/ekran/T-17/inceleme-1440.png)

## Hızlı başlangıç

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

## Mimari

React arayüzü FastAPI uç noktalarını kullanır. FastAPI, ders notunu kazanımla
eşleştirir, paketi üretir ve kalite kontrollerini yürütür. Paketler SQLite’ta
saklanır. Öğretmen onayı öğrenci erişimini açar. [Mimari ve API tasarımı](docs/PROJE.md)

![Yetiş bileşenleri ve veri akışı](docs/mimari.png)

## Veri, gizlilik ve bilinen sınırlar

- Demo öğrenci ve okul kayıtları sentetiktir. Kazanım kayıtları resmî programa
  dayanır. [Sentetik veri](backend/data/seed/README.md) · [Kazanımların kaynakları](backend/data/sources/README.md)
- Yapay zekâya öğretmen notu, sınıf düzeyi, ders ve kazanım listesi gönderilir.
  Öğrenci adı, kimliği ve devamsızlık bilgisi bu girdilerin dışındadır.
  Devamsızlığın nedeni sorulmaz veya saklanmaz. [Veri kuralları](AGENTS.md#7-değişmez-kurallar)
- Devamsızlık serisi iş günleri üzerinden hesaplanır. Resmî tatil takvimi
  hesaba katılmaz. [Devamsızlık hesabı](backend/app/services/attendance.py)
- Veli mesajı yalnız önizlemedir. e-Okul entegrasyonu ve gerçek bildirim gönderimi
  ileriki çalışma kapsamındadır. [Yol haritası](docs/PROJE.md#23-ileride-yapılacaklar-yol-haritası)

## Sunum ve ölçüm

- [90 saniyelik demo](docs/demo-script.md)
- [Jüri soruları ve cevapları](docs/jury-qa.md)
- [Slayt iskeleti ve konuşmacılar](docs/slides-outline.md)
- [Ölçüm verisi ve doğrulama](backend/eval/README.md)

Kazanım eşleştirme doğruluğu, kalite kapısı yakalama oranı ve güven aralıkları
`[ölçüm sonrası]` paylaşılacak. Bu sayıların kaynağı `backend/eval/results.json`
olacak.
