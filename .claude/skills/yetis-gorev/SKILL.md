---
name: yetis-gorev
description: Yetiş reposunda bir GitHub issue'sunu (T-xx) alıp dal açma, plan, kod, test, commit ve PR adımlarıyla bitirmek için kullan. Kullanıcı "Ben <isim>, T-xx görevim" dediğinde ya da bir issue numarası verdiğinde.
---

# Yetiş görev akışı

1. **Kimlik ve görev:** Kullanıcının adını ve görev ID'sini (T-xx) netleştir. AGENTS.md'deki sahiplik
   tablosuna bak; görev bu kişiye ait değilse söyle.
2. **Issue'yu oku:** `gh issue view <no> --comments` (gh yoksa kullanıcıdan yapıştırmasını iste).
   Kabul kriterlerini madde madde yaz. Belgenin issue'da adı geçen bölümünü oku.
3. **Plan:** En fazla 5 madde; dokunulacak dosyaların tam yolu; yazılacak testler. Onay bekle.
4. **Dal:**
   ```bash
   git checkout main && git pull --rebase origin main
   git checkout -b <issue'daki dal adı>
   ```
5. **Uygula:** Yalnız plandaki dosyalar. Şemalara uy. Türkçe arayüz metni yalnız `strings.ts`.
6. **Doğrula:** Backend: `pytest -q && ruff check . && ruff format --check .`
   Frontend: `npm run lint && npm test && npm run build`. Çıktıyı göster; kırmızıysa düzelt.
7. **Commit ve push:** Conventional Commits; `git push -u origin <dal>`.
8. **PR:** `gh pr create --fill` ya da web; şablonu doldur, `Closes #<no>`, ekran görüntüsü / örnek
   çıktı, inceleyen = dosya sahibi. PR'ı birleştirme.
9. **Pano:** Issue'yu "İncelemede" sütununa taşı; issue'ya PR bağlantısıyla kısa yorum yaz.

Takılırsan: 20 dakikadan fazla ilerleyemiyorsan kullanıcıya "ekip grubuna yaz" de; tahmine dayalı
komut ya da `--force` önerme.
