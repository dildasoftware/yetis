# Vercel üzerinde jüri yayını

Bu profil, sentetik okul için hazırlanmıştır. Üç rol aynı ziyaret içinde aynı okulu görür. Ayrı ziyaretçiler kendi okullarında çalışır. SMS simülasyondur. İçerik üretimi kayıtlı demo yanıtlarını, fen asistanı yerel ders kaynağını kullanır. Yeni girdiler için kayıt bulunmayabilir. Çevrimdışı cevap kuyruğu, herkese açık jüri profilinde kapalıdır.

## Yapılandırma

1. Vercel Hobby projesini repo köküne bağlayın. Projenin ticari olmayan kullanıma uygun olduğunu doğrulayın. Neon Free kaynağını test ve üretim için ayrı veritabanlarına veya dallara bağlayın. Fonksiyon ve veritabanı aynı bölgede olsun. Ücretli plana geçmeden önce proje sahibinden onay alın.
2. Havuzlanmış TLS bağlantısını Vercel'in sunucu değişkeni `DATABASE_URL` ile sağlayın. En az 24 karakterlik rastgele bir `JURY_SEED_PIN` oluşturun ve hassas sunucu değişkeni olarak kaydedin. Aynı ortamdaki yeni sürümlerde bu değer korunur. Tarayıcıya açılan `VITE_*` değişkenlerine sır koymayın. Jüri profili için Gemini anahtarı gerekmez.
3. Onaylanan commit'i temiz bir checkout'tan önce önizlemeye yayınlayın. Otomatik Git yayını kapalıdır. Önizlemede fonksiyonun `/api/v1/health` cevabını, iki bağımsız ziyaretçinin HTTPS girişini, ilerleme kaydını, FenLab dosyalarını ve derin bağlantıları test edin. Aynı commit'i üretim değişkenleriyle dağıtıp kontrolleri **üretim adresinde** tekrarlayın.

## Kalıcılık ve sınırlar

Neon'daki `yetis_jury_visits_v1` tablosunun her satırı bir sentetik ziyaretçinin küçük SQLite okulunu saklar. İstek boyunca yalnız ilgili satır kilitlenir. İşlem tamamlanınca değişen okul PostgreSQL'e yazılır. Kayıt tamamlanmadan kullanıcıya başarı dönülmez. Fonksiyonun geçici dosyası her istek sonunda kaldırılır. PostgreSQL erişilemezse API 503 verir. Sağlık isteği de depoya erişimi kontrol eder.

Ziyaret çerezi altı saat, rol oturumu bir saat geçerlidir. Süresi biten ziyaret kayıtları yeni ziyaret açılırken temizlenir. Her ziyarette 1 MiB ve toplamda 256 etkin ziyaret sınırı vardır. Bunlar uygulama sınırlarıdır. Eş zamanlı kapasite dağıtım bölgesi ve seçilen planla ölçülür. Bu düzen kısa jüri sunumlarına yöneliktir.

## Yedek ve geri dönüş

- Yayından önce üretim bağlantısıyla `pg_dump -Fc --table=yetis_jury_visits_v1` kullanarak erişimi sınırlı bir yedek alın. Bağlantıyı ortamdan sağlayın. Yedekleri ve kimlik bilgilerini repoya eklemeyin. İlk kurulumda tablo henüz yoksa bunu kayda geçirin.
- `pg_restore --exit-on-error` ile **ayrı, boş bir veritabanına** geri yükleyin. Önizlemeyi bu kopyaya bağlayın. İki sentetik ziyaretin ayrılığını ve saklanan cevapları doğrulayın.
- Sorun çıkarsa önce üretim alan adını son doğrulanmış dağıtıma geri alın. Uyumlu şema ve aynı gizli PIN ile mevcut Neon verilerini kullanın. Veritabanı kurtarma gerekirse yeni kopyayı doğrulayın, canlı yazmaları durdurun, ardından bağlantıyı kontrollü olarak değiştirin. Yedek zamanından sonraki yazmaları kaybetmeden uzlaştırın.
- Sunum sırasında 5xx oranını, ilk giriş süresini, PostgreSQL bağlantı hatalarını ve ücretsiz kullanım kotalarını izleyin. Loglarda çerez, PIN, bağlantı dizesi veya öğrenci içeriği bulunmamalıdır.

## Öğretmen PIN’i ile isteğe bağlı Gemini kullanımı

Production ortamında `AI_API_KEY` ve `LIVE_PIN` değerlerini Vercel Secret olarak saklayın. Özel öğretmen PIN’i en az sekiz karakter olmalıdır. `AI_PROVIDER=gemini`, erişilebilir `MODEL_GENERATE` ve `MODEL_CHECK` değerleri ile `JURY_LIVE_PACKAGES=1` ayarını verip yeniden dağıtın. Sağlık yanıtında `mode=DEMO` sentetik jüri okulunu, `ai_ready=true` ise PIN’li paket üretiminin yapılandırıldığını gösterir.

Öğretmen, Bugün sayfasındaki canlı erişim alanına özel PIN’ini girer. Yeni ders notundan paket üretirken ve paketi düzenlerken kalite kontrolleri Gemini kullanabilir. Genel demo girişi ayrı kalır. Canlı paket istekleri tüm sunucu örneklerinde ortak bir dakika kotası kullanır. Özelliği kapatmak için `JURY_LIVE_PACKAGES=0` ile yeniden dağıtın.
