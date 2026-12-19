# AGENTS.md — Yetiş

Bu dosya, bu repoda çalışan HER yapay zekâ aracı (Claude Code, Codex, Antigravity, Cursor vb.)
ve her ekip üyesi için bağlayıcı proje talimatıdır. Oturumun başında bu dosyayı oku.
Ayrıntılı tasarım: `docs/Yetis-Proje-Dokumantasyonu.pdf` ve `docs/PROJE.md`.
Bu dosya ile belge çelişirse belge geçerlidir; belge de belirsizse SOR, uydurma.

## 1. Proje tek paragrafta
Yetiş, devamsızlık yapan ortaokul öğrencisine kaçırdığı ders saatinin kısa telafi paketini
(sade özet + 3 çoktan seçmeli soru + ipucu + adım adım çözüm) üretir. Paket öğrenciye gitmeden
önce "kalite kapısı"ndan geçer (5 kontrol). Öğretmen onaylamadan hiçbir paket öğrenciye görünmez.
Onaylanan paket uygulama, okulda çevrimdışı kullanım, yazdırılabilir A4 ve veli SMS önizlemesiyle
ulaşır. Öğretmen panelde kimin yetiştiğini görür. Tema: Eğitim Eşitliğinde Yapay Zekâ.
Demo: 6. sınıf (6/A), matematik çekirdek (MAT.6.1.2 bölünebilme), fen eklenti (FB.6.6.1 + PhET).
Hedef çocuklar: kısa hastalık, kaza, mevsimlik tarım işçiliği gibi nedenlerle ders kaçıranlar.
Devamsızlığın nedeni ASLA sorulmaz, tutulmaz, tahmin edilmez.

## 2. Ekip ve sahiplik
| Kişi | Rol | Sahibi olduğu yerler |
|---|---|---|
| Dilara | Proje lideri, arayüz, entegrasyon, son birleştirme | `frontend/`, `docs/`, `.github/` |
| İlayda | Sunucu ve yapay zekâ, kalite kapısı | `backend/app/` |
| Batuhan | Veri ve içerik | `backend/data/seed/` |
| Sümeyye | Ölçüm verisi, README, demo metni, arayüz metinleri | `backend/eval/data/`, `README.md`, `docs/demo-script.md`, `frontend/src/lib/strings.ts` |

Sahibi olmadığın klasörde değişiklik gerekiyorsa önce issue'ya yorum yaz, sahibine sor.

## 3. Görev alma protokolü (her oturumda aynı)
Kullanıcı sana "Ben <isim>, <T-xx> görevim" dediğinde:
1. GitHub issue'yu oku (`gh issue view <no>` ya da kullanıcı yapıştırır). Kabul kriterlerini listele.
2. Belgenin ilgili bölümünü oku (issue'da yazar). Eksik bilgi varsa sor.
3. En fazla 5 maddelik plan yaz, hangi dosyalara dokunacağını söyle. ONAY BEKLE.
4. Dal aç: `git checkout main && git pull --rebase origin main && git checkout -b <dal-adı>`.
   Dal adı issue'da yazar (ör. `feat/T09-matching`).
5. Kodu yaz. Yalnız plandaki dosyalar. Küçük, okunur fonksiyonlar.
6. Testleri ve lint'i ÇALIŞTIR (komutlar aşağıda). Kırmızıysa düzelt; geçmiş gibi davranma.
7. Commit (Conventional Commits) ve push.
8. PR aç: şablonu doldur, `Closes #<no>` yaz, ekran görüntüsü ya da örnek çıktı ekle,
   inceleyen olarak dosya sahibini ekle. PR'ı kendin birleştirme.
9. Issue'yu panoda "İncelemede" sütununa taşı.

## 4. Teknoloji
- `backend/`: Python 3.12, FastAPI, Pydantic v2, SQLite (sqlite3 ya da SQLModel), pytest, ruff
- `frontend/`: React, TypeScript (strict), Vite, Vitest, ESLint, Prettier
- Yeni bağımlılık ekleme. Gerekiyorsa PR açıklamasında gerekçesiyle öner.

## 5. Komutlar
```bash
# Sunucu
cd backend && python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000     # http://localhost:8000/docs
pytest -q && ruff check . && ruff format --check .

# Arayüz
cd frontend && npm install && npm run dev      # http://localhost:5173
npm run lint && npm test && npm run build

# Ölçüm
cd backend && python -m eval.run_eval
```

## 6. Ortam değişkenleri (`.env`, ASLA commit edilmez)
`DEMO_MODE=1`, `AI_PROVIDER`, `AI_API_KEY`, `MODEL_GENERATE`, `MODEL_CHECK`, `AI_TIMEOUT_S=20`,
`GUIDANCE_THRESHOLD_DAYS=5`, `LADDER_NOT_STARTED_DAYS=2`, `RETURN_PLAN_PACKAGES=5` ve eklenti
bayrakları `FEATURE_*` (hepsi varsayılan 0). Örnek: `.env.example`.

## 6a. Öncelik ve eklentiler (belge bölüm 6, 22, 23)
- Sıra: P0 (çekirdek demo) → Dalga 1 (F26, F27, F28, F29, F30) → Dalga 2 (F18, F14, F16, F15) → P2.
- P0 `main`'e girmeden (`v0.2-mvp`) hiçbir eklentiye başlama. Eklenti görevi aldıysan önce belge
  bölüm 22'deki tarifini oku; tarifte olmayanı ekleme.
- Her eklenti kendi `FEATURE_*` bayrağının arkasında. Bayrak kapalıyken eski davranış birebir sürer;
  bunu test et.
- Eklentiler yeni yapay zekâ görevi ya da istem EKLEMEZ; kural ve sorgudur.
- Yol haritasındaki işleri (bölüm 23: gerçek e-Okul/EBA/MEBİ, gerçek SMS, EKİP bağlantısı) kodlama.

## 7. Değişmez kurallar
1. Yapay zekâ yalnız sunucudan çağrılır. Anahtar tarayıcıya, loga, commit'e, sohbete girmez.
2. Yapay zekâya öğrenci adı, numarası, devamsızlık bilgisi GÖNDERİLMEZ. Yalnız öğretmen notu,
   sınıf düzeyi, ders, kazanım listesi gider.
3. Her yapay zekâ yanıtı Pydantic şemasıyla doğrulanır. Uymazsa bir kez, hatayı açıklayarak
   yeniden istenir; yine uymazsa `AI_BAD_OUTPUT`. Sessizce demo verisine geçilmez.
4. Kazanım yalnız verilen listeden seçilir. Alıntılar (`evidence_quote`, `evidence`) kaynak
   metinde aynen geçmeli (büyük/küçük harf ve fazladan boşluk farkı yok sayılır).
5. Kural ile yapılabilen işte yapay zekâ kullanılmaz.
6. Yalnız sentetik veri. Gerçek kişi adı, okul adı, T.C. kimlik no yok.
7. Kod, değişken, dosya adları İngilizce. Arayüz metinleri Türkçe ve YALNIZ
   `frontend/src/lib/strings.ts` içinde.
8. Şemalar (belge bölüm "Veri modeli" ve "API sözleşmesi") sözleşmedir. Alan adı değiştirme,
   alan ekleme; gerekiyorsa önce Dilara ve İlayda'ya sor.
9. Arayüzde renk tek başına bilgi taşımaz; her şey klavyeyle kullanılabilir.
10. Bilmediğin şeyi uydurma: kazanım kodu, URL, kütüphane fonksiyonu, API alanı.
11. Kazanım kimliği MEB kodudur (ör. `MAT.6.1.2`); metin programdan aynen alınır (belge 8.3).
12. EBA ve MEBİ'ye yalnız bağlantı verilir; sayfalarından veri çekilmez, iframe ile çerçevelenmez.
    PhET yalnız katalogdaki doğrulanmış `embed_url` ile gömülür ve altında atıf yazar.
13. Canlı adreste yapay zekâ çağıran uç noktalar `X-Live-Pin` başlığı ve çağrı sınırı olmadan
    yapay zekâ çağırmaz (belge 16.4). PIN repoya, arayüz koduna ve sohbete yazılmaz.

## 8. Temiz kod
- Bir fonksiyon tek iş yapar; ~40 satırı geçiyorsa böl.
- Router ince, iş mantığı `services/` içinde; servisler HTTP bilmeden test edilir.
- Sihirli sayı yok; eşikler `config.py` içinde adlandırılmış sabit.
- Hata mesajları kullanıcıya Türkçe, loglarda İngilizce ve anahtar/kişisel veri içermez.
- Yorum "neden"i anlatır, "ne"yi değil.

## 9. Bitti tanımı
Kabul kriterleri sağlanıyor; testler ve lint temiz; yeni mantık için test var; PR şablonu dolu;
ekran görüntüsü ya da örnek çıktı eklendi; `.env` ya da gerçek veri yok.

## 10. Git
- `main`'e doğrudan push YOK. Force push YOK. Her iş: issue → dal → PR → inceleme → Dilara birleştirir.
- Dal adları: `feat/T09-matching`, `fix/T12-color-rule`, `data/T05-class`, `eval/T24-notes`, `docs/T27-readme`.
- Commit: `feat(matching): validate evidence quote`, `data(outcomes): add grade 6 math`,
  `test(rules): past tense purchase is not a barrier`, `fix(gate): ...`, `docs(...)`, `chore(...)`.
- PR küçük (veri hariç ~400 satır). Birden fazla issue'yu tek PR'da toplama.
