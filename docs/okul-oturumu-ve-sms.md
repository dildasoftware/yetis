# Öğretmen oturumu ve veli mesajı

Yerel sınıfta öğretmen bir ders notu yazar, paketi inceler ve onaylar. Onaylanan paketin inceleme ekranında **Veli mesajı kaydı** bölümü açılır. Öğretmen ilk yerel kullanımda kendi PIN’ini belirler. Oturum açtıktan sonra derste bulunmayan öğrenciyi seçer, ekrandaki metni okur ve **Veliye gönder** düğmesine basar. Veli sayfası ve öğrenci oyunu bu düğmeyi içermez.

## Yerel ayarlar

| Ortam değişkeni | Davranış |
|---|---|
| `AUTH_PROVIDER=demo` | Öğretmen PIN’iyle giriş. Oturum bir saat sürer. Çıkış çerezi ve sunucu oturumunu geçersiz kılar. |
| `DEMO_TEACHER_PIN` | İsteğe bağlı sunucu sırrı. Tanımlıysa yerel PIN kurulumu kapanır. Tanımsızsa ilk PIN kurulumu yalnız demo modunda, doğrudan loopback adresinde yapılabilir. |
| `SMS_RATE_PER_MIN` | Sınıf için 60 saniyede yeni gönderim kaydı sınırı. Varsayılan 5. |
| `FEATURE_JOURNEY=1` | Öğrenciye gezegen yolculuğunu ve kaydedilmiş soru ilerlemesini açar. |

İsteğe bağlı örnek sınıf için `backend` klasöründe `python -m eval.prepare_classroom okul-ornek.sqlite` komutunu çalıştırın. Komut yeni bir veritabanında kayıtlı örneklerle matematik ve fen paketlerini üretir, kalite denetiminden geçirir ve örnek öğrencilerin ilerlemesini kaydeder. Var olan bir hedef dosyayı değiştirmez. Sunucuyu bu sınıfla açmak için `DB_PATH` değerini oluşturulan dosyanın mutlak yoluna ayarlayın. Öğretmen ekranındaki ders tarihleri matematik için 14 Aralık 2026 ve fen için 16 Aralık 2026’dır.

## Gönderim kaydı

Sunucu onaylı paketi ve alıcıyı denetler. Veliye gönder düğmesi yerel bir simülasyon kaydı oluşturur. Telefon ve SMS hizmeti gerekmez. Öğretmen aynı paket ve öğrenci için yeniden gönderirse önceki kaydın saati ve metni gösterilir. Gönderim geçmişi yalnız öğretmen oturumuyla açılır.
