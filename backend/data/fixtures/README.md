# Demo Fixture Kayıtları (`backend/data/fixtures/`)

### Öğretmen notu olmadan haftalık plandan matematik paketi

50. hafta için `e66633…` çarpan ve katları işleyen sentetik bir ders örneğidir.
51. hafta için `b6b8bc…`, `docs/contracts/package_pass_v2.json` içindeki bölünebilme
özetini ve üç soruyu kullanır. İki dosya yalnız demo paket üretimi içindir.
Kalite kontrolleri normal akışta çalışır. Bu örnekler canlı model ölçümüne dahil edilmez.

Bu klasörde `DEMO_MODE=1` altında `DemoAIProvider` (`sha256(task + "\n" + render_prompt(...))`)
tarafından okunan çevrimdışı yanıt kayıtları bulunur.

## Matematik Çekirdek Demoyu (`MAT.6.1.2`, `MON-2-6A`, `2026-12-14`, T-23)

Taban kayıtlar `RECORD_FIXTURES=1 DEMO_MODE=0` ile gerçek **`gemini-3.5-flash-lite`** modelinden
alınmıştır (API anahtarı, öğrenci adı veya gerçek kişi verisi içermez).

### Bilinçli Demo Düzenlemeleri (Şeffaflık Notu)
- **`generate_package` (`c63a22...json`):** Model bu iki hatayı kendiliğinden üretmediği için
  demo senaryosunu (kalite kapısının yakalaması ve öğretmenin düzeltmesi) göstermek amacıyla
  **2 hata bilerek eklenmiştir**:
  1. Özete `"Önce kırmızıyla gösterilen rakamları toplarız"` ifadesi eklendi (`VISUAL FAIL`).
  2. `Q1` sorusu `"Hangi sayı 3 ile tam bölünür?"` (`["214", "315", "422", "106"]`) olarak
     değiştirildi ve cevap anahtarı bilinçli olarak yanlış (`answer_index: 0`, `"214"`) yapıldı
     (`ANSWER FAIL`; doğru cevap `315`).
  3. `Q2` (45 sorusu) ve `Q3` (104 sorusu) gerçek model çıktısı olarak aynen korunmuştur.
- **`topic_check` (`afcda8...json` v1 ve `25302a...json` v2):** `topic_check.md` istemi *"tek ders
  saatlik paket kazanımın en az bir alt becerisini işliyorsa PASS"* olacak şekilde güncellendikten
  sonra her iki kayıt da **gerçek `gemini-3.5-flash-lite` modelinden `PASS` olarak alınmıştır**.

### Matematik Dosyaları

| Dosya | Görev | Kaynak |
| :--- | :--- | :--- |
| `b30ab3749be6225b4874bfc3d4f2619237671a00b214f855b46d46df98dbd791.json` | `match_outcome` | Gerçek Gemini kaydı (`MAT.6.1.2`, `high`) |
| `c63a2269eba3f13f5220b52f024feaf180148accca57665b2fe50c9f3b7b54e1.json` | `generate_package` | Gerçek Gemini kaydı + 2 bilinçli demo hatası |
| `9c5d53bfd648c1ca9562eac4bc12526d868a100c5fcdacca13f5bc547aa57fda.json` | `solve_question` (Q2) | Gerçek Gemini kaydı (`answer_index: 0`) |
| `25c6c21a8b10011397cf963cd7af150db1eba4bf4a4bf524ca0a78a652496d6a.json` | `solve_question` (Q3) | Gerçek Gemini kaydı (`answer_index: 1`) |
| `afcda8643cfbe751c0154700e04c56842cfb3bf7f7db745d2244eac8af3068a9.json` | `topic_check` (v1) | Gerçek Gemini kaydı (`PASS`) |
| `25302a29accfde1649f1fc62595b11f7d5b18024d75d7f9fdd05686242ab46fa.json` | `topic_check` (v2) | Gerçek Gemini kaydı (`PASS`) |

---

## Fen Bilimleri Demo Kayıtları (`FB.6.6.1`, `WED-3-6A`, `2026-12-16`, T-35)

Aşağıdaki 6 Fen Bilimleri (`FB.6.6.1`, `WED-3-6A`, `2026-12-16`) dosyasının tamamı
`RECORD_FIXTURES=1 DEMO_MODE=0` ile gerçek **`gemini-3.5-flash-lite`** modelinden kaydedilmiştir
(**elle düzenleme yoktur**, evde deney emri içermez, API anahtarı veya gerçek kişi verisi yoktur).
Tüm 5 kontrolden (`ANSWER`, `OUTCOME`, `ACCESS`, `LANGUAGE`, `VISUAL`) `PASS` almıştır.

### Fen Dosyaları

| Dosya | Görev | Kaynak |
| :--- | :--- | :--- |
| `a87e836a95a5c6f8ab9b270eb3d309a69e97e493b672a0b06dec6ad1ffa68eac.json` | `match_outcome` | Gerçek Gemini kaydı (`FB.6.6.1`, `high`) |
| `84e0a764492df3d1f293679a523ab71c2f1def209f38b23ca79c86e89646da31.json` | `generate_package` | Gerçek Gemini kaydı (82 kelime, 3 soru, elle düzenleme yok) |
| `82e250bd0cfb1529090215c4ddb655fa8f9b2d405bd1f72799a2605946275297.json` | `topic_check` | Gerçek Gemini kaydı (`PASS`) |
| `31b755cc6c82cf63670bd9f66ff82c82010fb9492f11dc410964d4a3783450b0.json` | `solve_question` (Q1) | Gerçek Gemini kaydı (`answer_index: 0`) |
| `a2ba104c3b4fa47c1079fd99d33247dabb372190c7494ee4f1daf297b6966966.json` | `solve_question` (Q2) | Gerçek Gemini kaydı (`answer_index: 1`) |
| `4b41ac157620341360e35defa6b751288a50d998bac75eaaccf0ffb779a6f982.json` | `solve_question` (Q3) | Gerçek Gemini kaydı (`answer_index: 1`) |
