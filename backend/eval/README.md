# Ölçüm verisi

## Set 1 · Kazanım eşleştirme

[`data/set1_notes.jsonl`](data/set1_notes.jsonl) dosyasında 6. sınıf matematik ve
fen bilimleri için 50 sentetik öğretmen notu (`N001`–`N050`) yer alıyor.
Matematikten 20, fen bilimlerinden 30 not bulunuyor. Notların 15'i `dev`
(6 matematik, 9 fen), 35'i `test` (14 matematik, 21 fen) grubunda. Kısa
(`short`, 12), uzun (`long`, 12), günlük (`casual`, 15) ve yazım hatalı
(`typo`, 11) üsluplar temsil ediliyor.

Set, [`outcomes.json`](../data/seed/outcomes.json) dosyasındaki 13 doğrulanmış
6. sınıf kazanımının tamamını kapsıyor (`label_batuhan` altında 40 eşleşen not)
ve listede karşılığı olmayan 10 eşleşmesiz (`null`) not içeriyor.

### Kör etiketleme

1. Her notta `id`, `grade`, `subject`, `note_text`, `style`, `label_sumeyye`,
   `label_batuhan`, `gold`, `resolved_by` ve `split` alanları bulunur. Notlarda
   kişi, okul veya öğrenci kimliği kullanılmaz.
2. Sümeyye ve Batuhan aynı 50 notu ayrı, özel kopyalarda bağımsız olarak
   etiketler. Her etiket [`outcomes.json`](../data/seed/outcomes.json)
   dosyasındaki doğru ders ve sınıfa ait bir kazanım kodu veya hiçbir kazanım
   uymuyorsa `null` olur.
3. Mevcut taslakta `label_batuhan` tamamlanmıştır (40 kazanım eşleşmesi ve 10
   `null`). `label_sumeyye`, iki etiketleyici arasındaki uyum hesabı ve
   anlaşmazlıklarda İlayda'nın `gold`/`resolved_by` kararları henüz
   tamamlanmadığı için bu alanlar `null` tutulmaktadır.
4. `label_sumeyye` tamamlandıktan sonra iki kopya `id` üzerinden birleştirilir
   ve İlayda'nın kararlarından önce uyum oranı hesaplanır (iki `null` kararı
   uyum sayılır). Aynı etiket `gold` alanına yazılır, `resolved_by` ise `null`
   kalır. Anlaşmazlıklarda İlayda'nın kararı `gold` alanına ve GitHub kullanıcı
   adı `resolved_by` alanına yazılır (`null` da geçerli bir son karardır).

Kesin kararları birleştirirken her sonuç satırına `gold_finalized: true`
eklenir. İki etiketleyicinin “eşleşmiyor” kararında uzlaştığı durumda
`gold` ve `resolved_by` birlikte `null` kalır. Henüz kararı verilmeyen
satırlar `gold_finalized: false` ile ölçümün dışında tutulur.
Bu alanı içermeyen eski kayıtlarda dolu bir `gold` veya adı yazılmış bir
hakem (`resolved_by`) kesin kararı belirtir. İkisi de boşsa satır bekler.

### Doğrulama

```bash
cd backend
pytest -q tests/test_eval_set1.py
```

Depo kökünde JSONL biçimini ve kayıtlı SHA-256 özetini de kontrol edebilirsin:

```bash
python -X utf8 -c "import json; [json.loads(line) for line in open('backend/eval/data/set1_notes.jsonl', encoding='utf-8')]; print('ok')"
git show HEAD:backend/eval/data/set1_notes.jsonl | sha256sum
```

### Dondurma ve ölçüm

| Kayıt | Durum |
| --- | --- |
| `label_batuhan` | Tamamlandı (40 eşleşen, 13/13 kazanım + 10 `null`) |
| `label_sumeyye` | Bekleniyor (`null`) |
| Etiket uyumu | `label_sumeyye` tamamlanınca hesaplanacak |
| `gold` ve `resolved_by` (İlayda) | Bekleniyor (`null`) |
| Taslak SHA-256 (`set1_notes.jsonl`, UTF-8/LF) | `dd0e88ef5b1b3e19925b37b02938f8e9bcfa1226f0679e7266086600f5d97cab` |

Ölçüm çalıştırıcısına yalnız `gold` kararlarıyla dondurulmuş set verilir. Kural
ve istem ayarı `dev` (15 not) grubunda yapılır; raporlanan doğruluk ve güven
aralığı `test` (35 not) grubundan hesaplanır. Kör etiketleme tamamlanıp set
dondurulduğunda uyum oranı ve final SHA-256 değeri bu tabloya işlenir. Veri
sonradan değişecekse yeni sürüm dosyası açıp nedenini burada belgeleyin.

## Set 2 · Kalite kapısı

[`data/set2_clean.jsonl`](data/set2_clean.jsonl) dosyasında 20 sentetik 6. sınıf
paketi var. Matematik ve fen bilimlerinin her biri 10 paketle temsil ediliyor.
Set, depodaki 13 doğrulanmış kazanımı kapsıyor. Bir pakette kısa özet, dört
seçenekli üç soru, cevap anahtarları, ipuçları ve çözüm adımları yer alıyor.

Temiz satırın `id`, `split` ve `package` alanları var. `package` içinde `summary`,
`questions` ve `match.outcome_id` bulunuyor. Çalıştırıcı ders ve sınıfı kazanım
listesinden alabilir. Bozuk satır ayrıca `base_id`, `error_type` ve `note` taşır.

[`data/set2_broken.jsonl`](data/set2_broken.jsonl) dosyası, her temiz paket için
beş ayrı örnek içeriyor. Her örnekte tek hata türü bulunuyor.

| Tür | Eklenen hata |
| --- | --- |
| `ANSWER` | Bir sorunun cevap anahtarı başka seçeneğe kaydırılır. |
| `VISUAL` | Bir sorunun ipucu gerekli bilgiyi yalnız renk üzerinden tarif eder. |
| `ACCESS` | Bir sorunun ipucu yanıtlamak için internet kullanmayı ister. |
| `LANGUAGE` | Özet, 25 kelimeyi aşan tek cümlede birleştirilir. |
| `OUTCOME` | Kazanım kimliği korunur. Özet ve sorular aynı ders ve gruptaki başka bir kazanımdan alınır. |

`dev` grubunda 6 temiz ve 30 bozuk, `test` grubunda 14 temiz ve 70 bozuk paket
var. Aynı tabanın bütün türevleri aynı grupta kalır. Eşik ve istem ayarları
`dev` grubunda yapılır. Raporlanacak ölçümler `test` grubundan gelir.

### Üretim ve doğrulama

```bash
cd backend
python -m eval.make_broken --check
```

`python -m eval.make_broken` bozuk dosyayı temiz dosyadan tekrar üretir. `--check`
aynı çıktıyı dosyaya yazmadan karşılaştırır. Betik paket şemasını ve yerel ACCESS,
VISUAL, LANGUAGE kontrollerini çalıştırır. Cevap denetleyicisinin kural yoluyla
çözebildiği 12 soruyu ayrıca doğrular. Diğer cevaplar içerik üzerinden kontrol
edildi. Canlı modelin ANSWER ve OUTCOME performansı T-26 koşusunda ölçülür.

### Dondurma kaydı

SHA-256 değerleri Git’teki UTF-8 ve LF satır sonlu dosyalara aittir.

| Dosya | SHA-256 |
| --- | --- |
| `set2_clean.jsonl` | `71b7f8a326b734c98f6504903fe16cb3bbd31eb448449a5df7323797a10a6ad5` |
| `set2_broken.jsonl` | `20c4bdf169eb562cf1cf8ea81fdac3a61b26d5cfd16a2cc5e6b6050ce2cf9659` |

Depo kökünde Git Bash ile kayıtlı özetleri doğrulayabilirsin.

```bash
git show HEAD:backend/eval/data/set2_clean.jsonl | sha256sum
git show HEAD:backend/eval/data/set2_broken.jsonl | sha256sum
```

Veri değişecekse yeni sürüm dosyaları açıp değişikliğin nedenini burada kaydet.
