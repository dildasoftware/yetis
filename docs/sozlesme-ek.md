# Sözleşme eki: görevler arası ortak adlar ve biçimler

Herkes kendi görevini farklı bir yapay zekâ aracıyla yapıyor. Parçaların birleşince çalışması için
dosya adları, fonksiyon imzaları ve JSON biçimleri burada sabitlenir. `docs/PROJE.md` bölüm 8 ve 9
ana sözleşmedir; bu dosya yalnız belgenin açık bıraktığı yerleri doldurur. Çelişki görürsen belge
geçerlidir; issue'ya yorum yaz. Bu dosyayı değiştirmek için Dilara ve İlayda'nın onayı gerekir.

## A. Demo takvimi (sentetik)
- Demo günü: **Pazartesi 2026-12-14**, hafta `2026-W51`. Sınıf `6A`, sınıf düzeyi `6`.
- `MON-2-6A` matematik dersi. Devamsız: Ahmet Y. (`S6A-01`), Zeynep K. (`S6A-02`), Mert A. (`S6A-03`), Elif D. (`S6A-04`).
- Elif `2026-12-08`'den `2026-12-14`'e kadar 5 ardışık iş günü devamsız (Sal, Çar, Per, Cum, Pzt).
- Fen (Dalga 1, T-33): `WED-3-6A`, `2026-12-16`, devamsız Batuhan Y. (`S6A-05`).
- Öğretmenler: `TCH-MATH-1`, `TCH-SCI-1`.

## B. Seed dosyaları (`backend/data/seed/`)
| Dosya | Biçim |
|---|---|
| `class_6a.json` | `{"id": "6A", "grade": 6, "school_name": "Demo Ortaokulu", "students": [Student, ...30]}` |
| `timetable.json` | `{"class_id": "6A", "slots": [LessonSlot, ...]}` |
| `attendance.json` | `[Attendance, ...]` (`source: "seed"`) |
| `weekly_plan.json` | `[WeeklyPlan, ...]` |
| `outcomes.json` | `[Outcome, ...]` (T-06) |
| `content_catalog.json` | `[ContentLink, ...]` (T-28A/B/C) |
| `rule_words.json` | T-11, aşağıda E |
| `rule_test_sentences.json` | T-11, aşağıda E |
| `lesson_notes.json` | `[LessonNote, ...]` demo notları (T-05 matematik, T-33 fen) |

Alan adları belge 8.1'deki varlıklarla birebir aynıdır.

## C. Sunucu yerleşimi ve imzalar
```
backend/app/main.py          FastAPI uygulaması, /api/v1 router'ları, hata işleyicileri
backend/app/config.py        Settings (pydantic-settings), tüm eşikler ve FEATURE_* bayrakları
backend/app/db.py            get_conn(), init_db(); sqlite3; tablo şemaları aşağıda
backend/app/errors.py        AppError(code, message, http_status, details) ve alt sınıflar
backend/app/seed.py          load_class(), load_timetable(), load_attendance(), load_weekly_plan(),
                             load_outcomes(), load_catalog(), load_notes()  (lru_cache)
backend/app/schemas/         Pydantic modelleri; schemas/__init__.py hepsini dışa verir
backend/app/ai/provider.py   AIProvider protokolü, get_provider(settings)
backend/app/ai/errors.py     AIUnavailableError, AIBadOutputError (ikisi de AppError)
backend/app/ai/prompts/      match_outcome.md, generate_package.md, topic_check.md, solve_question.md
backend/app/services/...     belge 7.2'deki adlar
```

**Hata zarfı** (belge 9): `{"error": {"code", "message", "details"}}`. Kodlar: `VALIDATION_ERROR` 422,
`NOT_FOUND` 404, `CONFLICT` 409, `AI_UNAVAILABLE` 503, `AI_BAD_OUTPUT` 502. FastAPI'nin kendi 422
yanıtı da bu zarfa çevrilir.

**Yapay zekâ arayüzü (T-08):**
```python
class AIProvider(Protocol):
    mode: Literal["LIVE", "DEMO"]
    async def complete_json(self, task: AITask, prompt: str, schema: type[T],
                            temperature: float) -> T: ...
AITask = Literal["match_outcome", "generate_package", "topic_check", "solve_question"]
def render_prompt(task: AITask, **values: str) -> str   # yalnız {ad} yer tutucularını değiştirir
```
İstem dosyalarında JSON örneği olduğu için `str.format` KULLANILMAZ; yalnız bilinen
`{grade}`, `{subject}`, `{note_text}`, `{outcomes_json}`, `{outcome_text}`, `{reading_level}`,
`{summary}`, `{questions_json}`, `{question_text}`, `{choices_json}` adları `str.replace` ile değişir.

**Önbellek ve demo kaydı anahtarı:** `sha256(task + "\n" + prompt)` onaltılık. Önbellek SQLite
`ai_cache` tablosunda; demo kayıtları `backend/data/fixtures/<task>/<anahtar>.json` (yalnız modelin
JSON yanıtı). Demo modunda kayıt yoksa `AIUnavailableError("Bu girdi için demo kaydı yok")`.

**Servis imzaları:**
```python
services/attendance.py   get_missed(class_id: str, on: date) -> MissedResponse
                         absent_streak(student_id: str, on: date) -> int   # ardışık iş günü
services/notes.py        save_note(req: NoteRequest) -> LessonNote
services/matching.py     async match_outcome(note_text, grade, subject, outcomes) -> MatchResult
services/generator.py    async generate_package(outcome: Outcome, note_text: str, grade: int,
                             subject: str, reading_level: str) -> PackageDraft
services/quality/base.py class Check(Protocol): id: CheckId; async def run(pkg, ctx) -> CheckResult
services/quality/gate.py async run_gate(pkg: PackageDraft, outcome: Outcome, subject: str)
                             -> QualityReport
services/packages.py     generate_for_slot, get, update, approve, reject (T-14)
services/progress.py     record_answer(req: ProgressRequest) -> ProgressResponse (T-15)
services/guidance.py     guidance_alerts(class_id, on) -> list[GuidanceAlert] (T-15)
services/distribution.py parent_message(package_id, student_id) -> ParentMessage (T-15, F26 T-30)
services/dashboard.py    build_dashboard(class_id, on) -> DashboardResponse (T-15)
```

## D. SQLite tabloları (`db.py`, T-02 kurar)
```sql
CREATE TABLE IF NOT EXISTS notes      (slot_id TEXT, date TEXT, text TEXT, author_id TEXT,
                                       created_at TEXT, PRIMARY KEY (slot_id, date));
CREATE TABLE IF NOT EXISTS packages   (id TEXT PRIMARY KEY, slot_id TEXT, date TEXT, status TEXT,
                                       version INTEGER, body TEXT, approved_at TEXT,
                                       acknowledged_warnings INTEGER DEFAULT 0, reject_reason TEXT);
CREATE TABLE IF NOT EXISTS progress   (student_id TEXT, package_id TEXT, state TEXT, attempts TEXT,
                                       stuck_on TEXT, channel TEXT, opened_at TEXT, updated_at TEXT,
                                       PRIMARY KEY (student_id, package_id));
CREATE TABLE IF NOT EXISTS attendance_manual (date TEXT, slot_id TEXT, student_id TEXT,
                                       source TEXT, PRIMARY KEY (date, slot_id, student_id));
CREATE TABLE IF NOT EXISTS ai_cache   (key TEXT PRIMARY KEY, task TEXT, response TEXT, created_at TEXT);
```
`body` tam Package JSON'udur. `attempts` ve `stuck_on` JSON metnidir. Veritabanı yolu
`settings.DB_PATH` (varsayılan `backend/yetis.sqlite3`, `.gitignore`'da). Testler geçici dosya kullanır.

## E. Kural kelime listeleri (T-11 → T-12)
`rule_words.json`:
```json
{
  "access":         {"imperative_phrases": ["internetten", "araştırın", "videoyu izleyin", "satın alın", "getirin", "yazdırın"],
                     "notes": "Yalnız emir kipi engeldir; geçmiş zaman hikâye anlatımı engel değildir"},
  "science_access": {"imperative_phrases": ["evde deneyin", "prize", "pil açın", "kabloyu"]},
  "visual":         {"color_words": ["kırmızı", "mavi", "yeşil", "sarı", "turuncu", "mor", "pembe", "siyah", "beyaz"],
                     "color_markers": ["ile gösterilen", "ile işaretlenen", "boyalı", "renkli"],
                     "figure_words": ["şekildeki", "grafikteki", "resimdeki", "tablodaki"]}
}
```
Örnek değerlerdir; T-11 listeyi genişletir. Eşleşme küçük harfe çevrilmiş metinde (Türkçe `İ→i`,
`I→ı` dönüşümüyle) yapılır.

`rule_test_sentences.json`: `[{"id": "R01", "check": "ACCESS"|"VISUAL", "subject": "MATH"|"SCI",
"text": "...", "expected": "FAIL"|"PASS", "why": "..."}]`, en az 40 cümle; her kontrol için en az
10 FAIL ve 10 PASS.

## F. Belgede açık kalan API yanıt biçimleri
```jsonc
// GET /missed?class_id=6A&date=2026-12-14  → MissedResponse
{"class_id": "6A", "date": "2026-12-14",
 "slots": [{"slot_id": "MON-2-6A", "day": "MON", "period": 2, "subject": "MATH",
            "teacher_id": "TCH-MATH-1",
            "absent_students": [{"id": "S6A-04", "display_name": "Elif D.",
                                 "absent_streak": 5, "over_threshold": true}],
            "note": null,                       // LessonNote ya da null
            "package": null}]}                  // {"id","status","verdict"} ya da null
// Yalnız en az bir devamsızı olan ders saatleri döner.

// GET /classes/6A → {"id","grade","school_name","students":[Student],"timetable":[LessonSlot]}

// GET /students/{id}/packages → [StudentPackageCard]
{"package_id", "slot_id", "date", "subject", "outcome_id", "topic", "state"}
// topic: haftalık plandaki konu; yalnız status=approved paketler

// POST /progress → ProgressResponse
{"correct": false, "hint": "Her sayının rakamlarını topla.", "steps": null, "state": "in_progress"}
// Kural: ilk yanlışta hint, aynı soruda ikinci yanlışta steps. Soru "çözüldü" = doğru cevap ya da
// steps gösterildi. 3 soru çözülünce state=done. Herhangi bir soruda ipucuna rağmen yanlış
// (aynı soruda 2+ yanlış) varsa state=stuck ve stuck_on o soruların id'leri. stuck, done'dan önceliklidir.

// GET /dashboard?class_id=6A&date=2026-12-14 → DashboardResponse
{"class_id", "date",
 "counts": {"not_started": 1, "in_progress": 0, "done": 1, "stuck": 1},
 "rows": [{"student_id", "display_name", "package_id", "slot_id", "subject", "topic",
           "state", "stuck_on": ["Q3"], "stuck_on_text": ["..."], "channel": "app"|null}],
 "guidance_alerts": [GuidanceAlert],
 "school_catchup": [LadderItem]}          // yalnız FEATURE_LADDER=1 iken bulunur

// GET /eval/summary → results.json'un kendisi; ölçüm yoksa {"available": false}
```

## G. Arayüz yerleşimi
```
frontend/src/api/types.ts     Bu dosyadaki ve belge 8-9'daki her tipin TypeScript karşılığı
frontend/src/api/client.ts    Her uç nokta için tek fonksiyon; VITE_USE_MOCKS=1 ise docs/contracts/'tan okur
frontend/src/lib/strings.ts   Bütün Türkçe metinler (iç içe nesne: strings.today.title gibi)
frontend/src/lib/status.ts    PASS/REVIEW/REJECT ve progress durumlarının etiket + biçim eşlemesi
frontend/src/styles/tokens.css  docs/tasarim-kararlari.md'deki renk değişkenleri
```
Vite takma adı: `@contracts` → `../docs/contracts`. Mock dosya adları T-04 tablosundadır.

## H. `docs/contracts/` dosya adları (T-04 yazar, T-03 ve ekranlar okur)
| Dosya | Uç nokta | İçerik |
|---|---|---|
| `health_demo.json` | GET /health | `mode: DEMO`, bayraklar kapalı |
| `class_6a.json` | GET /classes/6A | 30 öğrenci + program |
| `missed_2026-12-14.json` | GET /missed | MON-2-6A, 4 devamsız, Elif `over_threshold: true` |
| `note_request.json`, `note_response.json` | POST /notes | "3 ile bölünebilme, rakamları toplama yöntemi, market fişi örneği." |
| — | DELETE /notes?slot_id=…&date=… | Ders ve tarihe ait notu siler. Not zaten yoksa da 204 döner. Arayüz boş notla paket hazırlarken silmenin tamamlanmasını bekler. |
| `package_review_v1.json` | POST /packages/generate | Düzenlemeye açık demo taslağı: REJECT, VISUAL FAIL ("kırmızıyla gösterilen rakamları") ve ANSWER FAIL (Q1 anahtarı 214) |
| `package_pass_v2.json` | PUT /packages/{id} | İki düzeltmeden sonra: PASS, `version: 2` |
| `package_approved.json` | POST /approve | `status: approved` |
| `package_reject.json` | — | OUTCOME FAIL örneği, verdict REJECT |
| `student_packages_S6A-01.json` | GET /students/S6A-01/packages | Ahmet'in onaylı paketi |
| `progress_wrong_1.json`, `progress_wrong_2.json`, `progress_correct.json`, `progress_done.json` | POST /progress | ipucu, adımlar, doğru, tamamlandı |
| `parent_message.json` | GET /parent-message | ≤ 300 karakter |
| `dashboard_2026-12-15.json` | GET /dashboard | 1 yetişti, 1 takıldı (Q3, 9 ile bölünebilme), 1 başlamadı, Elif rehberlik uyarısı |
| `content_links_MAT.6.1.2.json` | GET /content-links | Boş liste (doğrulanmış kayıt gelene kadar) |
| `eval_summary_empty.json` | GET /eval/summary | `{"available": false}` |
| `error_ai_unavailable.json`, `error_validation.json`, `error_conflict.json` | — | Hata zarfı örnekleri |
