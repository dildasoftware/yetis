# Ölçüm verisi

## Set 1 · Kazanım eşleştirme

[`data/set1_notes.jsonl`](data/set1_notes.jsonl) 6. sınıf matematik ve fen
bilimleri için 50 sentetik öğretmen notu içeriyor. Matematikten 20, fen
bilimlerinden 30 not var. Notların 16'sı `dev`, 34'ü `test` grubunda. Kısa,
uzun, günlük ve yazım hatalı notlar bulunuyor. En az beş notun listede
karşılığı olmadığını son kararlar üzerinden doğrulayın.

### Kör etiketleme

1. Ekip notları birlikte tamamlar. Her notun `id`, `grade`, `subject`,
   `note_text`, `style` ve `split` alanı bulunur. Notlarda kişi, okul veya
   öğrenci kimliği kullanmayın.
2. Sümeyye ve Batuhan aynı not listesini ayrı, özel kopyalarda
   etiketler. Her etiket, [`outcomes.json`](../data/seed/outcomes.json)
   dosyasındaki doğru ders ve sınıfa ait bir kazanım kodu veya hiçbir
   kazanım uymuyorsa `null` olur. Çalışma kopyasında boş hücre henüz karar
   verilmediğini gösterir. Eşleşmesiz not için hücreye `null` yazın.
3. İki etiketleme tamamlanana kadar kopyaları birbirinizle veya PR'da
   paylaşmayın. Ardından `id` ile `label_sumeyye` ve `label_batuhan`
   sütunlarını birleştirin. Uyum oranını İlayda'nın kararlarından önce
   hesaplayın. İki `null` kararı uyum sayılır.
4. Aynı etiketi `gold` alanına yazın ve `resolved_by` alanını `null`
   bırakın. Anlaşmazlıklarda İlayda'nın kararını `gold` alanına ve GitHub
   kullanıcı adını `resolved_by` alanına yazın. `null` bir son karar olabilir.

### Dondurma ve ölçüm

| Kayıt | Durum |
| --- | --- |
| Bağımsız etiketler ve gold kararları | Bekleniyor |
| Etiket uyumu | Etiketler tamamlanınca hesaplanacak |
| SHA-256 | Dosya dondurulunca kaydedilecek |

Taslakta `label_sumeyye`, `label_batuhan`, `gold` ve `resolved_by` alanları
etiketleme tamamlanana kadar `null` duruyor. Ölçüm çalıştırıcısına yalnız
dondurulmuş seti verin. Kural ve istem ayarını `dev` satırlarında yapın.
Raporlanan doğruluğu ve güven aralığını `test` satırlarından hesaplayın.

Dondurma commit'inden sonra depo kökünde Git Bash ile JSONL'yi ve commit'teki
dosyanın SHA-256 özetini kontrol edin.

```bash
python -X utf8 -c "import json; [json.loads(line) for line in open('backend/eval/data/set1_notes.jsonl')]; print('ok')"
git show HEAD:backend/eval/data/set1_notes.jsonl | sha256sum
```

SHA-256 değerini ve etiket uyumunu yukarıdaki tabloya yazın. Daha sonra
veri değişecekse yeni bir sürüm dosyası oluşturup değişikliğin nedenini
burada belgeleyin.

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
