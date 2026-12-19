# Jüri soru-cevap

## Öğretmen not yazmazsa ne olur?

Yetiş haftalık plandaki konuyu kullanır ve paketi **Tahmini konu** olarak
işaretler. Öğretmen içeriği görüp onayladıktan sonra öğrenci erişimi açılır.
[Not ve onay akışı](PROJE.md) · [Paket hazırlama](../backend/app/services/packages.py)

## Yapay zekâ yanlış üretirse?

Kalite kapısı cevabı, kazanıma uyumu, erişim engelini, dil yükünü ve renk ya da
görsel bağımlılığını denetler. Öğretmen bulguyu kaynak ifadeyle birlikte görür,
paketi düzenler ve onay kararını verir. [Beş kalite kontrolü](PROJE.md#103-kalite-kapısı-beş-kontrol)

## Öğrencinin evinde internet yoksa?

Öğretmen telafi paketini A4 olarak paylaşabilir. Öğrenci basılı özeti ve soruları
evde okuyabilir, okulda cihaz varsa aynı telafiyi ekrandan açabilir. Veli için
dersi ve telafi seçeneğini açıklayan mesajın önizlemesi hazırlanır.
[A4 sayfası](../frontend/src/pages/PrintA4.tsx) · [Veli önizlemesi](../frontend/src/pages/ParentMessage.tsx)

## Kişisel veriler nasıl korunuyor?

Demo öğrenci ve okul kayıtları sentetik. Yapay zekâ çağrısının girdisi ders notu,
sınıf düzeyi, ders ve kazanım listesidir. Devamsızlığın nedeni sorulmaz veya
saklanmaz. [Proje veri kuralları](../AGENTS.md#7-değişmez-kurallar)

## MEBİ'den farkı ne?

MEBİ öğrencinin ders içeriğine ulaşmasını ve kendi çalışmasını planlamasını
destekler. Yetiş, yoklama ve ders programıyla kaçırılan ders saatini bulur ve
öğretmen onaylı telafiyi ekran ya da kâğıt üzerinden sunar.
[MEBİ'nin kapsamı](https://www.meb.gov.tr/mebi-yenilenen-yuzu-ve-yapay-zeka-destekli-ozellikleriyle-yayinda/haber/42599/tr)
· [Yetiş'in demo akışı](demo-script.md)

## KANKA zaten çalışma planı çıkarıyor. Yetiş'in farkı ne?

KANKA, öğrencinin bildirdiği derslere, uygun saatlere ve hedefe göre kişisel bir
çalışma planı oluşturabiliyor. Yetiş, yoklama kaydından kaçırılan dersi bulup o
derse özgü paketi kalite denetimine ve öğretmen onayına sunuyor. İki ürün,
öğrencinin öğrenme sürecindeki farklı adımları destekliyor.
[MEB’in 20 Kasım 2026 duyurusu](https://www.meb.gov.tr/mebi-yenilenen-yuzu-ve-yapay-zeka-destekli-ozellikleriyle-yayinda/haber/42599/tr)

## MEB'in EKİP programı zaten var. Yetiş ne ekliyor?

EKİP, erken okul terki risklerinin saptanmasına ve öğrencinin eğitimde kalmasına
odaklanıyor. Yetiş kaçırılan dersin içeriğini telafiye taşıyor ve demo panosunda
rehberlik uyarısı gösteriyor. [MEB EKİP tanıtımı](https://ogm.meb.gov.tr/www/egitime-katilim-ve-devamsizligi-izleme-projesi-ekip/icerik/2444)
· [Demo pano kaydı](contracts/dashboard_2026-12-15.json)

## Ders paketleri çoğalınca sistem nasıl ölçeklenir?

Paket ders saati ve tarih için üretilir. Yetiş mevcut paketi yeniden kullanabilir,
böylece aynı dersi kaçıran her öğrenci için ayrı bir üretim gerekmez.
[Paket yaşam döngüsü](../backend/app/services/packages.py)

## Öğrenme kazancını ölçtünüz mü?

Şu anki ölçüm planı kazanım eşleştirmesi ve kalite kapısını değerlendirir.
Öğrenme kazancını okulda yürütülecek bir dönemlik pilotla ölçmeyi hedefliyoruz.
[Ölçüm ve pilot tasarımı](PROJE.md)

## Paket gerçek dersin yerini tutar mı?

Kısa paket öğrencinin örneği görüp bir sonraki derse hazırlanmasına yardım eder.
Daha fazla destek gerektiğinde okulda öğretmenle telafi ve rehberlik, tasarlanan
destek akışının adımlarıdır. [Telafi merdiveni](PROJE.md)

## Öğrencinin telefonu da yoksa?

Öğretmen onaylı A4 paketi okulda elden verebilir. Uzun süre sonra dönen bir
öğrencinin konularını öğretmenle sıralı çalışması için dönüş planı yol haritasında
yer alıyor. [A4 sayfası](../frontend/src/pages/PrintA4.tsx) · [Dönüş planı](PROJE.md)

## Gerçek öğrenci verisiyle denediniz mi?

Bu demo sentetik öğrenci ve okul kayıtlarıyla çalışır. Gerçek kayıtlarla pilot
için okul, ilgili eğitim birimleri ve velilerle gerekli izinler planlanır.
[Veri hazırlama ve pilot](PROJE.md)

## EBA videolarını neden sayfaya gömmediniz?

EBA ve MEBİ içeriklerine doğrulanmış katalog bağlantılarıyla yönlendiriyoruz.
PhET için tasarımda katalogda doğrulanmış gömme adresi ve kaynak atfı kullanılıyor.
[İçerik bağlantısı ve gömme kuralları](../AGENTS.md#7-değişmez-kurallar)

## Yapay zekâ ürünün hangi bölümlerinde kullanılıyor?

Yoklama ile ders programını kurallar eşleştirir. Yapay zekâ öğretmen notunu
kazanıma bağlar, telafi içeriğini hazırlar ve kalite kontrollerinin bir bölümüne
katılır. [Yapay zekâ görevleri ve kalite kapısı](PROJE.md#10-yapay-zekâ-bileşenleri-ve-kalite-kapısı)

## Doğruluk ve hata yakalama oranınız ne?

Kazanım eşleştirme doğruluğu **[ölçüm sonrası]**, kalite kapısının hata yakalama
oranı **[ölçüm sonrası]**, temiz paketlerde yanlış alarm oranı **[ölçüm sonrası]**.
Güven aralığı **[ölçüm sonrası]**. Jüriye aktarılacak sayılar ölçüm çalıştırıcısının
`backend/eval/results.json` çıktısından alınacak. [Ölçüm tasarımı](PROJE.md#13-test-ve-ölçüm-planı)
