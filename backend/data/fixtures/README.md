# Demo Fixture Kayıtları (`backend/data/fixtures/`)

> **Önemli Şeffaflık Notu:** Bu klasörde yer alan 6 adet Fen Bilimleri (`FB.6.6.1`, `WED-3-6A`, `2026-12-16`) JSON dosyası **gerçek bir yapay zekâ modelinden `RECORD_FIXTURES=1` ile kaydedilmemiştir; elle yazılmıştır.**

## Neden bu şekilde?

- `T-35` (`#37`) görevinin normal akışında önce `#14` ve `#23` PR'larının `main`'e birleşmesi, ardından İlayda'nın `RECORD_FIXTURES=1` ile gerçek modelden kayıt alması ve Batuhan'ın bu kaydı fen içeriği açısından kontrol etmesi beklenir.
- Gerçek kayıt henüz alınmadığı için bu dosyalar **model kaydı olarak sunulmaz**.
- Teknik olarak `DemoAIProvider` (`backend/app/ai/demo_provider.py`) istem SHA-256 karmalarıyla (`sha256(task + "\n" + render_prompt(...))`) birebir eşleşecek, kalite kapılarından (`ACCESS`, `VISUAL`, `LANGUAGE`) geçecek ve bilimsel olarak doğru olacak biçimde hazırlanmıştır.

## Dosyalar

| Dosya | Görev | Not |
| :--- | :--- | :--- |
| `a87e836a95a5c6f8ab9b270eb3d309a69e97e493b672a0b06dec6ad1ffa68eac.json` | `match_outcome` | Elle yazıldı (`FB.6.6.1`, `high`) |
| `84e0a764492df3d1f293679a523ab71c2f1def209f38b23ca79c86e89646da31.json` | `generate_package` | Elle yazıldı (119 kelime, ort. 9.92, 3 soru) |
| `a22fe264270c40c589c9ee0da0ad369cf27d94f2529b449b16031a46ebddd880.json` | `topic_check` | Elle yazıldı (`PASS`) |
| `5572a51580262202b46107f92db6f8a85f479eaa4e855db9d027b9fd67c05151.json` | `solve_question` (Q1) | Elle yazıldı (`answer_index: 1`) |
| `785dfc532b50ba191853bc0eda56602d9a421017914f48e9612f9cd115e2791e.json` | `solve_question` (Q2) | Elle yazıldı (`answer_index: 2`) |
| `c3fc9237262b666eb8cee5f3b024a753a0e1d980240f7825b669c763cd2c553d.json` | `solve_question` (Q3) | Elle yazıldı (`answer_index: 3`) |

## Sonraki Adım (`#23` → `#37`)

`#23` `main`'e birleştikten ve İlayda `RECORD_FIXTURES=1` ile gerçek model yanıtlarını kaydettikten sonra:
1. Bu dosyalar gerçek model kayıtlarıyla değiştirilir **veya**
2. Geçici olarak kalmaları gerekirse bu README'deki *"elle yazıldı"* açıklaması korunur ve jüriye şeffaf biçimde belirtilir.
