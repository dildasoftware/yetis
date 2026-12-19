---
name: yetis-veri
description: Yetiş'in veri dosyalarıyla (backend/data/seed/*.json, backend/eval/data/*.jsonl) çalışırken kullan. Sentetik sınıf, ders programı, yoklama, kazanım listesi, içerik kataloğu, ölçüm setleri.
---

# Yetiş veri kuralları

- Yalnız sentetik veri: hayali ad + soyadın baş harfi ("Ahmet Y."). Gerçek kişi, okul, kimlik no yok.
- Her dosya belgedeki şemaya birebir uyar; alan adı değiştirilmez. Dosyayı kaydetmeden önce
  `python -m json.tool <dosya>` ile geçerli JSON olduğunu kontrol et.
- Kazanımlar: kimlik MEB kodudur (ör. `MAT.6.1.2`). Metin Maarif programından AYNEN alınır:
  resmî PDF `backend/data/sources/` (repoya girmez) → `tools/extract_outcomes.py` → taslak →
  tymm.meb.gov.tr tema sayfasıyla insan karşılaştırması → `source_url`, `source_page`,
  `verified_by`, `verified_on`. `prerequisite_ids` yalnız MEB metninde geçen kodlardan.
  Emin olunamayan kazanım `is_demo: true` ile işaretlenir ve resmî kod gibi sunulmaz.
- İçerik kataloğu: her bağlantı bir insan tarafından açılır, izlenir, doğrulanır; `verified_by` ve
  `verified_on` doldurulmadan kayıt eklenmez. Yapay zekâya bağlantı ÜRETTİRME.
- PhET bağlantılarında atıf alanı zorunlu: "PhET Interactive Simulations, University of Colorado
  Boulder, https://phet.colorado.edu".
  `embed_url` yalnız simülasyon sayfasındaki "Embed" kodundan kopyalanır ve tarayıcıda denenir;
  Türkçe sürüm yoksa `locale: "en"`.
- Video: yalnız resmî kurum kanalı, gömme testi geçmiş, `youtube-nocookie.com/embed/...` adresi.
- EBA/MEBİ: yalnız bağlantı; `requires_login: true`. Kararlı konu adresi yoksa ana sayfa + not.
- Yoklama ve devamsızlık verisinde NEDEN alanı yoktur; ekleme.
- Ölçüm setleri (`eval/data/`) bir kez dondurulduktan sonra değiştirilmez; değişiklik gerekiyorsa
  yeni sürüm dosyası açılır ve nedeni `eval/README.md`'ye yazılır.
- Yapay zekâ ile veri ürettiysen satır satır kontrol et; uydurma kazanım, bağlantı, isim olmamalı.
