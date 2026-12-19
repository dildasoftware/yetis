# Ölçüm verisi

## Set 1 · Kazanım eşleştirme

[`data/set1_notes.jsonl`](data/set1_notes.jsonl) 6. sınıf matematik ve fen
bilimleri için 25 sentetik taslak öğretmen notu içeriyor. Notlar kısa, uzun,
günlük ve yazım hatalı örnekler içeriyor. Taslak 8 `dev` ve 17 `test`
satırından oluşuyor. 50 satırlık son set için ekip en az 25 not ekleyecek.
Son dağılım 15 `dev` ve 35 `test` olacak. En az beş notun listede karşılığı
bulunmayacak.

### Kör etiketleme

1. Ekip notları birlikte tamamlar. Her notun `id`, `grade`, `subject`,
   `note_text`, `style` ve `split` alanı bulunur. Notlarda kişi, okul veya
   öğrenci kimliği kullanmayın.
2. Sümeyye ve Batuhan aynı not listesini ayrı, özel kopyalarda
   etiketler. Her etiket, [`outcomes.json`](../data/seed/outcomes.json)
   dosyasındaki doğru ders ve sınıfa ait bir kazanım kodu veya hiçbir
   kazanım uymuyorsa `null` olur.
3. İki etiketleme tamamlanınca `label_sumeyye` ve `label_batuhan`
   sütunlarını birleştirin. Aynı etiketi `gold` alanına yazın ve
   `resolved_by` alanını `null` bırakın. Anlaşmazlıklarda İlayda'nın
   kararını `gold` alanına ve GitHub kullanıcı adını `resolved_by` alanına
   yazın. `null` bir son karar olabilir.
4. Uyum oranını üçüncü kişinin kararından önce hesaplayın. Eşleşmesiz
   notlarda iki `null` kararı uyum sayılır.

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
