# Demo Modu Kayıtları (`fixtures/`)

Bu klasör, `Yetiş` demo modunda (`DEMO_MODE=true`) yapay zekâ çağrıları yerine kullanılan, şemaya uygun ve resmi Maarif Modeli kazanımlarıyla doğrulanmış çevrimdışı kayıtları içerir (**T-23**).

## Klasör Yapısı

- `manifest.json` — Tüm kayıtların görev, kazanım, kaynak PDF/URL/sayfa ve dosya eşlemesini tutan okunabilir dizin.
- `records/` — 4 yapay zekâ görevinin (`match_outcome`, `generate_package`, `topic_check`, `solve_question`) şemaya birebir uyan JSON çıktıları.
- `packages/` — `Package` Pydantic şemasını geçen örnek hazır onaylı demo paketleri (`MAT.6.1.1`, `MAT.6.1.2`, `MAT.6.1.5`, `FB.6.4.1`, `FB.6.5.3`, `FB.6.6.1`).
- `sync_cache_keys.py` — `T-08` (`DemoAIProvider`) ve `T-14` `main`'e birleştikten sonra `manifest.json` kayıtlarından deterministik `<sha256>.json` cache-key dosyalarını üreten yardımcı betik.

## Kaynak PDF'ler (Türkiye Yüzyılı Maarif Modeli — 6. Sınıf)

- **Matematik 1. Tema (Sayılar ve Nicelikler 1):** `MAT.6.1.1`, `MAT.6.1.2` (`unite/456`, s. 2)
- **Matematik 1. Tema (Sayılar ve Nicelikler 2):** `MAT.6.1.5` (`unite/457`, s. 2)
- **Fen Bilimleri 4. Ünite (Işığın Yansıması ve Renkler):** `FB.6.4.1` (`unite/412`, s. 2)
- **Fen Bilimleri 5. Ünite (Maddenin Ayırt Edici Özellikleri):** `FB.6.5.3` (`unite/413`, s. 2)
- **Fen Bilimleri 6. Ünite (Elektriğin İletimi ve Direnç):** `FB.6.6.1` (`unite/414`, s. 1)

## `DemoAIProvider` ile Kullanım

`DemoAIProvider`, yanıtları `SHA-256(f"{task}\n{rendered_prompt}")` anahtarıyla `backend/data/fixtures/<key>.json` altında arar. `T-08` ve `T-14` `main`'e birleştiğinde aşağıdaki komutla hash dosya adlarını üretebilirsiniz:

```bash
cd backend
python data/fixtures/sync_cache_keys.py
```

## Doğrulama

```bash
cd backend
pytest tests/test_fixtures.py
```

## Gizlilik ve Güvenlik

- Bu klasörde gerçek öğrenci adı, numarası, T.C. kimlik no, e-posta, okul içi özel bilgi veya API anahtarı **bulunmaz**.
- Fen Bilimleri içeriklerinde evde güvenli olmayan deney, priz, kablo veya pil açma gibi yönergeler yoktur.
- Tüm metinler sade Türkçe, kısa cümleli ve görsel/renk bağımsız (`ACCESS`, `VISUAL`, `LANGUAGE`, `OUTCOME`, `ANSWER`) kurallarına uygundur.
