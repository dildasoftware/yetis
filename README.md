<p align="center"><img src="frontend/public/favicon.svg" width="72" height="72" alt="Yetiş logosu"></p>

<h1 align="center">Yetiş</h1>

<p align="center"><strong>Ortaokul öğrencileri için öğretmen onaylı ders telafisi</strong></p>

<p align="center">
  <a href="https://yetis-juri.vercel.app/"><strong>Canlı demoyu aç ↗</strong></a> ·
  <a href="#kurulum">Kurulum</a> ·
  <a href="#testler">Testler</a> ·
  <a href="docs/PROJE.md">Teknik dokümantasyon</a>
</p>

<p align="center"><a href="https://github.com/dildasoftware/yetis/actions/workflows/ci.yml"><img src="https://github.com/dildasoftware/yetis/actions/workflows/ci.yml/badge.svg?branch=main" alt="main dalında backend ve frontend CI durumu"></a></p>

Bir öğrenci hastalık, ağır kış koşulları ya da ailesinin mevsimlik tarım işi nedeniyle okula ara verdiğinde, hangi konudan devam edeceğini bulmakta zorlanabilir. Yetiş, yoklamayı sınıfın ders programıyla eşleştirerek kaçırılan ders saatini bulur. Öğretmen o derste ne işlediğini kısaca yazar. Öğrenci, öğretmeninin kontrol edip onayladığı bir özet, üç soru, ipuçları ve adım adım çözümlerle derse geri döner.

![Öğretmenin Bugün ekranında haftalık ders programı ve telafi bekleyen dersler](docs/ekran/portfolio/teacher-dashboard.png)

## Demoyu dene

Demo, örnek bir 6/A sınıfının matematik ve fen bilimleri derslerini içerir. İlk ziyaret için **öğretmen** görünümü iyi bir başlangıçtır.

| Rol | İlk bakılacak yer |
| --- | --- |
| [Öğretmen](https://yetis-juri.vercel.app/giris/ogretmen) | **Bugün** ekranında kaçırılan dersi bul. Paketin kazanımını ve cevap anahtarını incele. **Kim yetişti?** panosunda öğrencilerin ilerlemesini gör. |
| [Öğrenci](https://yetis-juri.vercel.app/giris/ogrenci) | **Telafilerim** ekranında onaylı paketi aç, bir soru çöz ve ipucunu dene. |
| [Veli](https://yetis-juri.vercel.app/giris/veli) | Aile panosunda çocuğun hangi telafiyi tamamladığını ve okuldan gelen mesajları gör. |

> Herkese açık demo sentetik öğrenci kayıtları ve önceden kaydedilmiş yapay zekâ yanıtları kullanır. Veli mesajları önizleme olarak gösterilir. Devamsızlığın nedeni sorulmaz ve kaydedilmez.

## Nasıl çalışır?

- **Sınıfın dijital ikizi** yoklama, ders programı, haftalık plan ve öğrenci ilerlemesini aynı ders saatiyle ilişkilendirir. Böylece öğretmen, belirli bir günde kaçırılan konudan öğrencinin çözdüğü sorulara kadar telafiyi takip edebilir.
- **Kazanım eşleştirme ve kalite kontrolü** öğretmenin ders notunu ilgili MEB kazanımıyla eşleştirir. Paket öğretmene sunulmadan önce dil, erişilebilirlik, görsele bağımlılık, cevap anahtarı ve konu uyumu denetlenir. Onaylanan paketin yazdırılabilir sürümü de vardır. [Örnek A4 paket](docs/ekran/T-19/yetis-paket-A4.pdf)
- **Bilge Kaplumbağa** fen sorusuyla ilgili bölümleri ders kitabı dizininden getirir ve yanıtın dayandığı sayfayı gösterir. Öğrenci, bu kaynak destekli soru-cevap akışından (RAG) FenLab ve MatLab etkinliklerine geçebilir.
- **Eğitim kaynakları** MEB programındaki kazanımlara göre seçilir. EBA ve MEBİ içerikleri bağlantıyla açılır. Uygun fen etkinliklerinde PhET simülasyonları kullanılır. e-Okul entegrasyonu yol haritasındadır. [Kaynak envanteri](backend/data/sources/README.md)

<details>
<summary><strong>Ürün görselleri · Öğrenci ekranı, Beceri Adası ve Bilge Kaplumbağa</strong></summary>

<table>
  <tr><th>Telafilerim ve dönüş planı</th><th>Beceri Adası</th></tr>
  <tr>
    <td align="center"><img src="docs/ekran/portfolio/student-mobile.png" width="260" alt="Öğrenci ekranında bekleyen telafiler ve dönüş planı"></td>
    <td align="center"><img src="docs/ekran/portfolio/skill-island-mobile.png" width="260" alt="Beceri Adası oyununda bir ders kristaline yaklaşan öğrenci"></td>
  </tr>
</table>

![MatLab etkinliğinin yanında Bilge Kaplumbağa’nın kaynak sayfasını gösteren yanıtı](docs/ekran/portfolio/lab-and-bilge.png)

</details>

## Proje yapısı

| Dizin | İçerik |
| --- | --- |
| [frontend/](frontend/) | React, TypeScript ve Vite ile öğretmen, öğrenci ve veli arayüzleri |
| [backend/app/](backend/app/) | FastAPI uç noktaları, Pydantic şemaları, SQLite veri katmanı ve telafi servisleri |
| [backend/data/](backend/data/) | Sentetik sınıf verisi, müfredat ve içerik katalogları |
| [backend/eval/](backend/eval/) | Kazanım eşleştirme ve paket kalitesini değerlendirmek için veri ve ölçüm araçları |
| [docs/](docs/) | Mimari, API sözleşmeleri, ekran görüntüleri ve demo senaryosu |

## Kurulum

### Docker ile hızlı başlangıç

Git ve Docker kurulu bir ortamda aşağıdaki komutları çalıştır. Demo modu için yapay zekâ API anahtarı gerekmez.

```sh
git clone https://github.com/dildasoftware/yetis.git
cd yetis
docker build -t yetis .
docker run --rm -p 127.0.0.1:8000:8000 yetis
```

[Uygulamayı aç](http://127.0.0.1:8000) · [Etkileşimli API belgesi](http://127.0.0.1:8000/docs) · [Servis durumu](http://127.0.0.1:8000/api/v1/health)

<details>
<summary><strong>Geliştirme ortamı · Python ve Node.js ile çalıştırma</strong></summary>

Python **3.12** ve Node.js **20.19+** gerekir. Depoyu klonladıktan sonra iki terminali de `yetis/` dizininde aç.

**1. Sunucuyu başlat.** PowerShell için aşağıdaki komutları kullan.

```powershell
Copy-Item .env.example backend/.env
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

macOS veya Linux için aynı adımlar aşağıdadır.

```sh
cp .env.example backend/.env
cd backend
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --reload --port 8000
```

**2. Arayüzü başlat.** İkinci terminalde aşağıdaki komutları çalıştır.

```sh
cd frontend
npm ci
npm run dev
```

[Arayüzü aç](http://localhost:5173). Vite, `/api` isteklerini yerel sunucunun 8000 numaralı portuna iletir. Yalnız arayüz üzerinde çalışmak için `frontend/.env.local` dosyasına `VITE_USE_MOCKS=1` yazıp Vite’ı yeniden başlatabilirsin. Bu modda arayüz [sözleşme örneklerini](docs/contracts/README.md) okur.

Diğer ayarlar için [sunucu ortam örneğine](.env.example) ve [arayüz ortam örneğine](frontend/.env.example) bakabilirsin.

</details>

## Testler

**Sunucu** · `backend/` dizininde sanal ortamı etkinleştirip aşağıdaki kontrolleri çalıştır.

```sh
ruff check .
ruff format --check .
pytest -q
```

**Arayüz** · `frontend/` dizininde bağımlılıklar kurulduktan sonra aşağıdaki komutları çalıştır.

```sh
npm run lint
npm test -- --run
npm run build
```

Bu kontroller her pull request’te GitHub Actions üzerinde de çalışır. [CI iş akışı](.github/workflows/ci.yml) · [Ölçüm yöntemi ve veri setleri](backend/eval/README.md)

## Ekip ve bakım

Yetiş, Fırat Üniversitesi BİLTAG Hackathon’da *Eğitim Eşitliğinde Yapay Zekâ* teması için geliştirildi.

| Hackathon ekibi | Katkı |
| --- | --- |
| [Dilara Bilişik](https://github.com/dildasoftware) | Proje liderliği, arayüz, ölçüm verisi, arayüz metinleri, entegrasyon ve yayın |
| [İlayda Şenocak](https://github.com/ilydasnck) | Sunucu, yapay zekâ ve kalite denetimleri |
| [Sümeyye Belinay Genç](https://github.com/sbelinaygenc) | Sunumu hazırladı |
| [Batuhan Ceylan](https://github.com/Batuhan-Ceylan) | Müfredat verisi, sentetik sınıf ve eğitim içerikleri |

Projenin güncel geliştirme ve bakımını **Dilara Bilişik** yürütüyor. Hata bildirimlerini ve önerilerini [GitHub Issues](https://github.com/dildasoftware/yetis/issues) üzerinden paylaşabilirsin.
