# Render üzerinde Yetiş

Repo kökünde `docker build -t yetis:t42-review .` ile imajı derle.
`docker run --rm -e PORT=10000 -p 127.0.0.1:18442:10000 yetis:t42-review` ile demo modunda başlat.
`http://127.0.0.1:18442/teacher` adresinde bir paket oluştur. Paket sayfasını yenile ve sağlık yanıtını `/api/v1/health` üzerinden kontrol et.

Render'da Blueprint oluştururken repoyu ve `main` dalını seç. Kök dizindeki `render.yaml` Docker web servisini, ücretsiz planı, sağlık yolunu ve elle dağıtımı tanımlar. İlk demo açılışında boş veritabanına onaylı matematik ve fen paketleri hazırlanır. Yeniden başlatmada mevcut dosya kullanılır. Demo için yapay zekâ anahtarı gerekmez. Öğretmen mesaj kaydını denemek için kendi DEMO_TEACHER_PIN değerini Render ortam ayarına girer. SQLite verisi geçicidir. Yeni dağıtımda demo akışını baştan doğrula.

Sunucu PIN’i boşsa canlı yapay zekâ çağrısı kapalı kalır. Canlı modu açmak için Render Environment panelinde `AI_API_KEY` ve `LIVE_PIN` gizli değerlerini gir. `AI_PROVIDER`, `MODEL_GENERATE`, `MODEL_CHECK`, `LIVE_RATE_PER_MIN` ayarlarını doğrula. `DEMO_MODE=0` ile elle dağıt. Öğretmen PIN'i Bugün ekranındaki Ayarlar alanından kendi sekmesine kaydeder.

Yayın kontrolünde sağlık yanıtını, doğrudan paket bağlantısını, PIN olmadan önbellek veya demo davranışını ve yetkili canlı isteği doğrula. Sunum için yerel demo kopyasını hazır tut.
