---
name: yetis-istem
description: Yetiş ürününün yapay zekâ istemlerini (backend/app/ai/prompts/*.md) yazarken ya da değiştirirken kullan. Kazanım eşleştirme, paket üretimi, konu kontrolü ve bağımsız çözüm istemleri.
---

# Yetiş istem kuralları

- İstemler Türkçe; her istem dört bölümlü: **Rol**, **Girdi** (yer tutucular `{grade}` gibi),
  **Kurallar** (numaralı), **Çıktı** (tam JSON şeması + "Yalnız JSON döndür, açıklama yazma").
- Girdide öğrenci adı, numarası, devamsızlık bilgisi ASLA olmaz.
- Model listede olmayan kazanım, ders dışı bilgi, internet/malzeme/video isteği üretmemeli;
  bunu kurallarda açıkça yaz.
- Kontrol istemleri (konu kontrolü, bağımsız çözüm) cevap anahtarını GÖRMEZ.
- Her FAIL kararı için `evidence` alanında kaynaktan aynen alıntı iste.
- Sıcaklık: üretim 0–0.3, kontrol 0.
- Değişiklikten sonra: `cd backend && python -m eval.run_eval` çalıştır, önceki ve yeni sonuçları
  PR açıklamasına tablo olarak yaz. Ölçüm setlerini istem iyileştirmek için DEĞİŞTİRME.
- Demo senaryosunun kayıtlı yanıtları (`data/fixtures/`) istem değişince yeniden kaydedilir.
