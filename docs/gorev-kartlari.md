# Görev kartları ve oturum başlangıç istemleri

Her ekip üyesi yapay zekâ aracında YENİ bir oturumu aşağıdaki istemle başlatır. `<...>` kısımlarını
doldurun. Araç AGENTS.md'yi kendiliğinden okumuyorsa (Claude Code CLAUDE.md'yi, Codex AGENTS.md'yi
okur; diğerlerinde emin değilseniz) AGENTS.md içeriğini istemin başına yapıştırın.

## Ortak başlangıç istemi
```
Ben <İSİM>. Yetiş projesinde <ROL> olarak çalışıyorum.
Önce AGENTS.md'yi ve belgenin şu bölümlerini oku: <BÖLÜMLER>.
Bugünkü görevim GitHub issue #<NO>: "<T-xx BAŞLIK>". Issue metni aşağıda.
<ISSUE METNİ>
Görev akışını izle: kabul kriterlerini madde madde yaz, dokunacağın dosyaları ve en fazla 5
maddelik planını ver, onayımı bekle. Bilmediğin bir şeyi uydurma, sor.
```

## Dilara — proje lideri, arayüz, entegrasyon
Görevler: T-01, T-03, T-15, T-16, T-17, T-18, T-19, T-22, entegrasyonlar, son birleştirme.
Eklenti: T-32 (Dalga 1), T-36 ekran ve T-38 (Dalga 2). Canlıya alma: T-40 (bölüm 16.4).
- Yüksek seviye: tasarım oturumu, entegrasyon hataları, PR incelemesi.
- Orta seviye: ekranlar ve uç noktalar.
- Her entegrasyon saatinde: `main`'i çek, temiz kur, duman testini çalıştır, etiket at.

## İlayda — sunucu ve yapay zekâ
Görevler: T-02, T-07, T-08, T-09, T-10, T-12, T-13, T-14, T-23, T-26.
Eklenti: T-30, T-31, T-35 (Dalga 1), T-36 sunucu (Dalga 2). T-06 betiğinde Batuhan'a yardım.
- Yüksek seviye: T-08 (sağlayıcı), T-09/T-10 (istemler), T-13 (kalite kapısı).
- Orta seviye: T-02, T-07, T-12, T-14, T-26, T-30, T-31, T-36.
- `yetis-istem` skill'ini istem değiştirirken kullan.

## Batuhan — veri ve içerik
Görevler: T-05, T-06, T-11 (Sümeyye ile), T-19 baskı testi, T-23 (İlayda ile), T-24 etiketleme, T-28A, T-28B, T-28C (issue metinleri belge 11.5).
Eklenti: T-33, T-35 (İlayda ile) (Dalga 1).
- Düşük seviye yeterli. JSON'u yapay zekâya ürettirirsen satır satır kontrol et.
- Kazanımları Maarif programından AYNEN al (belge bölüm 8.3 adımları), kaynak sayfasını `source_url`'e yaz.
- PhET ve video kayıtlarını belge bölüm 11.2 ve 11.3 adımlarıyla doğrula.
- Bağlantıları kendin açıp izlemeden kataloğa ekleme.
```
Ben Batuhan, birinci sınıf öğrencisiyim. Git ve JSON'da yeniyim; her adımı kısa açıkla.
Görevim T-05: sentetik 6/A sınıfı. Belge bölümleri: 5 (Demo senaryosu), 8 (Veri).
```

## Sümeyye — ölçüm, metinler, sunum
Görevler: T-04, T-11 (Batuhan ile), T-20, T-21, T-24, T-25, T-27.
Eklenti: T-29, T-34 (Dalga 1), T-37, T-39 (Dalga 2).
- Düşük/orta seviye yeterli.
- Ölçüm setini dondurduktan sonra değiştirme; anlaşmazlıkları İlayda'ya yaz.
```
Ben Sümeyye, birinci sınıf öğrencisiyim. Git'te yeniyim; her adımı kısa açıkla.
Görevim T-24: kazanım eşleştirme ölçüm seti. Belge bölümü: 13 (Test ve ölçüm planı).
```

## Eklenti görevi için ek satır
Eklenti (T-29 ve sonrası) görevi başlatırken ortak isteme şunu ekleyin:
```
Bu bir eklenti görevi. Önce belge bölüm 22'deki tarifini oku. `v0.3-plus` öncesi Dalga 2'ye başlama.
Özellik FEATURE_<AD> bayrağının arkasında olacak; bayrak kapalıyken eski davranışın değişmediğini
gösteren bir test yaz. Yeni yapay zekâ görevi ya da istem ekleme.
```
