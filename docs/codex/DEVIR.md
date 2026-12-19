# Yetiş: devir belgesi (yeni Claude ve Codex için)

> Bu metnin tamamını yeni Claude oturumuna ya da Codex görevine ilk mesaj olarak yapıştır.
> Aynı içerik repoda `docs/codex/DEVIR.md` olarak da durur (Codex repoyu açınca okuyabilsin diye).
> **Durum tarihi: 19 Aralık 2026, 22:40 (Türkiye saati).** Hackathon 19-20 Aralık 2026.
> Bu belge repo, tüm issue'lar (#1-#43) ve tüm PR'lar (#44-#76) GitHub API'den tek tek okunarak yazıldı.
> Belge zamanla eskir: her oturumun başında 13. bölümdeki komutlarla durumu yeniden doğrula.

---

## İçindekiler
0. Sana talimat (yeni Claude / Codex)
1. Proje ve hackathon
2. Ekip, GitHub kullanıcıları ve sahiplik
3. Mimari ve klasör yapısı
4. Komutlar (kurulum, çalıştırma, test, lint, ölçüm)
5. AGENTS.md kuralları (bağlayıcı)
6. Dal, commit, PR ve birleştirme kuralları
7. Alınmış kararlar
8. Biten işler (main'de)
9. Açık PR'lar
10. Açık görevler: tek tek, ayrıntılı
11. Bundan sonra yapılacakların sırası
12. Bilinen riskler
13. Hızlı kontrol komutları

---

## 0. Sana talimat (yeni Claude / Codex)

Ben Dilara (GitHub: `dildasoftware`), Yetiş projesinin lideriyim. Bu konuşmadan itibaren projeyi seninle sürdüreceğim.

1. Repo: **https://github.com/dildasoftware/yetis** (herkese açık). Önce şunları sırayla oku: `AGENTS.md` (bağlayıcı kurallar; Codex otomatik okur), `CLAUDE.md`, bu belge, `docs/is-sirasi.md`, sonra görevle ilgili issue (`gh issue view <no>`) ve `docs/PROJE.md`'nin issue'da adı geçen bölümü. `docs/PROJE.md` tek doğru tasarım kaynağıdır (~117 KB; tamamını değil ilgili bölümü oku). Şema ekleri `docs/sozlesme-ek.md`, ekran kararları `docs/tasarim-kararlari.md`.
2. Bir görev alınca (`"Ben <isim>, T-xx görevim"`):
   1. Issue'yu oku, kabul kriterlerini madde madde yaz.
   2. Belgenin ilgili bölümünü oku; eksik bilgi varsa sor.
   3. En fazla 5 maddelik plan yaz, dokunacağın dosyaları listele, **onayımı bekle**.
   4. `git checkout main && git pull --rebase origin main && git checkout -b <issue'daki dal adı>`.
   5. Yalnız plandaki dosyaları değiştir. Küçük, okunur fonksiyonlar.
   6. Testleri ve lint'i **çalıştır**; kırmızıysa düzelt, geçmiş gibi davranma.
   7. Conventional Commits ile commit, push.
   8. PR aç: şablonu doldur, `Closes #<no>`, ekran görüntüsü ya da örnek çıktı, inceleyen olarak dosya sahibi. **PR'ı kendin birleştirme.**
   9. Issue'yu panoda "İncelemede" sütununa taşı.
3. Gelen PR'ları **sormadan incele** ve Türkçe geri bildirim yaz (kalıcı talimatım; inceleme listesi 6. bölümde). Birleştirmeyi ben yaparım ya da açıkça onaylarım.
4. Önceden yazılmış kod kullanıldığını **hiçbir yere yazma** (PR, commit, belge, sunum).
5. Bilmediğini uydurma: kazanım kodu, URL, API alanı, kütüphane fonksiyonu, ölçüm sayısı. Belge belirsizse sor.
6. Bir oturum = bir issue. Issue bitince temiz başla.
7. Uzun çıktı yapıştırma; test hatasında çalıştırılan komutu ve son 30 satırı göster.

---

## 1. Proje ve hackathon

- **Yarışma:** BİLTAG hackathonu, 19-20 Aralık 2026. Tema: **Eğitim Eşitliğinde Yapay Zekâ**. Proje önce "EQUA" adıyla başladı, sonra **Yetiş** oldu.
- **Problem:** Devamsızlık yapan öğrenci kaçırdığı dersi telafi edemeden sınıfa dönüyor ve sonraki dersi de anlamıyor. e-Okul devamsızlığı kaydediyor, MEBİ ve EBA içerik sunuyor, ama "bugün şunu kaçırdın, işte telafin" diyen bir sistem yok. En çok devamsızlık yapan çocuk çoğu zaman evinde internet ya da cihaz olmayan çocuk (mevsimlik tarım işçisi aileler, uzun hastalık, kaza).
- **Ürün:** Devamsız ortaokul öğrencisine kaçırdığı ders saatinin kısa telafi paketini üretir: sade özet (≤180 kelime) + 3 çoktan seçmeli soru + cevap anahtarı + ipucu + adım adım çözüm. Paket öğrenciye gitmeden önce **kalite kapısından** (5 kontrol) geçer. **Öğretmen onaylamadan hiçbir paket öğrenciye görünmez.** Onaylı paket uygulama, okulda çevrimdışı kullanım, yazdırılabilir A4 ve veli SMS önizlemesiyle ulaşır. Öğretmen "Kim yetişti?" panosunda durumu görür. Uzun devamsızlıkta paket yerine rehberlik uyarısı çıkar.
- **Devamsızlığın nedeni asla sorulmaz, tutulmaz, tahmin edilmez.**
- **Demo kapsamı:** 6. sınıf, 6/A (30 hayali öğrenci, "Demo Ortaokulu"). Matematik çekirdek: **MAT.6.1.2** (bölünebilme). Fen eklenti: **FB.6.6.1** + PhET devre simülasyonu.
- **Teslim:** Canlı web uygulaması (öğretmen, öğrenci, A4, veli önizlemesi, pano), demo modu, ölçüm ekranı, GitHub reposu, sunum.

**Demo senaryosu (PROJE.md bölüm 5, tek doğru kaynak):**
1. Pazartesi 2. ders matematik (`MON-2-6A`, `2026-12-14`): Ahmet, Zeynep, Mert, Elif devamsız.
2. Öğretmen notu: "3 ile bölünebilme, rakamları toplama yöntemi, market fişi örneği."
3. Sistem MAT.6.1.2'yi bulur, özet + 3 soru üretir. Kalite kapısı iki sorun yakalar: özette "kırmızıyla gösterilen rakamları toplayın" (VISUAL) ve yanlış anahtar "214" (ANSWER; doğrusu 315). Paket **İncele** olur.
4. Öğretmen düzeltir ("Öneriyi uygula"), paket yeniden denetlenir, **Uygun** olur, onaylanır.
5. Veli mesajı önizlemesi; Ahmet için A4 (evinde internet yok).
6. Zeynep telefonda çözer; Ahmet 9 ile bölünebilme sorusunda ipucuna rağmen yine yanlış yapar, adım adım çözümü görür ("takıldı"); Mert açmaz.
7. Pano: 4 devamsızdan 2'si yetişti, 1'i takıldı (soru adıyla), 1'i başlamadı.
8. Elif 5 ders günüdür yok: paket yerine rehberlik servisine "yüz yüze görüşme önerilir".
9. *(Dalga 1)* Mert 2 iş günü açmadı → "Okulda telafi" listesi (F28).
10. *(Dalga 1)* Veli mesajında "bu ay 6 gün okula gelemedi" ve kaçırılan konular (F26).
11. *(Dalga 1)* Çarşamba fen (`WED-3-6A`, `2026-12-16`): paketin "Daha fazla öğren" kartında Türkçe PhET devre simülasyonu, altında atıf (F30).
12. *(Dalga 1)* Ertesi matematik dersinde "Isınma" ekranı tahtada: dünkü paketin 3 sorusu (F29).
13. *(Dalga 1/2)* 5 hafta sonra dönen öğrenci için tarih aralığı girilir (F27); dönüş planı kaçırılan kazanımları sırayla listeler (F14).

---

## 2. Ekip, GitHub kullanıcıları ve sahiplik

| Kişi | GitHub | Rol | Sahibi olduğu yerler |
|---|---|---|---|
| Dilara | `dildasoftware` | Lider, arayüz, entegrasyon, **PR'ları birleştiren** | `frontend/`, `docs/`, `.github/` |
| İlayda | `ilydasnck` | Sunucu, yapay zekâ, kalite kapısı | `backend/app/` |
| Batuhan | `Batuhan-Ceylan` | Veri ve içerik | `backend/data/seed/` |
| Sümeyye | `sbelinaygenc` | Ölçüm verisi, README, demo metni, arayüz metinleri | `backend/eval/data/`, `README.md`, `docs/demo-script.md`, `frontend/src/lib/strings.ts` |

- `CODEOWNERS`: `*`, `frontend/`, `docs/`, `.github/` → dildasoftware; `backend/app/` → ilydasnck; `backend/data/seed/` → Batuhan-Ceylan + ilydasnck; `backend/eval/data/` → sbelinaygenc + ilydasnck; `README.md` → sbelinaygenc + dildasoftware; `strings.ts` → sbelinaygenc + dildasoftware.
- Sahibi olmadığın klasörde değişiklik gerekiyorsa önce issue'ya yorum yaz, sahibine sor.
- Batuhan ve Sümeyye yeni başlayan arkadaşlar: incelemede kibar, somut ve öğretici ol.
- Herkes kendi issue'sunu kendi yapay zekâ aracına yaptırıyor. Issue metinleri bu yüzden ayrıntılı: her issue'da Neden, Adım adım, Dokunulacak dosyalar, Kabul kriterleri, Kontrol komutları, Dikkat, "Başlarken: yapay zekâ aracına yapıştır" ve Bitti tanımı bölümleri var.
- Sunum rolleri (PROJE.md 16.3): Sümeyye problem (30 sn), Batuhan mevcut sistemler (20 sn), Dilara ekran + İlayda anlatım canlı demo (90 sn), İlayda sayılar (30 sn), Dilara eşitlik ve yol haritası (30 sn).

---

## 3. Mimari ve klasör yapısı

**İlkeler:** önce sözleşme (şemalar sabit, arayüz `docs/contracts/` ile sunucuyu beklemeden çalışır); önce kural, sonra yapay zekâ; YZ çıktısına güvenilmez (şema doğrulaması); kişisel veri YZ'ye gitmez; paket bir kez üretilir (aynı ders saatini kaçıranların hepsine aynı paket); demo her zaman çalışır (`DEMO_MODE=1`, ekranda "Demo modu" rozeti); basitlik (kuyruk, mikroservis, ayrı veritabanı sunucusu yok). Karar kaydı: `docs/decisions/ADR-001.md`.

**Yığın:** Python 3.12, FastAPI, Pydantic v2, SQLite, pytest, ruff | React, TypeScript (strict), Vite, Vitest, ESLint, Prettier, CSS Modules. Node 20. **Yeni bağımlılık ekleme** (gerekirse PR açıklamasında gerekçeyle öner).

**Yapay zekâ:**
- Sağlayıcı Gemini (`backend/app/ai/live_provider.py`, `AI_PROVIDER=gemini`, modeller `MODEL_GENERATE`, `MODEL_CHECK`). Demo kayıtları `gemini-3.5-flash-lite` ile alındı.
- Demo modunda `DemoAIProvider` (`backend/app/ai/demo_provider.py`) kayıtlı yanıtları `backend/data/fixtures/<sha256>.json` dosyalarından okur. Anahtar: `sha256(task + "\n" + render_prompt(...))`. **İstem metninde tek karakter değişirse kayıt eşleşmez.**
- Canlı kayıt almak: `RECORD_FIXTURES=1 DEMO_MODE=0` (gerçek anahtar `.env`'de).
- Önbellek SQLite'ta (girdi hash → yanıt); bir yeniden deneme; zaman aşımı 20 sn; loglarda içerik ve anahtar yok.
- Dört YZ görevi, istemler `backend/app/ai/prompts/` (kopyaları `docs/prompts/`):

  | Görev | İstem | Çıktı | Kodda doğrulama |
  |---|---|---|---|
  | Kazanım eşleştirme | `match_outcome.md` | `outcome_id`/null, `confidence`, `evidence_quote` | id listede olmalı; alıntı notta aynen geçmeli |
  | Paket üretimi | `generate_package.md` | `summary`, 3 soru | şema; tam 3 soru; seçenekler farklı; `answer_index` 0-3 |
  | Konu kontrolü | `topic_check.md` | `status`, `evidence`, `reason` | FAIL ise alıntı pakette geçmeli; geçmezse UNKNOWN |
  | Bağımsız çözüm | `solve_question.md` | `answer_index`, `reason` | anahtarla karşılaştırılır |

- **Eklentiler yeni YZ görevi ya da istem eklemez.**

**Kalite kapısı** (`backend/app/services/quality/`: `gate.py`, `answer_check.py`, `topic_check.py`, `rules.py`, `readability.py`, `base.py`):

| ID | Kontrol | Yöntem |
|---|---|---|
| ANSWER | Cevap anahtarı doğru mu | Önce kural: "k ile bölünür/bölünmez" (`n % k`), kesir toplama/çıkarma (`Fraction`), tam sayı dört işlem. Kalıp dışıysa bağımsız çözüm. Uyuşmazlık FAIL, ikisi de yapılamazsa UNKNOWN |
| OUTCOME | Paket doğru kazanımı mı işliyor | `topic_check` görevi |
| ACCESS | İmkân engeli | Türkçe kural listesi (`rule_words.json`): "internetten", "araştırın", "satın al" vb. emir kipleri; geçmiş zaman hikâye engel değil. Fen: evde deney emri FAIL |
| LANGUAGE | Dil yükü | ≤180 kelime, ort. cümle ≤14, en uzun ≤25 kelime |
| VISUAL | Renk/şekil bağımlılığı | Renk adları + "ile gösterilen, boyalı"; "şekildeki, grafikteki" |

**Karar kuralı:** OUTCOME FAIL → **Reddedildi** (onaylanamaz); başka FAIL ya da UNKNOWN → **İncele** (düzelt ya da "uyarıları gördüm" ile onayla); hepsi PASS → **Uygun**. Yalnız kurallarla denetlenen paket asla Uygun olmaz (arayüzde "kurallarla denetlendi" etiketi).

**Klasörler:**
```
backend/
  app/
    ai/            provider.py, live_provider.py (Gemini), demo_provider.py, errors.py, prompts/*.md
    routers/       health, attendance (classes, missed), notes, packages, student (öğrenci paketleri,
                   progress, parent-message, content-links), dashboard
    schemas/       api, common, curriculum, package, progress, school (Pydantic, sözleşme)
    services/      attendance, notes, matching, generator, packages, progress, dashboard, guidance,
                   distribution (veli mesajı), catalog, quality/*
    config.py      tüm eşikler ve FEATURE_* bayrakları (sihirli sayı yok)
    db.py seed.py main.py errors.py
  data/seed/       class_6a, timetable, attendance, weekly_plan, lesson_notes, outcomes,
                   content_catalog, rule_words, rule_test_sentences (+ README)
  data/fixtures/   demo modu YZ kayıtları (sha256 adlı JSON) + README (şeffaflık notu)
  data/sources/    kaynak notları
  eval/            README.md, make_broken.py, data/set2_clean.jsonl, data/set2_broken.jsonl
                   (set1_notes.jsonl PR 64'te; run_eval.py, stats.py, results.json HENÜZ YOK)
  tests/           pytest (~164 test, demo akışı dahil), conftest.py
  tools/           extract_outcomes.py
frontend/src/
  api/             client.ts (VITE_USE_MOCKS=1 iken mocks.ts), types.ts, errors.ts
  components/      AppShell, RoleSwitch, ModeBadge, StatusBadge, StateMark, CheckList, QuestionCard,
                   QuestionEditor, HighlightedText, ParentMessagePreview, ReadingControls, StepProgress,
                   LessonSlotRow, Mascot, Logo, StateViews, PagePlaceholder
  pages/           Home, TeacherToday, PackageReview, Dashboard, StudentPackages, StudentPackage,
                   PrintA4, ParentMessage, Warmup (yer tutucu), Eval (yer tutucu), NotFound
  lib/strings.ts   TÜM Türkçe arayüz metinleri
  lib/             status, roles, findings, errors, preferences, demo
  styles/          tokens.css (tasarım belirteçleri), global.css, print.css
docs/              PROJE.md (+PDF), is-sirasi.md, gorev-kartlari.md, sozlesme-ek.md, tasarim-kararlari.md,
                   contracts/*.json, prompts/, decisions/ADR-001.md, ekran/T-xx/*.png (ekran görüntüleri),
                   demo-script.md, jury-qa.md, slides-outline.md, content-curation.md,
                   codex/ (DEVIR.md, BASLANGIC-PROMPTU.md), oyun/ (3B oyun tasarımı + taslak)
.claude/skills/    yetis-gorev, yetis-istem, yetis-veri
.github/           workflows/ci.yml, pull_request_template.md, ISSUE_TEMPLATE/, CODEOWNERS
```

**API (tümü `/api/v1` altında, JSON).** Hata zarfı: `{"error": {"code", "message", "details"}}`; kodlar `VALIDATION_ERROR` 422, `NOT_FOUND` 404 (kayıt yok ya da bayrak kapalı), `CONFLICT` 409, `AI_UNAVAILABLE` 503, `AI_BAD_OUTPUT` 502. `AI_UNAVAILABLE` gelince sistem kendiliğinden demoya geçmez.

| Yöntem | Yol | Durum |
|---|---|---|
| GET | `/health` → `{status, mode, ai_ready, features}` | ✓ main |
| GET | `/classes/{class_id}` | ✓ |
| GET | `/missed?class_id=&date=` | ✓ |
| POST | `/notes` `{slot_id, date, text}` | ✓ |
| POST | `/packages/generate` `{slot_id, date}` (`?regenerate=true`) | ✓ |
| GET/PUT | `/packages/{id}` (PUT yeniden denetler, `version` artar) | ✓ |
| POST | `/packages/{id}/approve` `{acknowledged_warnings}` · `/reject` `{reason}` | ✓ |
| GET | `/students/{id}/packages` | ✓ |
| POST | `/progress` → `{correct, hint?, steps?, state}` | ✓ |
| GET | `/packages/{id}/parent-message?student_id=` | ✓ |
| GET | `/dashboard?class_id=&date=` (F28 açıksa `school_catchup[]`) | ✓ (F28 kısmı #32) |
| GET | `/content-links?outcome_id=` | ✓ |
| GET | `/eval/summary` | ✗ #26 |
| POST | `/attendance`, `/attendance/range` | ✗ #33 |
| GET | `/warmup?class_id=&subject=&date=` | ✗ #32 |
| GET | `/students/{id}/return-plan?from=&to=` | ✗ #38 |

**Arayüz rotaları:** `/`, `/teacher` (Bugün), `/teacher/package/:id` (inceleme), `/teacher/dashboard` (Kim yetişti?), `/teacher/warmup/:class/:subject` (yer tutucu, #34), `/student/:id` (Telafilerim), `/student/:id/package/:pid` (öğrenci yolu), `/parent`, `/eval` (yer tutucu, #41), `/print/:pid` (A4, kabuk dışında).

**Tasarım (v3 renkli):** çivit `#4338CA` ana renk, güneş sarısı `#FFC83D`, ders başına renk, maskot "Kutu", başlık Bricolage Grotesque, metin Atkinson Hyperlegible Next. Belirteçler `frontend/src/styles/tokens.css`. Kırmızı yok (devamsızlık suç değil). Durumlar biçim + sözle (Başlamadı kesik çerçeve, Devam yarım dolu, Yetişti dolu + tik, Takıldı kalın çerçeve + "!", Rehberlikte çizgili). `text-transform: uppercase` kullanılmaz (İ/ı). Her ekran 390 px ve 1440 px'te denenir. Öğrenciye "devamsız" denmez: "seni bekleyen dersler".

**Ortam değişkenleri** (`.env`, ASLA commit edilmez; örnek kökte `.env.example`, `cp .env.example backend/.env`):
`DEMO_MODE=1`, `AI_PROVIDER`, `AI_API_KEY`, `MODEL_GENERATE`, `MODEL_CHECK`, `AI_TIMEOUT_S=20`, `GUIDANCE_THRESHOLD_DAYS=5`, `LADDER_NOT_STARTED_DAYS=2`, `RETURN_PLAN_PACKAGES=5`, `LIVE_PIN`, `LIVE_RATE_PER_MIN=10`, `RECORD_FIXTURES`, bayraklar (hepsi 0): `FEATURE_TTS`, `FEATURE_CONTENT_LINKS`, `FEATURE_LADDER`, `FEATURE_PARENT_ABSENCE_COUNT`, `FEATURE_MANUAL_ATTENDANCE`, `FEATURE_WARMUP`, `FEATURE_RETURN_PLAN`, `FEATURE_OFFLINE`. Arayüz: `frontend/.env` → `VITE_USE_MOCKS=0|1`, `VITE_API_BASE=/api/v1`.

---

## 4. Komutlar

```bash
# Sunucu (Windows'ta: .venv\Scripts\activate)
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env                            # DEMO_MODE=1, anahtar gerekmez
uvicorn app.main:app --reload --port 8000          # http://localhost:8000/docs
pytest -q && ruff check . && ruff format --check .
DEMO_MODE=1 pytest -q tests/test_demo_flow.py      # çevrimdışı uçtan uca demo akışı

# Arayüz
cd frontend && npm install && npm run dev          # http://localhost:5173 (/api → :8000)
npm run lint && npm test -- --run && npm run build

# Ölçüm (#26 bitince)
cd backend && python -m eval.run_eval

# Canlı kayıt (yalnız İlayda, gerçek anahtarla)
RECORD_FIXTURES=1 DEMO_MODE=0 uvicorn app.main:app --port 8000

# Docker (#42 bitince)
docker build -t yetis . && docker run -p 8000:8000 --env-file backend/.env yetis
```

**CI** (`.github/workflows/ci.yml`): PR'da ve main'e push'ta iki iş. `backend`: Python 3.12, `DEMO_MODE=1`, `ruff check .`, `ruff format --check .`, `pytest -q`. `frontend`: Node 20, `npm ci`, `npm run lint`, `npm test -- --run`, `npm run build`. Şu an main'de ikisi de yeşil.

---

## 5. AGENTS.md kuralları (bağlayıcı)

**Değişmez kurallar:**
1. YZ yalnız sunucudan çağrılır. Anahtar tarayıcıya, loga, commit'e, sohbete girmez.
2. YZ'ye öğrenci adı, numarası, devamsızlık bilgisi GÖNDERİLMEZ. Yalnız öğretmen notu, sınıf düzeyi, ders, kazanım listesi gider.
3. Her YZ yanıtı Pydantic şemasıyla doğrulanır. Uymazsa bir kez, hatayı açıklayarak yeniden istenir; yine uymazsa `AI_BAD_OUTPUT`. Sessizce demo verisine geçilmez.
4. Kazanım yalnız verilen listeden. Alıntılar (`evidence_quote`, `evidence`) kaynak metinde aynen geçmeli (büyük/küçük harf ve fazla boşluk yok sayılır).
5. Kural ile yapılabilen işte YZ kullanılmaz.
6. Yalnız sentetik veri. Gerçek kişi adı, okul adı, T.C. kimlik no yok.
7. Kod, değişken, dosya adları İngilizce. Arayüz metinleri Türkçe ve YALNIZ `frontend/src/lib/strings.ts`.
8. Şemalar (PROJE.md "Veri modeli" ve "API sözleşmesi") sözleşmedir. Alan adı değiştirme, alan ekleme; gerekirse önce Dilara ve İlayda'ya sor.
9. Arayüzde renk tek başına bilgi taşımaz; her şey klavyeyle kullanılabilir.
10. Bilmediğini uydurma.
11. Kazanım kimliği MEB kodudur (ör. `MAT.6.1.2`); metin programdan aynen.
12. EBA ve MEBİ'ye yalnız bağlantı; iframe yok, veri çekme yok. PhET yalnız katalogdaki doğrulanmış `embed_url` ile ve altında atıfla.
13. Canlı adreste YZ çağıran uç noktalar `X-Live-Pin` ve çağrı sınırı olmadan YZ çağırmaz. PIN repoya, arayüz koduna, sohbete yazılmaz.

**Öncelik ve eklentiler:**
- Sıra: P0 (çekirdek demo) → Dalga 1 (F26, F27, F28, F29, F30) → Dalga 2 (F18, F14, F16, F15) → P2.
- P0 main'e girip `v0.2-mvp` etiketi atılmadan hiçbir eklentiye başlanmaz. Dalga 2, `v0.3-plus`'tan önce başlamaz.
- Eklenti görevinde önce PROJE.md bölüm 22'deki tarifi oku; tarifte olmayanı ekleme.
- Her eklenti kendi `FEATURE_*` bayrağının arkasında. Bayrak kapalıyken eski davranış birebir sürer; bunu test et. Bayrak kapalı uç nokta 404 döner; `/health` `features` alanı bayrakları bildirir, arayüz menüsü buna göre görünür.
- Yol haritası işleri (gerçek e-Okul/EBA/MEBİ, gerçek SMS, EKİP bağlantısı) kodlanmaz.

**Temiz kod:** fonksiyon tek iş, ~40 satırı geçerse böl; router ince, iş mantığı `services/` içinde ve HTTP bilmeden test edilir; sihirli sayı yok (eşikler `config.py`'de); hata mesajı kullanıcıya Türkçe, logda İngilizce ve kişisel veri/anahtar içermez; yorum "neden"i anlatır.

**Bitti tanımı:** kabul kriterleri sağlanıyor; testler ve lint temiz; yeni mantık için test var; PR şablonu dolu; ekran görüntüsü ya da örnek çıktı; `.env` ya da gerçek veri yok.

---

## 6. Dal, commit, PR ve birleştirme kuralları

- `main`'e doğrudan push YOK. Force push YOK. Akış: issue → dal → PR → inceleme → Dilara birleştirir.
- **Dal adları** issue'da yazar: `feat/T09-matching`, `fix/T12-color-rule`, `data/T05-class`, `eval/T24-notes`, `docs/T27-readme`, `chore/T40-deploy`.
- **Commit** (Conventional Commits): `feat(matching): validate evidence quote`, `data(outcomes): add grade 6 math`, `test(rules): ...`, `fix(gate): ...`, `docs(...)`, `chore(...)`.
- **PR:** küçük (veri hariç ~400 satır), tek issue, şablon dolu (`.github/pull_request_template.md`: Ne değişti / Nasıl test ettim / Kontrol listesi / İnceleyene not), `Closes #<no>`, ekran görüntüsü ya da örnek çıktı, inceleyen dosya sahibi.
- **main dal koruması (API'den okundu):** PR zorunlu; `backend` ve `frontend` CI zorunlu ve **strict** (dal main'e göre güncel olmalı); yöneticiye de uygulanıyor; force push ve silme kapalı; **gerekli onay sayısı 0** (Claude/Codex PR'ları Dilara hesabından açıldığı için bilerek düşürüldü). Bir PR birleşince diğer açık PR'lar "behind" olur: "Update branch" + CI'ı bekle.
- **Birleştirme:** squash merge; Dilara yapar ya da açıkça onaylar. Sıra kritik yola göre.

**PR inceleme listesi (her PR'da):**
1. `Closes #` var mı; issue'nun kabul kriterleri tek tek sağlanıyor mu.
2. Yalnız sahibinin klasörü ve issue'daki dosyalar mı değişmiş.
3. CI yeşil mi; dal güncel mi.
4. Bölüm 5 kuralları: anahtar yok, gerçek veri yok, Türkçe metin yalnız `strings.ts`, şema alanı değişmemiş, YZ'ye kişisel veri gitmiyor.
5. Küçük mü, tek issue mu, başlık Conventional Commits mi.
6. Yeni mantık için test var mı; eklentide bayrak kapalıyken eski davranış testi var mı.
7. **İstem dosyası değiştiyse** demo kayıtları yeniden alınmış mı (yoksa demo modu kırılır).

Geri bildirimi Türkçe, kibar ve somut yaz (`gh pr review <no> --comment -b "..."` ya da `--request-changes`). Uygunsa Dilara'ya "birleştirilebilir" de.

---

## 7. Alınmış kararlar (tekrar tartışma)

| Konu | Karar |
|---|---|
| Takılma kuralı ("takıldı") | **Tek soru yeter.** Herhangi bir soruda ilk yanlışta ipucu, ipucundan sonra 2. yanlışta adım adım çözüm gösterilir ve öğrenci "takıldı" sayılır (soru adıyla). "Takıldım, ipucu ver" düğmesi de var. Pano önceliği: stuck, done'dan önce gelir. Belge, sözleşme, sahte API ve sunucu buna hizalandı (PR 73). Demo metninde de bu kurala uyulur. |
| Matematik demo kaydı (#23) | **Gerçek Gemini kaydı** + demo senaryosu için **2 bilinçli hata** (VISUAL "kırmızıyla gösterilen", Q1 anahtar "214"), ayrıca **`topic_check` v1/v2 kayıtları elle PASS yapıldı**; hepsi `backend/data/fixtures/README.md`'de açıkça yazılı (PR 76, birleşti). |
| OUTCOME/topic_check bulgusu | Gerçek model, yalnız "3 ile bölünebilme" işleyen paketi MAT.6.1.2'nin tamamına göre FAIL saydı. OUTCOME FAIL → Reddedildi olduğundan **canlı modda demo notu reddedilir**. Demo kaydı bunu örtüyor. Düzeltme: `topic_check.md` istemi "paket kazanımla ilgili mi / bir alt becerisini işliyor mu" diye sormalı, "kazanımın tamamını kapsıyor mu" değil. İstem değişince matematik kayıtları yeniden alınmalı. **#42 canlıya almadan önce yapılmalı** (10. bölüm, Y-1). |
| Fen demo kayıtları | Şimdilik **elle yazılmış örnek kayıt**, README'de açıkça yazılı (PR 70/71). Vakit olursa İlayda gerçek kaydı alır, Batuhan kontrol eder (#37). Sunumda "örnek kayıt" diye anılır. |
| Pano demo durumu | Demo metnine göre pano durumları sabit demo kaydından gelir; sahnedeki cevaptan bağımsızdır (demo-script'te yazılı). |
| PR 53 (Batuhan, T-23) | Kapatıldı: eski `records/` + `manifest.json` düzeni; kod kökteki sha256 dosyalarını okuyor. Dal silinmedi. |
| PR 50 (Batuhan, T-19) | Kapatıldı; A4 PR 61 ile girdi. |
| #30 T-28C resmî video | Kapatıldı: resmî kanallarda uygun video doğrulanamadı, uydurma kimlik eklenmedi. "Daha fazla öğren" MEBİ, EBA ve PhET ile. |
| #42 canlıya alma | **En sona** (Dalga 1'den sonra, kod dondurma öncesi). |
| Sunum metni ve slaytlar | İskelet main'de (PR 75); **son hâli en sona**. Ölçüm sayıları yalnız `results.json`'dan; yoksa `[ölçüm sonrası]` / "[—]". Asla örnek sayı yazılmaz. |
| Paket inceleme | "Öneriyi uygula": ANSWER'da kuralın hesapladığı anahtar, VISUAL'da kalıp düzeltmesi tek tıkla; sürüm artar; YZ çağrısı yok. |
| Rol geçişi | Üst çubukta Öğretmen / Öğrenci / Veli (jüri demosu için). |
| MEBİ kartı | "Okulda internetle indir, evde internetsiz izle" notu yalnız katalogdaki `notes` alanından gelir (#36 eki). |
| Codex | Dilara geliştirmeye Codex ile devam ediyor. Başlangıç istemi `docs/codex/BASLANGIC-PROMPTU.md`; durum bu belge (`docs/codex/DEVIR.md`). |
| 3B oyun "Yetiş Yolculuğu" | Tasarım `docs/oyun/yetis-yolculugu.md` (three + R3F + drei, `FEATURE_JOURNEY`, G-1..G-6). **Yalnız P0 ve dalgalardan sonra**, vakit kalırsa; yeni bağımlılık gerektirir, PR'da gerekçelendirilir; küçük PR'lara bölünür. Issue'su yok. |

---

## 8. Biten işler (main'de)

main son commit: `16051ec` (PR 75). CI yeşil. **Henüz hiç etiket (tag) atılmadı.**

| Issue | İş | PR |
|---|---|---|
| #1 T-01 | Repo, dal koruması, etiketler, şablonlar, CODEOWNERS | (kapatıldı) |
| #2 T-02 | Sunucu iskeleti, config, /health, şemalar, CI | 44 |
| #3 T-03 | Arayüz iskeleti, tasarım belirteçleri, sahte API | 51 |
| #4 T-04 | `docs/contracts/` örnek JSON'lar + şema testleri | 46 |
| #5 T-05 | Sentetik 6/A: sınıf, program, yoklama, haftalık plan | 45 |
| #6 T-06 | Kazanımlar (mat tema 1, fen ünite 5-6) + `extract_outcomes.py` | 47 |
| #7 T-07 | Kaçırılan dersler, not uç noktaları | 52, 58 |
| #8 T-08 | Gemini + demo sağlayıcı, önbellek, yeniden deneme | 49 |
| #9 T-09 | Kazanım eşleştirme + alıntı doğrulaması | 55 |
| #10 T-10 | Paket üretimi + şema doğrulaması | 63 |
| #11 T-11 | ACCESS/VISUAL kelime listeleri + test cümleleri | 48 |
| #12 T-12 | ACCESS, VISUAL, LANGUAGE kuralları | 65 |
| #13 T-13 | ANSWER, OUTCOME, karar kuralı, paralel kapı | 68 |
| #14 T-14 | Paket yaşam döngüsü, SQLite, paket API'si | 72 |
| #15 T-15 | İlerleme, pano, rehberlik, veli mesajı uç noktaları | 73 |
| #16 T-16 | Bugün ekranı | 54 |
| #17 T-17 | Paket inceleme ekranı | 59, 69 |
| #18 T-18 | Öğrenci yolu ve Telafilerim | 57 |
| #19 T-19 | A4 yazdırma | 61 |
| #20 T-20 | Veli SMS önizleme bileşeni | 67 |
| #21 T-21 | `strings.ts` Türkçe metinler | 62 |
| #22 T-22 | Kim yetişti? panosu + rehberlik uyarısı | 60 |
| #23 T-23 | Matematik demo kayıtları + `test_demo_flow.py` | **76** |
| #25 T-25 | Ölçüm seti 2: temiz ve tek hatalı paketler | 74 |
| #27 T-27 | README kurulum, `demo-script.md` (90 sn, ölçülü), `jury-qa.md`, `slides-outline.md` | **75** |
| #28, #29 | EBA/MEBİ bağlantıları, PhET kaydı (katalog) | 66 |
| #30 | Video: kapatıldı (karar) | — |
| #35 T-33 | Fen demo dilimi (WED-3-6A, yoklama, plan, not) | 70 |
| — | Fen fixture'ları (elle, şeffaf; #37'nin ön hâli) | 70, 71 |
| — | Codex devir belgesi + 3B oyun tasarımı | 56 |

**Kısaca:** P0 kodunun tamamı main'de. P0'dan yalnız **#24** (ölçüm seti 1, etiketleme) ve en sona bıraktığımız **#42** (canlıya alma) kaldı.

---

## 9. Açık PR'lar

| PR | Issue | Sahip | Durum |
|---|---|---|---|
| **64** `eval/T24-notes` (taslak) | #24 | Sümeyye (+Batuhan) | 50 not (N001-N050; MATH 20, SCI 30; dev 16, test 34) yazıldı. **Etiket alanları boş**, uyum hesaplanmadı. Dal main'in gerisinde. Kör etiketleme bekliyor (10. bölüm, #24). |

---

## 10. Açık görevler: tek tek, ayrıntılı

Her issue'nun tam metni GitHub'da (`gh issue view <no>`); orada "Başlarken: yapay zekâ aracına yapıştır" istemi de var. Aşağıda özet: sahibi, dalı, bağımlılığı, adımlar, dosyalar, kabul kriterleri.

### P0 — v0.2-mvp için

#### #24 T-24 Ölçüm seti 1: notlar + çapraz etiketleme
- **Sahip:** Batuhan, Sümeyye (anlaşmazlıkları İlayda çözer; birleştirmeyi Dilara yapar). **Dal:** `eval/T24-notes` (PR 64). **Önce:** #6 ✓. **Bekleyen:** #26.
- **Dosyalar:** `backend/eval/data/set1_notes.jsonl`, `backend/eval/README.md`.
- **Satır biçimi:** `{"id":"N001","grade":6,"subject":"MATH","note_text":"...","style":"short|long|typo|casual","label_sumeyye":"MAT.6.1.2|null","label_batuhan":"...","gold":"...","resolved_by":null,"split":"dev|test"}`.
- **Kalan adımlar** (dosyalar Claude proje klasöründe `etiketleme/`: `TALIMAT.md`, `birlestir.py`, `etiket_sumeyye.csv`, `etiket_batuhan.csv`, `kazanim_listesi.csv`; yeni hesapta yoksa Dilara'dan al):
  1. Sümeyye ve Batuhan ayrı ayrı, birbirine göstermeden her nota listeden **tek** kod ya da `null` yazar (MAT notuna `MAT.`, fen notuna `FB.`), CSV'yi yalnız Dilara'ya gönderir. YZ'ye sorulmaz.
  2. Dilara, `eval/T24-notes` dalında depo kökünde: `python birlestir.py uyum etiket_sumeyye.csv etiket_batuhan.csv` → uyum oranı + `anlasmazlik.csv`.
  3. İlayda `anlasmazlik.csv`'deki `karar` sütununu doldurur (doğru kod ya da `null`).
  4. `python birlestir.py yaz etiket_sumeyye.csv etiket_batuhan.csv anlasmazlik.csv` → `set1_notes.jsonl`'e iki etiket, `gold`, `resolved_by` yazılır; eşleşmesiz not sayısı ≥5 olmalı. JSONL geçerliliğini kontrol et.
  5. `git commit -m "data(eval): freeze set 1 labels"` (CSV ve betik commit edilmez). `git show HEAD:backend/eval/data/set1_notes.jsonl | sha256sum` ve uyum oranını `backend/eval/README.md` "Dondurma ve ölçüm" tablosuna yaz, ikinci commit, push. Dalı main ile güncelle. PR 64'ü taslaktan çıkar, son iki kutuyu işaretle.
- **Kabul:** 40-60 not, en az 5'i eşleşmesiz · iki bağımsız etiket + gold her satırda · SHA-256 README'de; JSONL geçerli · notlar gerçek öğretmen notuna benziyor, kazanım metninin kopyası değil.
- **Dikkat:** Dondurduktan sonra dosya değişmez; değişirse yeni sürüm dosyası. Kural/istem ayarı yalnız `split: dev`'de.

#### #42 T-40 Canlıya alma (EN SONA)
- **Sahip:** Dilara (Dockerfile, Render, arayüz alanı), İlayda (PIN ve sınır kodu). **Dal:** `chore/T40-deploy`. **Önce:** #14 ✓; ayrıca bizim kararımızla Y-1 (topic_check düzeltmesi) önce yapılmalı.
- **Dosyalar:** `Dockerfile`, `.dockerignore`, `backend/app/main.py`, `backend/app/security.py`, `backend/tests/test_live_pin.py`, `frontend/src/components/LivePinField.tsx` (+ metinleri `strings.ts`).
- **Adımlar:**
  1. Kökte çok aşamalı `Dockerfile`: `node:20` ile `frontend` `npm ci && npm run build`; `python:3.12-slim` ile `backend` kurulur, `frontend/dist` kopyalanır. `CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`.
  2. `main.py`: `/api/v1` router'larından SONRA `StaticFiles` ile `dist` + bilinmeyen her yolu `index.html`'e düşüren yol (istemci rotaları yenilemede 404 vermesin). `dist` yoksa atlanır.
  3. İlayda: `require_live_pin` bağımlılığı. `LIVE_PIN` tanımlıysa `/packages/generate` ve `PUT /packages/{id}` `X-Live-Pin` ister; PIN yok/yanlışsa yalnız önbellek ve demo kaydı (YZ çağrılmaz). Dakika başına sınır `LIVE_RATE_PER_MIN` (bellek içi sayaç). Testli.
  4. Arayüz: PIN'i yalnız `sessionStorage`'da tutan küçük giriş alanı (Ayarlar); koda/repoya yazılmaz.
  5. Render: Docker web servisi, sağlık yolu `/api/v1/health`, **otomatik yayın kapalı**, gizli değişkenler panelde (`AI_PROVIDER`, `AI_API_KEY`, `MODEL_*`, `DEMO_MODE`, `FEATURE_*`, `LIVE_PIN`). Dilara etiket atınca "Manual Deploy".
  6. Yerel deneme: `docker build -t yetis . && docker run -p 8000:8000 --env-file backend/.env yetis` → `http://localhost:8000/teacher` yenilemede açılıyor.
- **Kabul:** Docker imajı yerelde çalışıyor, `/teacher/package/...` yenilemede açılıyor · PIN'siz istekte YZ çağrılmıyor (test) · Render `/api/v1/health` → ok, demo akışı canlı adreste çalışıyor · PIN ve anahtar repoda, logda, sohbette yok.
- **Dikkat:** Render ücretsiz plan 15 dk trafiksiz uyur (~1 dk uyanma); sunumdan 10 dk önce adresi aç. SQLite her açılışta seed'den kurulur, kalıcı disk yok. B planı: Dilara'nın bilgisayarından aynı etiket, demo modu.

### Yeni, issue'su henüz açılmamış iş

#### Y-1 topic_check istemini düzelt ve matematik kayıtlarını yeniden al
- **Sahip:** İlayda (istem `backend/app/ai/prompts/topic_check.md` + `docs/prompts/topic_check.md`; `yetis-istem` skill'ini kullan). **Ne zaman:** #42'den önce, tercihen `v0.2-mvp`'den hemen sonra. Önce Dilara bir issue açar.
- **Ne:** Kurallara "Paket kazanımın bir alt becerisini (ör. yalnız 3 ile bölünebilme) işliyorsa PASS'tir; kazanımın tamamını kapsaması gerekmez. Yalnız başka bir konu işleniyorsa ya da kazanımla çelişiyorsa FAIL." maddesini ekle. Sonra `RECORD_FIXTURES=1 DEMO_MODE=0` ile matematik `topic_check` kayıtlarını yeniden al, elle PASS düzenlemesini kaldır, `fixtures/README.md`'yi güncelle. Yalnız topic_check hash'leri değişir; fen `topic_check` kayıtları da bu istemle eşleşmeyeceği için yeniden alınmalı ya da elle güncellenip README'ye yazılmalı. `test_demo_flow.py` mutlaka yeşil olmalı. Ölçüm (#26) bu istemle yapılmalı.

### P1 çekirdek

#### #26 T-26 run_eval.py, results.json, /eval/summary
- **Sahip:** İlayda. **Dal:** `eval/T26-run`. **Önce:** #24 (açık), #25 ✓. **Bekleyen:** #41.
- **Dosyalar:** `backend/eval/run_eval.py`, `backend/eval/stats.py`, `backend/eval/results.json`, `backend/app/routers/eval.py`, `backend/tests/test_eval_stats.py`.
- **Adımlar:** (1) `python -m eval.run_eval [--split test]`: set 1'de `match_outcome` ve `keyword_match` taban çizgisi; set 2'de `run_gate` (yalnız kurallar ve kurallar + YZ). (2) Wilson %95 güven aralığı (`stats.py`, testli); sıfır hata görülürse "en fazla ~3/n" notu. (3) `results.json`: `{generated_at, mode, split, set1:{n, correct, accuracy, ci95, baseline:{...}}, set2:{per_type:{ANSWER:{n,caught,rate,ci95},...}, false_alarm:{n,flagged,rate,ci95}}, not_measured:["Öğrenme kazancı"]}`. (4) Raporlanan sayılar yalnız `split: test`. (5) `GET /api/v1/eval/summary`: results.json'u döner; yoksa `{"available": false}`. (6) Önbellek sayesinde ikinci çalıştırma API çağırmaz. (7) Testler: Wilson bilinen değerlerle; dosya yokken `available: false`.
- **Kabul:** betik demo ya da canlı modda baştan sona çalışıyor · results.json'daki her sayı betik çıktısı, README'de nasıl üretildiği yazıyor · `/eval/summary` results.json ile birebir.
- **Dikkat:** Set dondurulduktan sonra istem/kural değişirse ölçümü yeniden çalıştır, README'ye not düş.

### Dalga 1 — yalnız `v0.2-mvp` etiketinden sonra

#### #31 T-29 Veli mesajı şablonları + 10 örnek
- **Sahip:** Sümeyye (ton onayı Dilara). **Dal:** `docs/T29-parent-templates`. **Önce:** #21 ✓. **Bekleyen:** #32.
- **Dosya:** `docs/parent-templates.md`.
- **Adımlar:** (1) İki şablon: kısa devamsızlık (1-4 gün) ve uzun (eşik ve üstü, rehberlik devrede); PROJE.md 22.2 taslağından başla; yer tutucular `{ad}`, `{gün}`, `{konu}`, `{ders}`. (2) En fazla 300 karakter (dolu hâliyle); en fazla 3 konu, fazlası "ve N konu daha"; "neden", "mazeret", "yine", "maalesef" gibi suçlayıcı/neden soran kelime yok; telafinin nereden alınacağı yazıyor. (3) 10 doldurulmuş örnek + karakter sayıları. (4) Yasak kelime listesi aynı dosyada (İlayda #32'de teste çevirir).
- **Kabul:** iki şablon + 10 örnek, hepsi ≤300 karakter (sayı yanında) · yasak kelime listesi var · Dilara ton açısından onayladı.

#### #33 T-31 F27 Yoklama girişi: /attendance, /attendance/range
- **Sahip:** İlayda. **Dal:** `feat/T31-attendance`. **Önce:** #7 ✓. **Bekleyen:** #34, #38. **Bayrak:** `FEATURE_MANUAL_ATTENDANCE`.
- **Dosyalar:** `backend/app/services/attendance.py`, `backend/app/routers/attendance.py`, `backend/tests/test_attendance_manual.py`.
- **Adımlar:** (1) `record_absence(date, slot_id, student_ids)` → `source: manual`; `expand_range(student_id, from_date, to_date, timetable) -> list[Attendance]`: Pzt-Cum, yalnız sınıfın programındaki saatler, aynı (tarih, saat, öğrenci) ikinci kez eklenmez. (2) `POST /attendance`, `POST /attendance/range`; bayrak kapalıyken 404. (3) `get_missed` ve `absent_streak` manual kayıtları da sayar. (4) Neden alanı YOK; istekte gelirse 422. (5) Testler: hafta sonu atlanır, programda olmayan gün atlanır, çift kayıt yok; bayrak kapalıyken 404.
- **Kabul:** 5 haftalık aralık yalnız öğrencinin matematik (ve varsa fen) saatlerine açılıyor · seed verisiyle öğretmen ekranı akışı bozulmuyor · "resmî tatiller bu sürümde dikkate alınmaz" README notu için Sümeyye'ye haber verildi.

#### #32 T-30 F26 + F28 + F29 sunucu
- **Sahip:** İlayda. **Dal:** `feat/T30-ladder`. **Önce:** #14 ✓, **#31**. **Bekleyen:** #34. **Bayraklar:** `FEATURE_LADDER`, `FEATURE_PARENT_ABSENCE_COUNT`, `FEATURE_WARMUP`.
- **Dosyalar:** `services/ladder.py`, `services/warmup.py`, `services/parent_templates.py`, `services/distribution.py`, `services/dashboard.py`, `routers/warmup.py`, `tests/test_ladder.py`, `tests/test_warmup.py`, `tests/test_parent_message.py`.
- **Adımlar:** (1) F28 `compute_ladder(progress_rows, absent_days, today, cfg) -> list[LadderItem]` saf fonksiyon; kural sırası: devamsız gün ≥ `GUIDANCE_THRESHOLD_DAYS` → level 3 `threshold`; `stuck` → level 2 `stuck`; `not_started` ve onaydan beri ≥ `LADDER_NOT_STARTED_DAYS` iş günü → level 2 `not_started_2_days`; dönüş planında 5'ten sonraki → level 2 `beyond_return_plan`; `done` listede yok. (2) `/dashboard`'a bayrak açıkken `school_catchup[]` (öğrenci, paket, ders, konu, level, reason, takılınan soru). (3) F26: `absent_days_this_month` (ayın başından `on` gününe kadar en az bir saatinde devamsız olduğu gün) + `parent_templates.py` (#31 şablonları); bayrak kapalıyken eski mesaj birebir. (4) F29 `GET /warmup?class_id=&subject=&date=`: o sınıf ve dersin `date`'ten önceki en son ONAYLI paketinin 3 sorusu ve anahtarı; yoksa boş liste; öğrenci adı yok; bayrak kapalıyken 404. (5) `/health` `features` üç bayrağı bildirir. (6) Testler + her bayrak kapalıyken eski davranış testi.
- **Kabul:** demo adım 9 (Mert, "2 gündür başlamadı"), 10 (veli mesajında gün sayısı), 12 (ısınma) API'den çalışıyor · bayraklar kapalıyken çekirdek testler değişmeden yeşil · yeni istem/YZ çağrısı yok.
- **Sıkışırsan:** önce F28, sonra F26, en son F29.

#### #34 T-32 Ekranlar: yoklama paneli, okulda telafi, ısınma
- **Sahip:** Dilara. **Dal:** `feat/T32-wave1-screens`. **Önce:** #22 ✓, **#32, #33** (sahte API ile önceden başlanabilir).
- **Dosyalar:** `pages/TeacherToday.tsx`, `components/AttendancePanel.tsx`, `components/AbsenceRangeDialog.tsx`, `pages/Dashboard.tsx`, `pages/Warmup.tsx`, `pages/*.test.tsx` (+ metinler `strings.ts`, tipler `api/types.ts`, örnekler `api/mocks.ts`).
- **Adımlar:** (1) `features.manual_attendance` açıksa Bugün ekranında ders saati satırında öğrenci seçerek işaretleme + "Uzun devamsızlık gir" yerel `<dialog>` (öğrenci, başlangıç, bitiş; neden alanı YOK). (2) Panoda `school_catchup` varsa "Okulda telafi" bölümü: öğrenci, konu, Türkçe neden ("2 gündür başlamadı", "9 ile bölünebilme sorusunda takıldı"), basamak (2 okulda, 3 rehberlik); renk tek başına değil. (3) `/teacher/warmup/:class/:subject`: tam ekran, büyük yazı, 3 soru tek tek, "Cevabı göster", klavyeyle ileri/geri, öğrenci adı yok. (4) Menü `/health` `features`'a göre. (5) Testler: bayrak kapalıyken panel/menü yok; ısınmada cevap düğmeye basılmadan görünmüyor.
- **Kabul:** demo adım 9, 12, 13 ekranda · bayraklar kapalıyken çekirdek ekranlar değişmeden · lint, test, build temiz.

#### #36 T-34 SimulationCard ve Daha fazla öğren kartları
- **Sahip:** Sümeyye. **Dal:** `feat/T34-sim-card`. **Önce:** #18 ✓, #29 ✓. **Bayrak:** `FEATURE_CONTENT_LINKS`.
- **Dosyalar:** `components/SimulationCard.tsx`, `components/LearnMoreCard.tsx`, `components/LearnMoreSection.tsx`, `pages/StudentPackage.tsx`, `pages/PrintA4.tsx`, `components/*.test.tsx`.
- **Adımlar:** (1) `SimulationCard`: `<iframe src={embed_url} title={title} allowFullScreen loading="lazy">`, üstte "İnternet gerekir" rozeti, altta atıf, telefonda "Tam ekranda aç" (`url`). (2) `LearnMoreCard` (EBA/MEBİ/video): kaynak adı, başlık, "Giriş gerekir"/"İnternet gerekir" rozetleri (ikon + metin), yeni sekme (`rel="noopener noreferrer"`); `video_embed` ise youtube-nocookie iframe. (3) `LearnMoreSection`: `getContentLinks(outcome_id)` → en fazla 2 kart; boşsa hiç görünmez; öğrenci paketine yerleştir. (4) A4'te iframe yerine ad + "internet gerekir". (5) Çevrimdışıyken iframe yerine "Bu simülasyon için internet gerekir" (`navigator.onLine`). (6) Testler. (7) MEBİ kartında `notes` doluysa "Okulda internetle indir, evde internetsiz izle" notu.
- **Kabul:** demo modunda fen paketinde PhET kartı ve atıf görünüyor · internet kapalıyken kart uyarı veriyor, paket çalışıyor · lint, test, build temiz.
- **Dikkat:** EBA/MEBİ asla iframe ile gömülmez.

#### #37 T-35 Fen paketi demo kaydı
- **Sahip:** İlayda, Batuhan. **Dal:** `data/T35-science-fixture`. **Önce:** #35 ✓, #23 ✓ (artık engel yok; yalnız `v0.2-mvp` kuralı).
- **Dosyalar:** `backend/data/fixtures/**`, `backend/data/fixtures/README.md`, `backend/tests/test_demo_flow.py`.
- **Durum:** Elle yazılmış fen kayıtları main'de (karar gereği şeffaf). Bu issue gerçek kaydı ister.
- **Adımlar:** (1) İlayda: `RECORD_FIXTURES=1 DEMO_MODE=0` ile `POST /packages/generate {slot_id: WED-3-6A, date: 2026-12-16}`. (2) Batuhan: özet ve 3 soruyu fen açısından kontrol eder (evde deney emri, bilimsel hata); elle düzenleme olursa README'ye yazılır. (3) Fen ACCESS kuralı çalışıyor; kavram soruları bağımsız çözüme gidiyor. (4) `test_demo_flow.py`'ye fen akışı eklenir.
- **Kabul:** Wi-Fi kapalıyken fen paketi demo modunda açılıyor · pakette evde deney emri yok · CI yeşil.
- **Vakit yoksa:** elle kayıtlar kalır, sunumda "örnek kayıt" denir; issue'nun akıbetine Dilara karar verir.

### Dalga 2 — yalnız `v0.3-plus` etiketinden sonra

#### #41 T-39 Ölçüm ekranı /eval (Dalga 2'nin en önemlisi)
- **Sahip:** Sümeyye. **Dal:** `feat/T39-eval-screen`. **Önce:** **#26**.
- **Dosyalar:** `pages/Eval.tsx`, `pages/Eval.module.css`, `pages/Eval.test.tsx`.
- **Adımlar:** (1) `getEvalSummary`; `available: false` ise bütün sayılar "[—]" ve "Ölçüm henüz çalıştırılmadı". (2) Set 1: doğruluk, %95 aralık, n; anahtar kelime taban çizgisiyle yan yana. (3) Set 2: hata türü başına yakalama oranı + aralık; temiz paketlerde yanlış alarm. Aralıklar yatay çubuk, sayı yanında. (4) "Neyi ölçmedik" kutusu (öğrenme kazancı), tarih, mod, split. (5) Test: `available: false` iken sayı yok; örnek results.json ile sayılar birebir.
- **Kabul:** ekrandaki her sayı results.json ile aynı · ölçüm yokken "[—]" · lint, test, build temiz. Yüzde ve aralık tam sayıya yuvarlanır.

#### #38 T-36 F14 Dönüş planı
- **Sahip:** İlayda (sunucu), Dilara (ekran). **Dal:** `feat/T36-return-plan` (sunucu ve ekran **ayrı PR**, sunucu önce). **Önce:** **#33**. **Bayrak:** `FEATURE_RETURN_PLAN`.
- **Dosyalar:** `services/return_plan.py`, `routers/student.py`, `tests/test_return_plan.py`, `frontend/src/pages/StudentPackages.tsx`, `frontend/src/components/ReturnPlan.tsx`.
- **Adımlar:** (1) Aralıktaki kaçırılan ders saatleri → haftalık plan `outcome_ids` → tekilleştir → (ders, `order`) sırası; MEB metnindeki önkoşul listede yoksa başa eklenir (YZ önkoşul tahmin etmez). (2) `GET /students/{id}/return-plan?from=&to=` → `[{outcome_id, text, subject, order, level: 1|2, package_id|null, is_estimated: true}]`; ilk 5 `level: 1`, paketler var olan üretim akışıyla haftalık plan konusundan, öğretmen onayı zorunlu; kalanı `level: 2`; bayrak kapalıyken 404. (3) Canlıda en fazla 5 paket. (4) Ekran: Telafilerim'de "Dönüş planım": sıralı liste, ilk 5 paket kartı, kalanı "Okulda öğretmeninle". (5) Testler.
- **Kabul:** demo adım 13: 5 haftalık aralık için sıralı plan · sunucu ve ekran ayrı PR · bayraklar kapalıyken çekirdek demo çalışıyor.

#### #39 T-37 F16 Sesli okuma
- **Sahip:** Sümeyye. **Dal:** `feat/T37-tts`. **Önce:** #18 ✓. **Bayrak:** `FEATURE_TTS`.
- **Dosyalar:** `components/ReadAloudButton.tsx`, `pages/StudentPackage.tsx`, `components/ReadAloudButton.test.tsx`.
- **Adımlar:** Web Speech API `speechSynthesis`; `lang` `tr` ile başlayan ses yoksa düğme hiç görünmez (`voiceschanged` dinle); yalnız özet ve soru metni okunur (anahtar ve ipucu okunmaz); oynat/durdur; bayrak kapalıysa görünmez; her adımda "Dinle". Test: Türkçe ses yokken düğme yok. Ek kütüphane yok.
- **Kabul:** Türkçe sesli tarayıcıda özet okunuyor, sesi olmayanda düğme yok · klavyeyle başlatılıp durdurulabiliyor · lint, test, build temiz.

#### #40 T-38 F15 Okulda çevrimdışı paket (PWA) — EN SON, isteğe bağlı
- **Sahip:** Dilara. **Dal:** `feat/T38-pwa`. **Önce:** #18 ✓; diğer Dalga 2 işleri bittiyse. **Bayrak:** `FEATURE_OFFLINE`.
- **Dosyalar:** `frontend/src/sw.ts`, `frontend/src/lib/offlineQueue.ts`, `frontend/vite.config.ts`, `frontend/src/main.tsx`.
- **Adımlar:** service worker (elle ya da `vite-plugin-pwa`, eklenirse gerekçe): uygulama kabuğu + öğrenci rotaları; onaylı paket `GET /packages/{id}` stale-while-revalidate; çevrimdışı `POST /progress` IndexedDB kuyruğuna, `online` olayında gönderilir (kanal `school_device`); "Çevrimdışı, ilerlemen internet gelince gönderilecek" bilgisi; bayrak kapalıyken SW kaydedilmez. Öğretmen ekranları önbelleğe alınmaz. Elle test + ekran kaydı.
- **Kabul:** çevrimdışı yenilemede öğrenci paketi açılıyor · ilerleme internet gelince sunucuya ulaşıyor · bayrak kapalıyken davranış değişmiyor.
- **Vakit yoksa:** kesilir; A4 aynı ihtiyacı karşılar.

### Diğer
- **#43 "BAŞLA"**: ekip başlangıç rehberi; kod işi yok, açık kalabilir.
- **Proje panosu** (GitHub Projects): API'den doğrulanamadı; kartları elle taşı.
- **Sunum son hâli** (Sümeyye + herkes): `docs/demo-script.md`, `docs/slides-outline.md`, `docs/jury-qa.md` main'de. #26 bitince `[ölçüm sonrası]` yerlerine `results.json` sayıları; jüri S-C'ye "demo kaydındaki topic_check düzenlemesi ve fen örnek kaydı" için şeffaf bir cevap eklenmeli. Prova: 90 sn demo + toplam ~3 dk 20 sn.

### Bağımlılık zinciri (kalan)
```
#24 etiketleme ──► #26 run_eval ──► #41 ölçüm ekranı ──► sunum sayıları
duman testi ──► v0.2-mvp ──► Dalga 1:
     #31 ──► #32 ──► #34 (Dilara)
     #33 ──────────► #34 (Dilara)      #33 ──► #38 (Dalga 2)
     (#32 yalnız #14 ✓ ve #31'i bekler; #33'e bağlı değil)
     #36, #37 paralel
     ──► v0.3-plus ──► Dalga 2: #41, #38 (#33 sonrası), #39, #40 (en son)
Y-1 topic_check düzeltmesi ──► #42 canlıya alma ──► kod dondurma ──► v1.0-demo
```

---

## 11. Bundan sonra yapılacakların sırası (önerim)

1. **Duman testi (şimdi, Dilara):** Wi-Fi kapalı, `DEMO_MODE=1`: Bugün → not → paket üret → İncele (2 bulgu) → Öneriyi uygula → Kaydet ve yeniden denetle → Uygun → Onayla → veli önizleme → A4 → öğrenci (214 → ipucu → 315) → pano (2 yetişti, 1 takıldı, 1 başlamadı, Elif rehberlik). `pytest -q` ve `npm test -- --run` yeşil.
2. **`v0.2-mvp` etiketini at** (Dilara): `git tag v0.2-mvp origin/main && git push origin v0.2-mvp`. #24 ve #42 bilinçli olarak bu etiketin dışında; ölçüm verisi kod değil, canlıya alma en sona.
3. **Paralel:** #24 kör etiketlemeyi bitir (Sümeyye, Batuhan → İlayda → Dilara) → PR 64 birleşir → İlayda #26.
4. **Dalga 1 (gece 01:00'e kadar):** Sümeyye #31 → İlayda #32 (yalnız #31'i bekler); İlayda #33 bağımsız, #31 beklenirken yapılabilir; #32 ve #33 bitince Dilara #34 (sahte API ile şimdiden). Sümeyye #36 paralel. İlayda + Batuhan #37 vakit kalırsa. Bayraklar kapalıyken çekirdek demo testle doğrulanır → **`v0.3-plus`**. Bitmeyen iş Dalga 2'ye ya da yol haritasına kalır.
5. **İlayda Y-1** (topic_check istemi + kayıtlar), #26'dan önce ya da hemen ardından; ölçüm düzeltilmiş istemle yapılmalı.
6. **2. gün sabah (Dalga 2):** #41 ölçüm ekranı (öncelikli) → #38 → #39 → #40 (en son, isteğe bağlı).
7. **#42 canlıya alma** (Dilara + İlayda), kod dondurmadan önce. Canlı adreste duman testi.
8. **Sunum son hâli:** sayılar `results.json`'dan; prova; A4 önceden basılı; B planı ekran görüntüleri `docs/ekran/`.
9. **Kod dondurma** (2. gün ~11:00): yalnız demoyu bozan hata, o da PR ile → **`v1.0-demo`**.
10. Vakit kalırsa: 3B oyun (`docs/oyun/yetis-yolculugu.md`), `FEATURE_JOURNEY` arkasında.

**Kişi bazında sıradaki iş:**
- **Dilara:** duman testi + `v0.2-mvp` → #24 birleştirme adımları → #34 → (#38 ekranı) → #42 → #40.
- **İlayda:** #24 anlaşmazlık kararı → #33 (#31 beklenirken) → #32 (#31 gelince) → Y-1 → #26 → #37 → #38 sunucu → #42 PIN.
- **Batuhan:** #24 etiketi → #37 fen içerik kontrolü → duman testleri, katalog bağlantı kontrolü → sunum (mevcut sistemler, 20 sn).
- **Sümeyye:** #24 etiketi → #31 → #36 → #41 → #39 → sunum metni son hâli (problem, 30 sn).

---

## 12. Bilinen riskler

- **Etiket yok:** `v0.1-flow` ve `v0.2-mvp` planda 1. gün akşamıydı; hiç atılmadı. Dalga 1'den önce duman testi + etiket şart.
- **Canlı modda demo reddedilir:** topic_check bulgusu (7. bölüm). Y-1 yapılmadan canlı modda demo yapma.
- **Fixture kırılganlığı:** istem metni değişirse kayıt hash'i değişir, demo modu kırılır. `test_demo_flow.py` CI'da yakalar; istem PR'larında kayıtlar yeniden alınmalı.
- **Şeffaflık:** matematik kaydında 2 bilinçli hata + topic_check düzenlemesi, fen kayıtları elle. Hepsi README'de; sahnede ve jüri S-C'de açıkça söylenmeli.
- **Ölçüm sayıları yok:** #24 ve #26 bitmeden sunumda sayı yok. Zaman daralırsa yöntem anlatılır; uydurma sayı asla.
- **Strict dal koruması:** her birleştirmeden sonra açık PR'lar "behind" olur; "Update branch" + CI bekle.
- **Çakışma noktaları:** `fixtures/README.md` (#37, Y-1), `distribution.py` ve `dashboard.py` (#32), `strings.ts` ve `types.ts` (#34, #36, #39, #41 aynı anda). Küçük PR, sık rebase.
- **Canlı adres:** Render uyur, disk kalıcı değil; sunumdan 10 dk önce aç. B planı yerel demo modu.
- **İnternet/yazıcı:** yarışma alanında belirsiz; demo internetsiz çalışmalı, A4 önceden basılı.
- **Kod aracı limiti:** limit biterse yedek araca bu belgeyle geç (PROJE.md 17).

---

## 13. Hızlı kontrol komutları

```bash
git fetch origin && git log --oneline origin/main | head -15
gh pr list --state open
gh issue list --state open
gh pr checks <no> && gh pr diff <no> && gh pr view <no> --comments
gh api repos/dildasoftware/yetis/branches/main/protection
git tag -l
cd backend && DEMO_MODE=1 pytest -q tests/test_demo_flow.py
```

Hazırsan: repoyu oku, bu belgedeki durumu doğrula, farklılık varsa söyle, sonra 11. bölümdeki 1. adımdan başlayalım.
