# Öğretmen oturumu ve veli mesajı

Yerel sınıfta öğretmen bir ders notu yazar, paketi inceler ve onaylar. Onaylanan paketin inceleme ekranında **Veli mesajı kaydı** bölümü açılır. Öğretmen ilk yerel kullanımda kendi PIN’ini belirler. Oturum açtıktan sonra derste bulunmayan öğrenciyi seçer, ekrandaki metni okur ve **Onayla ve gönderim kaydı oluştur** düğmesine basar. Veli sayfası ve öğrenci oyunu bu düğmeyi içermez.

## Sağlayıcı ayarları

| Ortam değişkeni | Davranış |
|---|---|
| `AUTH_PROVIDER=demo` | Öğretmen PIN’iyle giriş. Oturum bir saat sürer. Çıkış çerezi ve sunucu oturumunu geçersiz kılar. |
| `DEMO_TEACHER_PIN` | İsteğe bağlı sunucu sırrı. Tanımlıysa yerel PIN kurulumu kapanır. Tanımsızsa ilk PIN kurulumu yalnız demo modunda, doğrudan loopback adresinde yapılabilir. |
| `SMS_PROVIDER=mock` | Varsayılan. Onaylanan metni, paket ve sentetik öğrenci kimliğiyle SQLite’a kaydeder. Dış bağlantı kurmaz. |
| `SMS_PROVIDER=http` | REST adaptörünün iskeleti. Etkinleştirmek tek başına gönderim başlatmaz. Kayıt isteği 503 döndürür. |
| `SMS_API_KEY`, `SMS_SENDER_ID` | HTTP adaptörüne sunucuda verilen ayarlar. Değerleri kaynak koduna ve frontend ortamına koymayın. |
| `SMS_RECIPIENTS` | İsteğe bağlı, sunucu sır deposundan sağlanan öğrenci kimliği → alıcı adresi JSON eşlemesi. Mock boş eşlemeyle çalışır. Telefon gönderim kaydına yazılmaz. |
| `SMS_RATE_PER_MIN` | Sınıf için 60 saniyede yeni gönderim kaydı sınırı. Varsayılan 5. |
| `FEATURE_JOURNEY=1` | Öğrenciye gezegen yolculuğunu ve kaydedilmiş soru ilerlemesini açar. |

İsteğe bağlı örnek sınıf için `backend` klasöründe `python -m eval.prepare_classroom okul-ornek.sqlite` komutunu çalıştırın. Komut yeni bir veritabanında kayıtlı örneklerle matematik ve fen paketlerini üretir, kalite denetiminden geçirir ve örnek öğrencilerin ilerlemesini kaydeder. Var olan bir hedef dosyayı değiştirmez. Sunucuyu bu sınıfla açmak için `DB_PATH` değerini oluşturulan dosyanın mutlak yoluna ayarlayın. Öğretmen ekranındaki ders tarihleri matematik için 14 Aralık 2026 ve fen için 16 Aralık 2026’dır.

## Gönderim kaydı

Sunucu, öğretmen oturumunu, paketin onayını ve alıcının ilgili derste bulunmadığını denetler. Mesaj gövdesini ve hedef telefonu tarayıcıdan kabul etmez. Metni ders verileriyle oluşturur, uzunluk ve yasak sözcük denetimlerini uygular. Aynı öğrenci ve paket için yeniden tıklama önceki kaydı döndürür. İşlem sürerken bağlantı kesilirse belirsiz sonuç `pending` olarak kalır. Yeni bir HTTP adaptöründe böyle bir kayıt sağlayıcı teslim raporuyla uzlaştırılmalıdır.

`SmsSender.send(to, text)` ve `AuthProvider` sunucudaki iki sağlayıcı sözleşmesidir. Gerçek okul hesabına geçişte sınıf ve veli-öğrenci yetkilendirmesi bütün ders API’lerine uygulanmalıdır. Mevcut öğretmen oturumu SMS işlemini korur. Diğer demo rolleri gezinme amaçlıdır.
