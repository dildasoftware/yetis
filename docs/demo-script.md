# Yetiş · 90 saniyelik demo

Dilara ekranı yönetir, İlayda **Anlatım** sütununu okur. Bu akış, proje
belgesindeki çekirdek matematik senaryosuna dayanır. [Demo senaryosu ve roller](PROJE.md)

Anlatım, Windows Türkçe sesi Microsoft Tolga ile normal hızda okundu ve
üretilen sesin süresi **57,4 saniye** ölçüldü. 90 saniyelik akışta ekrandaki
işlemler, geçişler ve duraklamalar için **32,6 saniye** pay kalıyor.

## Sahneye çıkmadan önce

- Yerel örnek verili oturumu aç. **Demo modu** rozetini göster ve baştan
  oynatmak için başlangıç sayfasını yenile. Notu ve özet düzeltmesini hızlıca
  kopyalayabileceğin bir yerde hazır tut. [Kurulum](../README.md#hızlı-başlangıç)
- Not metni **“3 ile bölünebilme, rakamları toplama yöntemi, market fişi örneği.”**
  Özetin renge bağlı ilk cümlesini **“Bir sayının rakamlarını topla.”** olarak
  değiştir. [Not örneği](contracts/note_request.json) · [Düzeltilmiş paket](contracts/package_pass_v2.json)

## Sahne akışı

| Zaman | Ekranda | Anlatım |
| --- | --- | --- |
| 00–09 sn | Başlangıçta **Demo modu** rozetini göster. **Öğretmen olarak başla** ile Bugün ekranına geç. | Bu, Yetiş’in demo senaryosu. Altıncı sınıftaki öğrenciler, kaçırdıkları matematik dersini buradan telafi ediyor. |
| 09–22 sn | Matematik dersine hazır notu yapıştır. **Paket hazırla** ile incelemeye geç. | Öğretmen ders için bir cümle yazıyor. Yetiş notu bölünebilme kazanımıyla eşleştirip kısa bir özet ve üç soru hazırlıyor. |
| 22–39 sn | Yanlış anahtar ve renk bulgusunu göster. Renk bulgusundaki **Öneriyi uygula** ile düzenleyiciyi aç. İlk cümleyi değiştir ve ilk sorunun anahtarı olarak **315** seç. | Kalite kapısı iki sorun buldu. İki yüz on dört üçe bölünmüyor. Özet de rakamları yalnız renkle tarif ediyor. Öğretmen iki bulguyu inceleyip paketi düzeltiyor. |
| 39–49 sn | **Kaydet ve yeniden denetle** düğmesine bas. **Uygun** durumunu gördüğünde **Onayla**. | Düzeltilen paket yeniden denetleniyor. Öğretmen onay verince öğrenci paketi açabiliyor. |
| 49–60 sn | Veli mesajı önizlemesine bak. **A4 yazdır** ile baskı sayfasını göster. **Geri dön** ile inceleme ekranına gel. | Velinin göreceği mesaj burada. İnternete erişimi olmayan öğrenci için aynı telafinin siyah beyaz baskı seçeneği var. |
| 60–74 sn | **Öğrenci gözüyle önizle** ile paketi aç. **Başla**, ardından özetin sonuna kadar **Sonraki adım** ve **Şimdi ben deneyeyim**. İlk soruda **214**’ü, ipucunun ardından **315**’i seç. | Öğrenci ilk denemede yanılınca bir ipucu görüyor. Rakamları toplayıp doğru cevabı buluyor. |
| 74–85 sn | Öğretmen rolüne dön. **Kim yetişti?** panosunda takılınan soruyu ve Elif’in rehberlik uyarısını göster. | Panodaki örnek kayıtlarda kimin yetiştiği ve kimin takıldığı görünüyor. Elif için yüz yüze görüşme öneriliyor. |
| 85–90 sn | **Ölçüm** ekranına geç. Rapor hazır olana kadar sunumda `[ölçüm sonrası]` alanını kullan. | Doğruluk sonuçlarını ölçüm tamamlanınca paylaşacağız. |

Bulgular örnek inceleme paketinden, pano durumları ise sabit demo kaydından
gelir. Pano kaydı, sahnede verilen cevaptan bağımsızdır. [İnceleme paketi](contracts/package_review_v1.json) · [Pano örneği](contracts/dashboard_2026-12-15.json)

## B planı

Canlı bağlantı kesilirse veya denetim gecikirse önceden açılmış yerel **Demo modu**
sekmesine geç. Jüriye kayıtlı örneklerle devam ettiğini söyle ve müdahale
gereken adımdan akışı sürdür. Yerel ekran da açılamazsa mevcut [inceleme](ekran/T-17/inceleme-1440.png),
[onay](ekran/T-17/onaylandi-1440.png), [A4](ekran/T-19/a4-gri.png) ve
[pano](ekran/T-22/pano-1440.png) görüntülerini sırayla göster. [Riskler ve B planları](PROJE.md#20-riskler-ve-b-planları)

Ölçüm sonuçları için kaynak `backend/eval/results.json` olacak. Sonuçlar
hazır olana kadar doğruluk ve güven aralığı `[ölçüm sonrası]` olarak kalır.
