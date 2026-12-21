---
name: yetis-gorev
description: Yetiş reposunda bir GitHub issue'sunu (T-xx) alıp dal açma, plan, kod, test, commit ve PR adımlarıyla bitirmek için kullan. Kullanıcı "Ben <isim>, T-xx görevim" dediğinde ya da bir issue numarası verdiğinde.
---

# Yetiş görev akışı

1. **Görev:** Görev ID'sini (T-xx) ve hedefi netleştir. Güncel bakım sorumlusu Dilara'dır.
2. **Issue'yu oku:** `gh issue view <no> --comments` (gh yoksa kullanıcıdan yapıştırmasını iste).
   Kabul kriterlerini madde madde yaz. Belgenin issue'da adı geçen bölümünü oku.
3. **Plan:** En fazla 5 maddeyle dosyaları ve testleri belirt. Dilara iş için yetki verdiyse ilerle.
4. **Dal:**
   ```bash
   git checkout main && git pull --rebase origin main
   git checkout -b <issue'daki dal adı>
   ```
5. **Uygula:** Yalnız plandaki dosyalar. Şemalara uy. Türkçe arayüz metni yalnız `strings.ts`.
6. **Doğrula:** Backend: `pytest -q && ruff check . && ruff format --check .`
   Frontend: `npm run lint && npm test && npm run build`. Çıktıyı göster; kırmızıysa düzelt.
7. **Commit ve push:** Conventional Commits; `git push -u origin <dal>`.
8. **PR:** Şablonu doldur, test sonuçlarını ve varsa ekran görüntüsünü ekle. Görev tamamlanıyorsa
   `Closes #<no>` yaz. Ekip üyelerine inceleme isteği gönderme.
9. **Birleştirme:** Ana dalla güncelliği ve her iki CI işini doğrula. Kararı Dilara verir.

Takılırsan engeli ve doğruladığın bulguları Dilara'ya bildir.
