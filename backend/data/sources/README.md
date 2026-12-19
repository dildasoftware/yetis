# sources

Resmî Türkiye Yüzyılı Maarif Modeli programı PDF'leri yerel geliştirme sırasında bu dizine indirilir ancak `.gitignore` gereği **repoya eklenmez**. Bu dosyada yalnızca resmî indirme adresleri, kullanılan sayfa bilgileri ve yerel PDF doğrulama notları tutulur (T-06, #6).

## Kullanılan Resmî Kaynaklar

### 6. Sınıf Matematik — 1. Tema: Sayılar ve Nicelikler (1) *(Aktif — `outcomes.json` içinde)*

| Ders | Tema | Kapsanan Kodlar | Resmî Kaynak URL | Sayfa | SHA-256 (Yerel PDF) |
| --- | --- | --- | --- | --- | --- |
| Matematik (6. Sınıf) | Sayılar ve Nicelikler (1) | `MAT.6.1.1` – `MAT.6.1.4` | https://tymm.meb.gov.tr/ortaokul-matematik-dersi/unite/456 | 2 | *(Yerelde indirilen PDF ile doldurulur)* |

### 6. Sınıf Matematik — Diğer Üniteler *(Referans, henüz `outcomes.json` çekirdeğine eklenmedi)*

- Ünite 2–7 resmî adres aralığı: `https://tymm.meb.gov.tr/ortaokul-matematik-dersi/unite/457` – `https://tymm.meb.gov.tr/ortaokul-matematik-dersi/unite/462` (`MAT.6.1.5` – `MAT.6.6.1`)

### 6. Sınıf Fen Bilimleri — Ünite 5 ve Ünite 6 *(Aktif — `outcomes.json` içinde)*

| Ders | Ünite | Kapsanan Kodlar | Resmî Kaynak URL | Sayfa | SHA-256 (Yerel PDF) |
| --- | --- | --- | --- | --- | --- |
| Fen Bilimleri (6. Sınıf) | Maddenin Ayırt Edici Özellikleri (5. Ünite) | `FB.6.5.1` – `FB.6.5.6` | https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/413 | 2 | *(Yerelde indirilen PDF ile doldurulur)* |
| Fen Bilimleri (6. Sınıf) | Elektriğin İletimi ve Direnç (6. Ünite) | `FB.6.6.1` – `FB.6.6.3` | https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/414 | 1 | *(Yerelde indirilen PDF ile doldurulur)* |

## Kullanım

1. Resmî PDF dosyasını yukarıdaki MEB adresinden bu dizine (`backend/data/sources/`) indirin.
2. Yerel PDF'in SHA-256 özetini hesaplayıp yukarıdaki tabloya işleyin:
   - PowerShell: `Get-FileHash backend/data/sources/<dosya>.pdf -Algorithm SHA256`
   - Linux/macOS: `sha256sum backend/data/sources/<dosya>.pdf`
3. Kazanım taslağını internete istek atmadan yerel PDF'ten çıkarın:
   ```bash
   python backend/tools/extract_outcomes.py backend/data/sources/<dosya>.pdf --output outcomes_draft.json
   ```
4. Çıkan taslağı resmî PDF ile satır satır karşılaştırıp doğruladıktan sonra `backend/data/seed/outcomes.json` içine aktarın ve testleri çalıştırın:
   ```bash
   pytest backend/tests/test_outcomes.py
   ```
