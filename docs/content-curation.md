# İçerik kataloğu kontrol listesi (T-28)

Belgedeki ayrıntı: bölüm 11. Bu liste her yeni katalog kaydında kullanılır.
Hiçbir kaydı yapay zekâya ürettirme. Kendin açmadığın ve denemediğin kaydı ekleme.

## Her kayıt için
- [ ] Kayıt en az bir kazanıma bağlı (`outcome_ids`, MEB kodu)
- [ ] `url` tarayıcıda açıldı ve konu kazanımla birebir
- [ ] `verified_by` (adın) ve `verified_on` (bugünün tarihi) dolu
- [ ] `requires_login` ve `needs_internet` doğru

## EBA ve MEBİ (`eba_link`, `mebi_link`)
- [ ] Yalnız bağlantı; iframe yok
- [ ] Girişten sonra adres aynı içeriği açıyor mu? Açmıyorsa ana sayfa + `notes: "kararlı adres yok; arama: <konu>"`
- [ ] Şifre kimseyle paylaşılmadı

## PhET (`simulation_embed`)
- [ ] Simülasyon sayfasındaki "Embed" kodundan kopyalandı
- [ ] `_en` eki Türkçe yerel kodla değiştirildi ve Türkçe açıldığı denendi; yoksa `locale: "en"`
- [ ] "About" penceresinden sürüm ve yayım tarihi `notes`'a yazıldı
- [ ] `attribution`: PhET Interactive Simulations, University of Colorado Boulder, https://phet.colorado.edu

## Video (`video_embed`)
- [ ] Kanal resmî kurum kanalı (kurumun kendi sitesindeki bağlantıyla doğrulandı)
- [ ] 10 dakikadan kısa, Türkçe, 6. sınıf düzeyi, kazanımla birebir
- [ ] Gömme testi geçti ("başka sitelerde oynatma devre dışı" uyarısı yok)
- [ ] `embed_url` biçimi `https://www.youtube-nocookie.com/embed/<video-id>`
- [ ] Gömme testi geçmediyse `kind: video_link` (yalnız bağlantı) olarak eklendi
- [ ] Uzun videoda `start` ve `end` saniyeleri `embed_url`'e eklendi

## Demo sabahı
- [ ] Bütün `embed_url` ve `url` kayıtları bir kez açıldı; açılmayanın `verified_on` alanı boşaltıldı
