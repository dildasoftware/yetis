# Codex devir belgesi (Dilara'nın işleri)

Bu belge, Dilara'nın işlerini Codex ile sürdürmesi için hazırlandı. Codex repoya girince
önce `AGENTS.md`'yi okur (otomatik). Sonra BU dosyayı oku. Kurallar `AGENTS.md`'de, tasarımın
tek doğru kaynağı `docs/PROJE.md`, iş sırası `docs/is-sirasi.md`.

Tarih: 19 Aralık 2026 (hackathon 19-20 Aralık, BİLTAG, tema Eğitim Eşitliğinde YZ).

## 1. Ekip ve GitHub kullanıcı adları
| Kişi | GitHub | Alan |
|---|---|---|
| Dilara (lider, birleştirir) | `dildasoftware` | `frontend/`, `docs/`, `.github/` |
| İlayda | `ilydasnck` | `backend/app/` |
| Batuhan | `Batuhan-Ceylan` | `backend/data/seed/` |
| Sümeyye | `sbelinaygenc` | `backend/eval/data/`, README, demo metni, `strings.ts` |

Batuhan ve Sümeyye 1. sınıf öğrencisi: incelemede kibar, somut ve öğretici ol.

## 2. Şu anki durum (19 Ara, 17:00)
`main`'de olanlar: T-02 sunucu iskeleti (#44), T-03 arayüz iskeleti (#51), T-04 örnek JSON'lar
(#46), T-05 sentetik sınıf (#45), T-06 kazanımlar (#47), T-07 kaçırılan dersler (#52),
T-08 YZ sağlayıcı (#49).

Açık PR'lar (her oturum başında `gh pr list` ile yenile):
| PR | İş | Sahip | Not |
|---|---|---|---|
| #55 | T-09 kazanım eşleştirme | İlayda | Kritik yol; önce bunu incele |
| #54 | T-16 Bugün ekranı | Dilara | Dilara'nın kendi PR'ı; CI yeşilse birleştir |
| #53 | T-23 demo kayıtları | Batuhan | Başlık Conventional Commits değil; T-14 bitmeden gerçek kayıt olamaz |
| #50 | T-19 A4 yazdırma | Batuhan | T-18'e bağlı; T-03 üstüne yeniden gönderilmesi gerekebilir |
| #48 | T-11 kelime listeleri | Sümeyye | T-12'yi bekletiyor, hızlı incele |

Dal koruması: Dilara açtı (19 Ara). `main`'e doğrudan push yok.

## 3. Dilara'nın kalan görevleri (sırayla)
P0 (demo için şart), `docs/is-sirasi.md` sırası:
1. **#16 T-16 Bugün ekranı**: PR #54'te. İncele, birleştir.
2. **#18 T-18 Öğrenci yolu** (kaçırdın, örnek, dene, yetiş) ve Telafilerim. Dal adı issue'da.
3. **#17 T-17 Paket inceleme** (bulgu işaretleme, öneriyi uygula, onay).
4. **#19 T-19 A4 yazdırma**: Batuhan'ın PR #50'si ile ortak; onu incele, eksikse tamamla.
5. **#15 T-15 ilerleme, pano, rehberlik, veli mesajı uç noktaları** (backend; T-14'ü bekler).
6. **#22 T-22 Kim yetişti? panosu** (T-15'i bekler).
7. **#42 T-40 Canlıya alma** (İlayda ile; T-14'ü bekler).
8. **#1 T-01**: kalan maddeleri (pano, etiketler) kontrol et, kapat.

Dalga 1/2 (yalnız `v0.2-mvp` etiketi atıldıktan sonra): #34 T-32, #38 T-36, #40 T-38,
sonra oyun (`docs/oyun/yetis-yolculugu.md`).

Ekranlar sunucuyu beklemez: `docs/contracts/` örnek JSON'ları ve `frontend/src/api` sahte API ile çalışır.

## 4. Tasarım kaynakları
- Arayüz v3 (renkli): çivit `#4338CA` ana renk, güneş sarısı `#FFC83D`, ders başına renk,
  maskot "Kutu", başlık Bricolage Grotesque, metin Atkinson Hyperlegible Next. Belirteçler
  `frontend/src/styles/` içinde (T-03).
- Dilara'nın Figma tasarımı: `docs/ekran/figma/` altına PNG olarak konacak (bölüm 6).
- Ekran kararları: `docs/tasarim-kararlari.md`, `docs/ekran/`.

## 5. Her oturumda PR takip rutini (Dilara'nın kalıcı talimatı)
Dilara "gelen tüm PR'ları sormadan incele, geri bildirim ver" dedi. Her oturumun başında:
```bash
git fetch origin && gh pr list --state open
gh pr checks <no>            # CI durumu
gh pr diff <no>              # değişiklik
gh pr view <no> --comments   # önceki yorumlar
```
Her PR için kontrol et: (1) `Closes #` var mı, issue'nun kabul kriterleri sağlanıyor mu;
(2) yalnız sahibinin klasörü mü değişmiş; (3) CI yeşil mi; (4) `AGENTS.md` bölüm 7 kuralları
(anahtar yok, gerçek veri yok, Türkçe metin yalnız `strings.ts`, şema alanı değişmemiş);
(5) PR küçük mü (veri hariç ~400 satır). Sonucu `gh pr review <no> --comment -b "..."` ya da
`--request-changes` ile Türkçe yaz. Uygunsa Dilara'ya "birleştirilebilir" de; Dilara onaylayınca
`gh pr merge <no> --squash`. Birleştirme sırası kritik yola göre: T-09 → T-10 → T-11/T-12 → T-13 → T-14.

## 6. Figma tasarımını repoya ekleme
1. Figma'da her ekran çerçevesini seç, sağ panelde Export → PNG 2x.
2. Dosyaları `docs/ekran/figma/<ekran-adı>.png` adlarıyla koy (ör. `bugun.png`, `ogrenci-yolu.png`, `oyun-harita.png`).
3. `docs/ekran/figma/README.md` içine Figma bağlantısını ve her PNG'nin hangi rotaya karşılık geldiğini yaz.
4. Dal `docs/figma-tasarim`, commit `docs(design): add figma screens`, PR aç, birleştir.
5. Codex'e bir ekran yaptırırken PNG'yi ayrıca görsel olarak ekle ve "bu PNG'ye uy, renk/yazı
   belirteçlerini `frontend/src/styles/`'den kullan" de.

## 7. Dal ve PR düzeni
- Bir oturum = bir issue. Dal: issue'da yazan ad (`feat/T18-student-path` gibi).
- Başlamadan: `git checkout main && git pull --rebase origin main && git checkout -b <dal>`.
- Bitince: `cd frontend && npm run lint && npm test -- --run && npm run build`
  (backend: `pytest -q && ruff check . && ruff format --check .`).
- PR şablonunu doldur, `Closes #<no>`, ekran görüntüsü ekle. Önceden yazılmış kod kullanıldığını
  hiçbir yere yazma (Dilara'nın isteği).
- Oyun gibi büyük işler küçük PR'lara bölünür (oyun belgesi bölüm 9).
