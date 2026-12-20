# Yetiş: Proje ve Mühendislik Dokümantasyonu (v1.1, 18 Aralık 2026 gece)

Bu dosya PDF belgesinin Markdown sürümüdür; yapay zekâ araçları için. Ekler repodaki dosyaların kendisidir.

## 0. Bu belge nasıl okunur

Bu belge Yetiş projesinin tek doğru kaynağıdır. Hem ekip üyeleri hem de kullanılan bütün yapay zekâ araçları (Claude, Codex, Antigravity ve diğerleri) için yazılmıştır. Bir yapay zekâ aracına görev verirken bu belgenin ilgili bölümü, repo kökündeki `AGENTS.md` ve GitHub issue metni birlikte verilir.

> Kural: Belgede yazmayan bir şey uydurulmaz. Belirsiz bir nokta varsa issue'ya yorum yazılır ve Dilara'ya ya da İlayda'ya sorulur.

**Kimlik numaraları.** Belgede geçen kısaltmalar issue, dal ve PR adlarında aynen kullanılır:

| Kısaltma | Anlamı | Örnek |
|---|---|---|
| US-xx | Kullanıcı hikâyesi | US-03 kazanım eşleştirme |
| F-xx | Özellik | F05 kalite kapısı |
| T-xx | Görev (GitHub issue) | T-09 kazanım eşleştirme servisi |
| P0 / P1 / P2 | Öncelik: MVP / hedef / ek | P0 = demo için şart |
| CR-xx | Yarışmada gelen değişiklik isteği | CR-01 |

**Sözlük.**

- **Telafi paketi:** Kaçırılan bir ders saati için sade özet, 3 çoktan seçmeli soru, her soru için ipucu ve adım adım çözüm.
- **Kalite kapısı:** Paket öğrenciye gitmeden çalışan 5 kontrol. Sonuç: Uygun (PASS), İncele (REVIEW) ya da Reddedildi (REJECT).
- **Demo modu:** Yapay zekâ çağrısı yapmadan, kayıtlı yanıtlarla uçtan uca çalışma. İnternetsiz sunum güvencesi.
- **Kazanım:** Öğretim programındaki öğrenme çıktısı. Demo listesi Maarif programından aynen alınır.
- **Entegrasyon kapısı:** Dilara'nın `main` dalını kendi bilgisayarında kurup test ettiği sabit saat.

- **Dönüş planı:** Uzun ya da blok devamsızlıktan (ör. mevsimlik tarım işçiliği, uzun hastalık) dönen öğrenci için kaçırılan kazanımların programdaki sırasıyla listesi; ilk 5 kazanım için paket, kalanı okulda öğretmenle.
- **Telafi merdiveni:** Paket → okulda 15 dakikalık telafi → rehberlik. Paket yetmeyen çocuk bir üst basamağa çıkar; karar kuraldır.
- **Eklenti (F26 ve sonrası):** P0'dan sonra, `FEATURE_*` bayrağının arkasında eklenen özellik. Plan bölüm 22'de, ileride yapılacaklar bölüm 23'te.

**Sürüm notu v1.1 (18 Aralık gece).** Demo sınıfı 6/A (karar ve gerekçesi bölüm 4.1). Demo konusu MAT.6.1.2 (bölünebilme) ve FB.6.6.1 (elektriğin iletimi). Kazanımlar Maarif programından betik + insan kontrolüyle alınır (bölüm 8.3). Gerçek öğrenci verisi sorusu bölüm 8.4'te. EBA, MEBİ, PhET ve video entegrasyonu adım adım yazıldı (bölüm 11). Telafi merdiveni eklendi (bölüm 4.2). Eklentiler öncelik ve iş yüküne göre sıralandı, görevleri açıldı (bölüm 15 ve 22). Yol haritası ayrıldı (bölüm 23).

**Belgenin yanındaki dosyalar** (repo kökünde): `AGENTS.md`, `CLAUDE.md`, `.claude/skills/`, `.github/` şablonları, `docs/gorev-kartlari.md`, `docs/prompts/`. Hepsinin tam metni Ekler bölümündedir.

## 1. Yönetici özeti

**Problem.** Devamsızlık yapan öğrenci kaçırdığı dersi telafi edemeden sınıfa dönüyor ve bir sonraki dersi de anlamıyor. Türkiye'de 15 yaşındaki öğrencilerin %52,6'sı son iki haftada en az bir tam gün okula gitmemiş; OECD ortalaması %22 (ERG Eğitim İzleme Raporu 2026). e-Okul devamsızlığı kaydediyor, MEBİ ve EBA içerik sunuyor; ama öğrenciye "bugün şunu kaçırdın, işte telafin" diyen bir sistem yok. En çok devamsızlık yapan çocuk çoğu zaman evinde internet ya da cihaz olmayan çocuk: mevsimlik tarım işçisi ailelerin okula geç başlayan ve erken ayrılan çocukları, hastalık ya da kaza nedeniyle uzun süre okula gelemeyen çocuklar.

**Çözüm.** Yetiş, devamsızlık kaydından sonra kaçırılan her ders saati için kısa bir telafi paketi üretir. Haftalarca okuldan uzak kalan çocuk için kaçırdığı kazanımları sıraya koyan bir dönüş planı çıkarır. Öğretmenin tek cümlelik notunu yapay zekâ kazanıma bağlar ve çocuğun öğretmensiz okuyacağı sade bir özete ve kontrol sorularına çevirir. Paket kalite kapısından ve öğretmen onayından geçer; uygulama, okulda çevrimdışı kullanım, yazdırılabilir A4 ve veli mesajıyla her çocuğa ulaşır. Öğretmen kimin yetiştiğini tek ekranda görür.

**Neden kazanır.** Problem büyük ve ölçülü; çözüm MEB'in var olan iki sistemi arasındaki boşluğu kapatıyor; yapay zekâ gerçek bir iş yapıyor ve yaptığı iş denetleniyor; eşitlik tasarımın merkezinde (internetsiz ve kâğıt kanalları); doğruluğu sayıyla gösteriyoruz.

**Teslim.** Canlı çalışan web uygulaması (öğretmen, öğrenci, A4, veli önizlemesi, pano), demo modu, ölçüm ekranı, GitHub reposu, sunum.

## 2. Problem ve kanıt

| Gösterge | Değer | Kaynak |
|---|---|---|
| Son iki haftada en az bir tam gün okula gitmeyen 15 yaş öğrencisi (PISA 2025) | Türkiye %52,6, OECD %22 | ERG Eğitim İzleme Raporu 2026 |
| Aynı oran önceki PISA döngülerinde | 2018 ve 2022'de de %50'nin üzerinde | ERG 2026 |
| Meslek liselerinde 20 gün ve üzeri devamsızlık | Bir yılda %40,6'dan %49,8'e | ERG 2026 |
| 10 kaçırılan matematik dersinin etkisi (ABD) | Test puanında 0,07, ders notunda 0,19 standart sapma düşüş | Liu, Lee, Gershenson (2021) |
| Veliye otomatik SMS (22 okul, ABD) | Dersten kalma %38 azaldı, derse devam %17 arttı | Bergman ve Chan |
| Telefonla verilen hazır video dersler | Ek öğrenme getirmedi; etkileşimli öğretim getirdi | J-PAL derlemesi, 2026 |
| Mevsimlik tarım işçisi çocukları | Okullar açıldıktan en az bir ay sonra dönebiliyor, ders yılı bitmeden ayrılıyor. 6 ilde 115 ilköğretim okulunda: okulu erken bırakma ortalama 38,5 gün, geç başlama ortalama 32,6 gün | Eğitim-Sen araştırması 2007 (bianet) |
| Mevsimlik tarım dönemi | Mart ayında başlayıp kasıma kadar sürebiliyor | Uzundere, YÖK tezi (fındık örneği) |
| Mevsimlik işçi çocuklarına telafi | Kesintili öğrenim birikimli öğrenmeyi engelliyor; telafi çabaları yetersiz bulunmuş | Uysal vd. 2016, TÜBİTAK 112K601 verisi |
| Hastalık ve kaza | MEB'in evde eğitim hizmeti, sağlık sorunu nedeniyle en az 12 hafta okula devam edemeyeceği belgelenen öğrenciler içindir; daha kısa süren hastalık ve kaza devamsızlıkları bu hizmetin dışında kalır | MEB, evde ve hastanede eğitim (2024) |
| Velinin devamsızlık algısı (ABD) | Çok devamsız öğrencinin velisi devamsızlığı yarı yarıya düşük tahmin ediyor (9,6'ya karşı gerçek 17,8 gün); kişiye özel bilgi kronik devamsızlığı en az %10 azalttı | Rogers ve Feller 2018, Nature Human Behaviour |
| Birebir destek ne zaman daha etkili | Ders saatleri içinde yapılan programlar okul sonrasındakilerden daha etkili olma eğiliminde; öğretmenle yapılan destek öğretmen olmayan ve veliyle yapılandan güçlü | Nickow, Oreopoulos, Quan (NBER) |

**Kimler devamsızlık yapıyor?** Türkiye'deki nitel çalışmalar nedenleri bireysel, aile, öğretmen ve okul kaynaklı olarak grupluyor; ekonomik zorluklar ve okul olanaklarının yetersizliği öne çıkıyor. Yetiş üç devamsızlık biçimini hedefler:

| Biçim | Tipik örnek | Yetiş'in cevabı |
|---|---|---|
| Kısa devamsızlık (1–4 gün) | Hastalık, aile işi | Ders saati başına telafi paketi (P0) |
| Uzun ya da blok devamsızlık (haftalar) | Mevsimlik tarım işçiliği, uzun hastalık, kaza | Dönüş planı: kaçırılan kazanımlar sırayla (F14, P1) |
| Geç başlama ya da erken ayrılma | Mevsimlik tarım işçisi ailesiyle göç eden çocuk | Öğretmenin tarih aralığıyla girişi (F27, P1) ve dönüş planı |

Yetiş devamsızlığın **nedenini** kaydetmez (hassas veri). Tasarım nedene değil, devamsızlığın **biçimine** göre çalışır. Bu çocuklar için internete dayalı bir telafi yetmez; bu yüzden A4, okulda çevrimdışı kullanım ve okulda telafi basamağı vardır.

**Zincir.** Devamsızlık → kaçırılan konu → sonraki derste anlamama → derse yabancılaşma → daha çok devamsızlık. Yetiş bu zinciri ikinci halkada kırmayı hedefler.

## 3. Mevcut çözümler ve boşluk

| Sistem | Ne yapıyor | Eksik kalan |
|---|---|---|
| e-Okul VBS | Devamsızlığı kaydeder; veli ve öğrenci görebilir | Kaçırılan dersin konusunu ve telafisini göstermez |
| MEB Eğitime Katılım ve Devamsızlığı İzleme Programı (EKİP) | MEB, Aile ve Sosyal Hizmetler Bakanlığı ve UNICEF iş birliğiyle eğitimden kopma riskini izler; 15 ilde 75 pilot okul; 2027 Yıllık Programı'nda temel eğitimde sürdürülecek | Riski izler ve önlemeye çalışır; haberlerde kaçırılan dersin içeriğini öğrenciye ulaştıran bir bileşen görünmüyor. **Yetiş EKİP'in rakibi değil tamamlayıcısıdır** |
| MEB toplu telafi programları | Salgın ve deprem sonrası toplu telafi; destekleme ve yetiştirme kursları; Maarif sitesinde sınıf başına telafi programı belgeleri (ör. 5. sınıf matematik) | Toplu ve takvimli; tek tek öğrencinin kaçırdığı ders saatine göre değil. Bu belgelerdeki ön öğrenme bilgisini dönüş planında kullanırız (bölüm 8.3) |
| MEBİ ve KANKA | Kazanım bazlı içerik, zorlanılan konulara göre haftalık plan, içerik indirme | Devamsızlıktan tetiklenmez; öğrenci neyi kaçırdığını kendisi bulmalı |
| EBA | Öğretmen öğrenciye içerik gönderebilir | Her devamsız öğrenci için elle yapılmalı; giriş gerekir |
| Evde ve hastanede eğitim | Uzun süreli hasta öğrenciye öğretmen | Yalnız en az 12 hafta okula gidemeyecek öğrenciler |
| Google Classroom | Öğrenci eksik ödevlerini görür; öğretmen materyal yükler | Yoklamaya bağlı değil; öğretmen her şeyi yüklemeli; internet ister |
| StandUp (yurt dışı) | Öğretmen notundan yapay zekâ özeti ve quiz | İnternet ve tarayıcı varsayar; resmî yoklamaya ve Türk müfredatına bağlı değil |
| ClassCatch AI (yurt dışı) | Öğretmen materyalinden çocuk diline uygun animasyonlu özet | Aynı sınırlar |
| Edpuzzle, Nearpod (yurt dışı) | Öğretmen devamsız öğrenciye video ya da kendi hızında ilerlenen ders atar | Öğretmen her seferinde elle seçer; yoklamaya bağlı değil; internet ister |
| Kolibri (Learning Equality) | İnternetsiz çalışan açık kaynak öğrenme platformu; veriler okul sunucusuna eşitlenir | Devamsızlıktan tetiklenmez; Türk müfredatına bağlı değil. İleride Yetiş paketlerini bu tür bir platforma içerik olarak aktarmak düşünülebilir (bölüm 23) |

**Boşluk üç noktada:** (1) telafi resmî yoklamadan kendiliğinden tetiklenmiyor; (2) mevcut yapay zekâ araçları internet ve cihaz varsayıyor; (3) hiçbiri Türkiye'nin müfredatına ve MEB içeriklerine bağlı değil, hiçbiri ürettiği içeriği denetlemiyor.

## 4. Ürün tanımı

**Amaç.** Devamsızlık kaydı düştüğünde kaçırılan her ders saati için kısa, doğruluğu denetlenmiş bir telafi paketi üretmek ve her çocuğa ulaştırmak; öğretmene kimin yetiştiğini göstermek.

| Kim | Rolü | Ne kazanır |
|---|---|---|
| Ortaokul öğrencisi (demoda 6. sınıf) | Faydalanan | Kaçırdığı dersi 5–10 dakikada öğrenip derse hazır döner |
| Ders öğretmeni | Ana kullanıcı | Tek cümle notla paket hazırlatır, kimin yetiştiğini görür |
| Veli | Bilgilendirilen | Çocuğunun neyi kaçırdığını portala girmeden öğrenir |
| Rehberlik servisi | Bilgilendirilen | Uzun ya da tekrarlayan devamsızlıkta uyarı alır |
| Okul ve MEB | Uzun vadeli ortak | Konu bazında hangi derslerin kaçırıldığını görür |

**Değer önerisi.** e-Okul devamsızlığı bilir, MEBİ ve EBA içerik sunar; Yetiş ikisini birleştirip kaçırılan dersi, internet olmasa da, denetlenmiş bir paket olarak çocuğa ulaştırır.

**Tema bağı (Eğitim Eşitliğinde Yapay Zekâ).** Eşitlik: paket internetsiz ve kâğıt üzerinde de ulaşır. Yapay zekâ: öğretmenin kısa notunu kazanıma bağlar, çocuğun okuyacağı özete ve sorulara çevirir. Güvenilirlik: yapay zekânın ürettiği her paket denetlenir; öğretmen onaylamadan çocuğa gitmez.

### 4.1 Kademe ve ders kararı: 6. sınıf, matematik + fen

**Karar.** Demo 6. sınıfta yapılır. Matematik çekirdek demodur (P0); fen ve PhET simülasyonu eklenti olarak gelir (P1). Kod sınıf düzeyinden bağımsız yazılır; başka sınıf eklemek yalnız veri işidir.

| Gerekçe | Açıklama |
|---|---|
| Güncel ve gerçek kazanım | Maarif programı 2026-2027'de temel eğitimde 1, 2, 3, 5, 6 ve 7. sınıflarda uygulanıyor, 8. sınıfta değil. 6. sınıfta gerçek ve güncel kazanım kodlarıyla (MAT.6..., FB.6...) çalışırız |
| Hedef çocuklar bu kademede | Mevsimlik tarım işçisi çocuklarının eğitim sorunlarını inceleyen çalışmalar temel eğitim çağına odaklanıyor (Uysal vd. 2016; Eğitim-Sen 2007 ilköğretim okulları); EKİP de temel eğitime odaklanıyor |
| Matematik ve fen birlikte | 6. sınıf matematik tema 1 "Sayılar ve Nicelikler (1)" içindeki MAT.6.1.2 (bölünebilme kriterleri) cevabı kuralla (Python) doğrulanabilen sorular verir. Fen ünite 6 "Elektriğin İletimi ve Direnç" (FB.6.6.1: maddelerin elektriği iletme durumlarını gösteren deney) ve ünite 5 "Maddenin Ayırt Edici Özellikleri" (yoğunluk) deney gerektirir; laboratuvarı olmayan okul için PhET simülasyonu tam burada işe yarar |
| İlkokul neden değil | Öğretmensiz okunacak özet için okuma becerisi gerekir; ilkokulda temel beceri açığına MEB'in kendi programı (İYEP, 2. ve 3. sınıf) var |
| Lise neden şimdi değil | Lisede devamsızlık yaptırımı sert ve problem gerçek; ama bir günde tek kademeyi iyi göstermek, üç kademeyi yarım göstermekten güçlüdür. Kod sınıf düzeyinden bağımsız olduğu için lise ve ilkokul yalnız veri işidir (bölüm 23) |
| 8. sınıf neden değil | LGS baskısı telafiyi sınav hazırlığına çevirir ve 8. sınıfta Maarif programı bu yıl yok |

### 4.2 Telafi merdiveni: paket dersin yerini tutmaz

En sert eleştiri şudur: telafi paketi gerçek dersin yerini tutmaz ve sürekli devamsız çocuk paketi de bitiremez. Biz bunu kabul ederek tasarlarız. **Paket dersi tekrar etmez; çocuğu bir sonraki derse bağlayan köprüdür ve kimin bir insana ihtiyacı olduğunu gösterir.**

| Basamak | Kime | Ne olur | Karar kuralı |
|---|---|---|---|
| 1. Paket | Her devamsız öğrenci | Özet + 3 soru; uygulama, A4 ya da okul cihazı | Kaçırılan her ders saati (kısa devamsızlık) ya da dönüş planındaki ilk 5 kazanım |
| 2. Okulda 15 dakika | Paketi bitiremeyen ya da takılan | Öğretmenin "okulda telafi" listesine düşer; etüt, kulüp ya da destekleme ve yetiştirme kursu saatinde öğretmenle | 2 iş günü içinde başlamadı **ya da** herhangi bir soruda ipucuna rağmen yine yanlış (`stuck`) **ya da** dönüş planında 5'ten sonraki kazanımlar |
| 3. Rehberlik | Eşiği aşan | Paket yerine rehberlik uyarısı; yüz yüze görüşme | `GUIDANCE_THRESHOLD_DAYS` (demo 5 ders günü) |

Neden okulda: ders saatleri içinde yapılan birebir destek okul sonrasındakinden daha etkili olma eğiliminde ve öğretmenle yapılan destek en güçlüsü (bölüm 2). Evde desteği olmayan çocuk için ikinci basamak okuldadır. Merdivenin kendisi kuraldır; yapay zekâ kullanılmaz. Uygulaması: F28 (bölüm 22).

**Kapsam dışı (bu sürümde).** Gerçek e-Okul, EBA ve MEBİ bağlantısı (simüle edilir); gerçek öğrenci verisi; gerçek SMS gönderimi (yalnız önizleme); devamsızlık nedenini kaydetmek ya da tahmin etmek (hassas veri, hiç tutulmaz); not verme, sınav, disiplin.

## 5. Demo senaryosu ve kullanıcı hikâyeleri

**Demo senaryosu (tek doğru kaynak).** Kod, veri ve sunum bu senaryoya göre yazılır. Sentetik okul: "Demo Ortaokulu", sınıf 6/A, 30 hayali öğrenci.

1. Pazartesi 2. ders (Matematik): Ahmet, Zeynep, Mert ve Elif devamsız.
2. Ders bitince matematik öğretmeni tek cümle yazar: "3 ile bölünebilme, rakamları toplama yöntemi, market fişi örneği."
3. Sistem kazanımı bulur (MAT.6.1.2); özet ve 3 soru üretir. Kalite kapısı iki sorun yakalar: özette "kırmızıyla gösterilen rakamları toplayın" ifadesi ve yanlış bir cevap anahtarı (3 ile bölünmeyen 214 doğru diye işaretlenmiş). Paket "İncele" olarak öğretmene düşer.
4. Öğretmen iki satırı düzeltir; paket yeniden denetlenir, "Uygun" olur, onaylanır.
5. Velilere mesaj önizlemesi oluşur. Ahmet için A4 sayfa yazdırılır (evinde internet yok).
6. Salı sabahı: Zeynep paketi telefonda çözer. Ahmet okulda A4'ü okuyup okul bilgisayarında soruları çözer, 9 ile bölünebilme sorusunda ipucuna rağmen yine yanlış yapar ve adım adım çözümü görür. Mert paketi açmaz.
7. Öğretmen panelinde: "4 devamsız öğrenciden 2'si yetişti, 1'i takıldı (9 ile bölünebilme sorusu), 1'i başlamadı."
8. Elif 5 ders günüdür gelmiyor: sistem ona paket göndermeyi bırakır, rehberlik servisine "yüz yüze görüşme önerilir" uyarısı çıkar.

**Eklenti adımları (Dalga 1 bitince demoya eklenir; bölüm 22).**

9. Mert 2 iş günü paketi açmadı: telafi merdiveninde 2. basamağa çıkar, öğretmenin "Okulda telafi" listesine düşer (F28).
10. Veli mesajı önizlemesinde "bu ay 6 gün okula gelemedi" satırı ve kaçırılan konular görünür (F26).
11. Çarşamba fen dersi: Batuhan Y. devamsız; paketin "Daha fazla öğren" kartında Türkçe PhET devre simülasyonu açılır, altında atıf yazar (F30).
12. Ertesi matematik dersinin başında öğretmen "Isınma" ekranını tahtaya yansıtır: dünkü paketin 3 sorusu, bütün sınıfa 2 dakika (F29).
13. Öğretmen, mevsimlik işten 5 hafta sonra dönen bir öğrenci için tarih aralığı girer (F27); dönüş planı kaçırılan kazanımları programdaki sırayla listeler (F14, Dalga 2).

**Kullanıcı hikâyeleri ve kabul kriterleri.**

| ID | Hikâye | Kabul kriterleri |
|---|---|---|
| US-01 | Öğretmen olarak devamsız öğrencilerin hangi ders saatini kaçırdığını görmek istiyorum | Yoklama + programdan öğrenci × ders saati listesi; yapay zekâ çağrısı yok |
| US-02 | Öğretmen olarak ders sonunda tek cümle not yazmak istiyorum | 5–280 karakter; boşsa haftalık plan konusu ve "tahmini konu" etiketi |
| US-03 | Sistem notu doğru kazanıma bağlamalı | Kazanım yalnız listeden; gerekçe nottan aynen alıntı; uymuyorsa "eşleşme yok" |
| US-04 | Öğrenci olarak 5 dakikada okuyacağım sade özet istiyorum | En fazla 180 kelime; ortalama cümle ≤ 14 kelime |
| US-05 | Öğrenci olarak 3 soru ve takılınca ipucu istiyorum | Her soruda cevap anahtarı ve ipucu; ipucu cevabı söylemez; 3 yanlıştan sonra adım adım çözüm |
| US-06 | Sistem paketi çocuğa gitmeden denetlemeli | 5 kontrol; Uygun / İncele / Reddedildi; her bulgu paketten alıntı |
| US-07 | Öğretmen olarak paketi tek tıkla onaylamak ya da düzeltmek istiyorum | Düzeltilen paket yeniden denetlenir; onaysız paket öğrenciye görünmez |
| US-08 | Öğrenci olarak paketi telefonda ya da okul bilgisayarında açmak istiyorum | Mobil uyumlu; okul cihazında önceden indirilmiş paket internetsiz açılır |
| US-09 | Okul olarak interneti olmayan öğrenciye A4 vermek istiyorum | Tek A4; siyah-beyaz baskıda okunur; cevap anahtarı ayrı sayfada |
| US-10 | Veli olarak çocuğumun neyi kaçırdığını kısa mesajla öğrenmek istiyorum | Tek SMS uzunluğu; ders, konu ve telafinin nereden alınacağı; neden sorulmaz |
| US-11 | Öğretmen olarak kimin yetiştiğini tek ekranda görmek istiyorum | Durum: başlamadı / devam ediyor / yetişti / takıldı (+ soru) |
| US-12 | Rehberlik olarak uzun devamsızlıkta uyarı almak istiyorum | Eşik yapılandırılabilir (demo 5 ders günü); eşik aşılınca paket yerine uyarı |
| US-13 | Öğrenci olarak resmî bir videoya ya da simülasyona yönlendirilmek istiyorum | Katalogdan en fazla 2 bağlantı; katalogda yoksa gösterilmez |
| US-14 | Veli olarak çocuğumun toplam kaç gün gelmediğini ve hangi konuları kaçırdığını öğrenmek istiyorum (F26) | Sayı yoklamadan hesaplanır; en fazla 3 konu; suçlayıcı dil ve neden sorusu yok; en fazla 300 karakter |
| US-15 | Öğretmen olarak e-Okul olmadan devamsızı işaretlemek ve uzun devamsızlığı tarih aralığıyla girmek istiyorum (F27) | Ders saati ekranında tek tıkla işaretleme; tarih aralığı ders programına göre ders saatlerine açılır |
| US-16 | Öğretmen olarak paketi bitiremeyen çocuğu okulda telafi listesinde görmek istiyorum (F28) | Kural: 2 iş günü başlamadı ya da `stuck`; listede neden yazar (başlamadı / takıldı + soru) |
| US-17 | Öğretmen olarak ertesi dersin başında sınıfa 2 dakikalık ısınma soruları göstermek istiyorum (F29) | Onaylı paketin 3 sorusu, büyük yazı, tam ekran; yapay zekâ çağrısı yok |
| US-18 | Fen öğrencisi olarak laboratuvar olmadan deneyi simülasyonda yapmak istiyorum (F30) | Katalogdaki doğrulanmış PhET simülasyonu; atıf görünür; "internet gerekir" rozeti |
| US-19 | Uzun devamsızlıktan dönen öğrenci olarak neyi hangi sırayla telafi edeceğimi görmek istiyorum (F14) | Kaçırılan kazanımlar program sırasıyla; ilk 5'i paket, kalanı "okulda öğretmenle" |

## 6. Gereksinimler

### 6.1 Fonksiyonel gereksinimler ve öncelik

P0 olmadan demo olmaz. P1, bütün P0 işleri `main`'e girdikten sonra başlar. P2 yalnız vakit kalırsa yapılır ya da yol haritasında anlatılır.

| ID | Özellik | Ne yapar | Öncelik |
|---|---|---|---|
| F01 | Kaçırılan dersler | Yoklama ve programdan öğrenci × ders saati listesi | P0 |
| F02 | Öğretmen notu | Ders saatine tek cümle; boşsa haftalık plan | P0 |
| F03 | Kazanım eşleştirme | Not → listeden kazanım + alıntı | P0 |
| F04 | Paket üretimi | Özet, 3 soru, anahtar, ipucu, adımlar | P0 |
| F05 | Kalite kapısı | 5 kontrol ve karar kuralı | P0 |
| F06 | Öğretmen onayı | Onayla, düzelt, yeniden denetlet | P0 |
| F07 | Öğrenci ekranı | Paket, sorular, ipucu, ilerleme kaydı | P0 |
| F08 | A4 çıktı | Tek sayfa, siyah-beyaz uyumlu | P0 |
| F09 | Veli mesajı önizlemesi | Tek SMS uzunluğunda metin | P0 |
| F10 | Öğretmen paneli | Telafi durumları, takılınan soru | P0 |
| F11 | Rehberlik eşiği | Eşiği aşana paket yerine uyarı | P0 |
| F12 | Demo modu | Kayıtlı yanıtlarla internetsiz uçtan uca akış | P0 |
| F13 | İçerik kataloğu bağlantıları | EBA, MEBİ, PhET, resmî video | P1 |
| F14 | Dönüş planı | Uzun ya da blok devamsızlıkta kaçırılan kazanımlar program sırasıyla; ilk 5'i paket (Dalga 2) | P1 |
| F15 | Okulda çevrimdışı paket | PWA önbelleği | P1 |
| F16 | Sesli okuma | Tarayıcının Türkçe sesiyle özet | P1 |
| F17 | Okuma düzeyi | Sade ve çok sade iki sürüm | P1 |
| F18 | Ölçüm ekranı | Doğruluk sayıları ve güven aralıkları | P1 |
| F19–F25 | Sınıfın takıldığı soru, öğretmen ödevi denetimi, A4 QR, konu haritası, tahta fotoğrafı, haftalık veli özeti, ders arkadaşı | Vakit kalırsa | P2 |
| F26 | Veli mesajında devamsızlık bilgisi | Toplam devamsız gün + kaçırılan konular (Dalga 1) | P1 |
| F27 | Yoklama girişi | e-Okul olmadan ders saatinde işaretleme ve tarih aralığı (Dalga 1) | P1 |
| F28 | Telafi merdiveni | Okulda telafi listesi; kural (Dalga 1) | P1 |
| F29 | Derse dönüş ısınması | Onaylı paketin soruları bütün sınıfa (Dalga 1) | P1 |
| F30 | Fen paketi ve simülasyon | Fen demo dilimi + PhET kartı (Dalga 1) | P1 |

Eklentilerin sırası, iş yükü ve nasıl yapılacağı bölüm 22'dedir. F13 ile F30 birlikte yapılır.

### 6.2 Çekirdek demo ve kesme sırası

Plan kayarsa en az şu akış çalışmalı (çekirdek demo): F01 → F02 → F03 → F04 → F05 (kurallar + ANSWER) → F06 → F07 (basit) → F08 → F12.

Kesme sırası (önce kesilen ilk): F09 ayrı ekran yerine paket inceleme ekranında metin kutusu → F10 basit tablo → F11 sabit kural → OUTCOME konu kontrolü çalışmazsa UNKNOWN döner ve paket İncele olur. P0'ın geri kalanı kesilmez.

### 6.3 Kalite gereksinimleri

| Alan | Gereksinim | Nasıl doğrulanır |
|---|---|---|
| Performans | Canlı modda paket üretimi + denetim en fazla 30 sn (hedef 15 sn); demo modunda en fazla 2 sn; sayfa açılışı yerelde en fazla 2 sn | Duman testinde süre ölçülür |
| Güvenilirlik | Yapay zekâ hatasında anlamlı hata mesajı; sessiz demo verisine geçiş yok; demo modu internetsiz tam akış | Wi-Fi kapalı duman testi |
| Doğruluk | Kazanım eşleştirme ve kalite kapısı doğruluğu güven aralığıyla raporlanır | Ölçüm setleri |
| Gizlilik | Yapay zekâya kişisel veri gitmez; devamsızlık nedeni tutulmaz; tüm veri sentetik | Kod incelemesi, test |
| Güvenlik | API anahtarı yalnız `.env`; CORS yalnız yerel adres; loglarda içerik ve anahtar yok | PR kontrol listesi |
| Erişilebilirlik | Hedef WCAG 2.1 AA: kontrast, klavye, renk tek başına bilgi taşımaz, yazı büyütülebilir | Elle kontrol listesi |
| Okunabilirlik | Özet en fazla 180 kelime, ortalama cümle en fazla 14 kelime | LANGUAGE kontrolü |
| Bakım kolaylığı | Lint ve tip denetimi temiz; servisler HTTP'den bağımsız test edilir | CI |
| Taşınabilirlik | Windows, macOS, Linux; Python 3.12, Node 20 | Temiz kurulum testi |
| İzlenebilirlik | Her yapay zekâ çağrısı loglanır: görev, süre, sonuç kodu (içerik yok) | Log incelemesi |

## 7. Mimari

Sistem iki parçadan oluşur: tarayıcıda çalışan bir arayüz ve yapay zekâyı çağıran bir sunucu. Sunucudaki altı modül sırayla çalışır. Yapay zekâ yalnız kazanım eşleştirme, paket üretimi ve kalite kapısındaki konu kontrolü ile bağımsız çözümde kullanılır; geri kalan her şey kural ve sorgudur.

![Yetiş mimarisi: arayüz, sunucu modülleri, yapay zekâ ve veri](mimari.png)

**Mimari ilkeler.**

1. **Önce sözleşme:** API ve veri şemaları kod yazılmadan sabitlenir; arayüz ve sunucu aynı anda, bu sözleşmeye göre geliştirilir. Arayüz, sunucu hazır değilken `docs/contracts/` örnekleriyle çalışır.
2. **Önce kural, sonra yapay zekâ:** Bir iş kuralla yapılabiliyorsa yapay zekâ kullanılmaz.
3. **Yapay zekâ çıktısına güvenilmez:** Her yanıt şemaya göre doğrulanır; uymazsa bir kez yeniden istenir, yine uymazsa hata.
4. **Kişisel veri yapay zekâya gitmez.**
5. **Paket bir kez üretilir:** Aynı ders saatini kaçıran tüm öğrencilere aynı paket gider; tutarlılık ve limit tasarrufu.
6. **Demo her zaman çalışır:** `DEMO_MODE=1` ile kayıtlı yanıtlar; ekranda "Demo modu" rozeti.
7. **Basitlik:** Kuyruk, mikroservis, ayrı veritabanı sunucusu yok. Tek repo, iki uygulama.

**Hız tasarımı.** Kalite kapısının yapay zekâ kontrolleri (konu kontrolü ve bağımsız çözümler) birbirinden bağımsızdır ve aynı anda (`asyncio.gather`) çalıştırılır. Arayüz bekleme sırasında aşamaları gösterir: "Kazanım bulunuyor → Paket hazırlanıyor → Denetleniyor". Demo senaryosunun paketi önceden üretilip önbellekte tutulur.

### 7.1 Teknoloji yığını

| Katman | Seçim | Neden |
|---|---|---|
| Arayüz | React + TypeScript (strict) + Vite | Hızlı geliştirme, tip güvenliği |
| Stil | Tasarım oturumunda kesinleşir | Dilara'nın tasarım kararları |
| Sunucu | Python 3.12 + FastAPI + Pydantic v2 | Yapay zekâ çıktısını şemayla doğrulamak kolay; otomatik API belgesi |
| Veri | Başlangıç verisi JSON, çalışma anı durumu SQLite | Kurulum gerektirmez, tek dosya |
| Yapay zekâ | Sağlayıcıdan bağımsız arayüz; sağlayıcı ve model ortam değişkeninden | Anahtara göre sağlayıcı değişebilir |
| A4 | Tarayıcı yazdırma stili (`@media print`) | Ek kütüphane yok |
| Çevrimdışı (P1) | PWA önbelleği | Paket okul cihazında internetsiz açılır |
| Sesli okuma (P1) | Web Speech API | Ek servis yok; Türkçe ses tarayıcıya bağlı |
| Test | pytest, Vitest | Her PR'da CI |
| Yayın (canlı) | Tek servis: FastAPI derlenmiş arayüzü de sunar; Docker ile Render'da (bölüm 16.4) | Tek adres, CORS yok, tek ortam değişkeni seti |

### 7.2 Repo yapısı

```
yetis/
├── README.md  AGENTS.md  CLAUDE.md  .env.example  .gitignore
├── Dockerfile             arayüzü derler + sunucuyu çalıştırır (canlı yayın, T-40)
├── .claude/skills/        yetis-gorev, yetis-istem, yetis-veri
├── .github/               ISSUE_TEMPLATE/, pull_request_template.md, CODEOWNERS, workflows/ci.yml
├── docs/
│   ├── Yetis-Proje-Dokumantasyonu.pdf   PROJE.md
│   ├── contracts/         örnek JSON istek ve yanıtları
│   ├── prompts/           ürün istem taslakları
│   ├── decisions/         ADR-001.md ...
│   ├── gorev-kartlari.md  demo-script.md  content-curation.md
├── backend/
│   ├── app/
│   │   ├── main.py  config.py  db.py
│   │   ├── schemas/       Pydantic modelleri
│   │   ├── routers/       attendance, notes, packages, student, dashboard, eval
│   │   ├── services/      attendance, matching, generator, distribution,
│   │   │                  progress, guidance, quality/ (rules, answer_check,
│   │   │                  readability, topic_check, gate)
│   │   │                  eklentiler: ladder, warmup, return_plan
│   │   └── ai/            provider.py, live_provider.py, demo_provider.py, prompts/
│   ├── data/seed/         class_6a, timetable, attendance, weekly_plan,
│   │                      outcomes, content_catalog (.json)
│   ├── data/sources/      resmî program PDF'i (repoya girmez) + README
│   ├── tools/             extract_outcomes.py
│   ├── data/fixtures/     demo modu kayıtlı yanıtları
│   ├── eval/              data/, run_eval.py, README.md
│   ├── tests/
│   └── requirements.txt
└── frontend/src/
    ├── api/               client.ts, types.ts
    ├── pages/             TeacherToday, PackageReview, Dashboard,
    │                      StudentPackages, StudentPackage, PrintA4, ParentMessage, Eval, Warmup
    ├── components/
    └── lib/strings.ts     tüm Türkçe arayüz metinleri
```

### 7.3 Temiz kod kuralları

- Kod, değişken ve dosya adları İngilizce; arayüz metinleri Türkçe ve yalnız `strings.ts` içinde.
- Bir fonksiyon tek iş yapar; yaklaşık 40 satırı geçiyorsa bölünür.
- Router ince; iş mantığı `services/` içinde; servisler HTTP bilmeden test edilir.
- Sihirli sayı yok: eşikler `config.py` içinde adlandırılmış sabit.
- Tip ipuçları zorunlu; `ruff check`, `ruff format`, ESLint, Prettier temiz.
- API tipleri arayüzde yalnız `api/types.ts`'ten alınır.
- Yorum "neden"i anlatır. Ölü kod ve yorum satırına alınmış kod commit edilmez.
- Yeni bağımlılık PR'da gerekçelendirilir; aynı işi yapan ikinci kütüphane eklenmez.


## 8. Veri: nereden gelir, nasıl hazırlanır

Yetiş beş tür veriyle çalışır. Hiçbiri gerçek öğrenci verisi değildir; her birinin bir sahibi ve bir hazırlanma kuralı vardır.

| Veri | Ne içerir | Nasıl hazırlanır | Sahibi |
|---|---|---|---|
| Sentetik okul verisi | 6/A sınıfı, 30 hayali öğrenci, haftalık ders programı (matematik + fen), demo senaryosunun yoklaması, haftalık plan | Elle ya da düşük seviye yapay zekâyla; şemaya göre; satır satır kontrol | Batuhan |
| Müfredat verisi | 6. sınıf matematik tema 1 "Sayılar ve Nicelikler (1)" ile fen ünite 5 ve 6'nın bütün öğrenme çıktıları | Maarif programından betik + insan kontrolüyle AYNEN alınır (bölüm 8.3) | Batuhan, kontrol İlayda |
| İçerik kataloğu | Kazanıma bağlı EBA, MEBİ, PhET, resmî video kayıtları | Her kayıt açılıp izlenerek doğrulanır; yapay zekâ bağlantı üretmez (bölüm 11) | Batuhan |
| Ölçüm verisi | 40–60 öğretmen notu (etiketli), 20 temiz + 100 bozuk paket | Ekip yazar, çapraz etiketler, dondurur | Sümeyye, Batuhan |
| Çalışma anı verisi | Notlar, paketler, denetim raporları, öğrenci ilerlemesi, uyarılar | Uygulama SQLite'a yazar | Sistem |

**Gerçek hayatta nereden gelecek?** Yoklama ve ders programı e-Okul'dan, kazanımlar Maarif programından, içerik MEBİ ve EBA'dan gelir. Bu bağlantılar MEB ile resmî işbirliği gerektirir. Hackathon sürümü aynı veriyi aynı şemayla taklit eder. Gerçek bağlantı geldiğinde yalnız veri kaynağını okuyan modül (`services/attendance.py` içindeki kaynak sınıfı) değişir; paket üretimi, kalite kapısı ve ekranlar değişmez. F27 (yoklama girişi) sayesinde ürün e-Okul bağlantısı olmadan da bir okulda kullanılabilir.

### 8.1 Varlıklar ve alanlar

| Varlık | Alanlar | Not |
|---|---|---|
| Student | `id` ("S6A-01"), `display_name` ("Ahmet Y."), `class_id` ("6A") | Sentetik; ad + soyadın baş harfi |
| LessonSlot | `slot_id` ("MON-2-6A"), `day` (MON–FRI), `period` (1–8), `subject` (MATH, SCI), `grade` (6), `teacher_id` | Haftalık program |
| Attendance | `date` (ISO), `slot_id`, `absent_student_ids[]`, `source` (seed, manual) | Ders saati bazlı yoklama; `manual` = F27 |
| AbsenceRange | `student_id`, `from_date`, `to_date`, `created_by` | F27; ders programına göre Attendance kayıtlarına açılır. Neden alanı YOK |
| WeeklyPlan | `grade`, `subject`, `week` ("2026-W51"), `topic`, `outcome_ids[]` | Not yoksa ve dönüş planında kullanılır |
| Outcome | `id` (MEB kodu, ör. "MAT.6.1.2"), `grade`, `subject`, `theme`, `order`, `text`, `components[]`, `keywords[]`, `prerequisite_ids[]`, `source_url`, `source_page`, `verified_by`, `verified_on`, `is_demo` | Bölüm 8.3 |
| ContentLink | `id`, `outcome_ids[]`, `kind` (eba_link, mebi_link, video_embed, video_link, simulation_embed), `provider`, `title`, `url`, `embed_url`, `locale`, `requires_login`, `needs_internet`, `attribution`, `verified_by`, `verified_on` | Elle doğrulanmış (bölüm 11) |
| LessonNote | `slot_id`, `date`, `text` (5–280 karakter), `author_id` | Öğretmenin tek cümlesi |
| MatchResult | `outcome_id` ya da null, `confidence` (high, medium, low), `evidence_quote`, `is_estimated` | Not yoksa `is_estimated: true` |
| Package | aşağıdaki örnek | Ders saati başına bir paket |
| QualityReport | `verdict`, `mode`, `checks[]`, `checked_at` | Paketin denetimi |
| Progress | `student_id`, `package_id`, `state` (not_started, in_progress, done, stuck), `attempts`, `stuck_on[]`, `channel` (app, school_device, paper), `opened_at`, `updated_at` | Devamsız öğrenci başına |
| GuidanceAlert | `student_id`, `absent_days`, `threshold`, `created_at` | Eşik aşılınca |
| ParentMessage | `student_id`, `package_id`, `text`, `char_count`, `absent_days_this_month` | Yalnız önizleme; F26 ile gün sayısı |
| LadderItem | `student_id`, `package_id`, `level` (1 paket, 2 okulda, 3 rehberlik), `reason` (not_started_2_days, stuck, beyond_return_plan, threshold) | F28; kuralla hesaplanır, saklanmaz |

Kod içinde durumlar İngilizcedir; arayüzde Türkçeye çevrilir: PASS = Uygun, REVIEW = İncele, REJECT = Reddedildi. Paket durumları: `draft` → `review` → `approved` ya da `rejected`. Yalnız `approved` paket öğrenciye ve A4'e açılır. Öğretmen düzeltince `version` artar ve kalite kapısı yeniden çalışır. MVP'de soru türü yalnız çoktan seçmeli (4 seçenek).

### 8.2 Package ve QualityReport örneği

```json
{
  "id": "PKG-2026-12-14-MON-2-6A",
  "slot_id": "MON-2-6A", "date": "2026-12-14", "subject": "MATH", "grade": 6,
  "match": {"outcome_id": "MAT.6.1.2", "confidence": "high",
            "evidence_quote": "3 ile bölünebilme", "is_estimated": false},
  "reading_level": "simple",
  "summary": "Bir sayının rakamlarını topla. Toplam 3'e tam bölünüyorsa sayı da 3'e tam bölünür...",
  "questions": [
    {"id": "Q1", "type": "choice", "text": "Hangi sayı 3 ile tam bölünür?",
     "choices": ["214", "315", "422", "106"], "answer_index": 1,
     "hint": "Her sayının rakamlarını topla.",
     "steps": ["3 + 1 + 5 = 9.", "9, 3'e tam bölünür.", "Cevap: 315."]}
  ],
  "content_link_ids": ["CL-MATH-01"],
  "status": "review", "version": 1,
  "quality": {
    "verdict": "REVIEW", "mode": "LIVE",
    "checks": [
      {"id": "ANSWER",   "status": "PASS", "findings": []},
      {"id": "OUTCOME",  "status": "PASS", "findings": []},
      {"id": "ACCESS",   "status": "PASS", "findings": []},
      {"id": "LANGUAGE", "status": "PASS", "findings": []},
      {"id": "VISUAL",   "status": "FAIL", "findings": [
        {"message": "Bilgi yalnız renkle veriliyor; siyah-beyaz baskıda kaybolur.",
         "evidence": "kırmızıyla gösterilen rakamları"}]}
    ],
    "checked_at": "2026-12-14T11:05:00+03:00"
  }
}
```

Örnekteki özet ve soru biçimi gösterir; gerçek metni yapay zekâ üretir. Kazanım metni (`MAT.6.1.2`) programdan aynen alınır; bu belgede kısaltılmış yazılır.

### 8.3 Kazanımlar Maarif programından nasıl alınır

Amaç: uydurma kazanım sıfır; her kayıt resmî kaynağa izlenebilir. Yöntem gerçek ürünle aynıdır; her öğretim yılı ve her ders için yeniden çalıştırılır.

**Kaynaklar (resmî).**

- Türkiye Yüzyılı Maarif Modeli sitesi (`tymm.meb.gov.tr`) → Öğretim Programları → Ortaokul Matematik Dersi / Fen Bilimleri Dersi → 6. Sınıf → tema ya da ünite sayfası. Bu sayfalarda "Öğrenme Çıktıları ve Süreç Bileşenleri", "İçerik Çerçevesi" ve "Ön Değerlendirme Süreci" yazar.
- Aynı sitedeki "Programı Görüntüle" ile açılan resmî program PDF'i.
- Doğrulanmış örnekler: `MAT.6.1.1` (bir doğal sayının çarpan ve katlarına yönelik muhakeme), `MAT.6.1.2` (2, 3, 4, 5, 6, 9 ve 10 ile tam bölünebilme kriterleri), `FB.6.6.1` (maddelerin elektriği iletme durumlarını gösteren deney yapabilme), `FB.6.5.6` (yoğunluk ile ilgili bilimsel model oluşturabilme). Tam metinler kaynaktan kopyalanır.

**Adımlar (T-06).**

1. Batuhan resmî program PDF'ini tarayıcıdan indirir ve `backend/data/sources/` klasörüne koyar. PDF repoya eklenmez (`.gitignore`); yalnız adresi ve SHA-256 özeti `backend/data/sources/README.md`'ye yazılır.
2. `backend/tools/extract_outcomes.py` betiği (T-06 kapsamında yazılır, pdfplumber ile) PDF'te `MAT.6.` ya da `FB.6.` ile başlayan kodları ve altındaki a), b), c) süreç bileşenlerini bulur; `outcomes_draft.json` üretir: kod, metin, bileşenler, sayfa no. Betik web sitesine istek atmaz; yalnız indirilmiş PDF'i okur.
3. Batuhan her taslak kaydı ilgili tema ya da ünite sayfasıyla karşılaştırır. Metin birebir aynıysa `source_url` (tema sayfası), `source_page`, `verified_by`, `verified_on` doldurulur ve kayıt `outcomes.json`'a geçer. PDF'ten bozuk çıkan satır (satır sonu, tire) elle düzeltilir; anlam değiştirilmez.
4. `keywords` ekibin yazdığı yardımcı alandır, MEB'in değil. Yapay zekâ önerebilir, insan kontrol eder.
5. `prerequisite_ids` yalnız MEB'in kendi metninde açıkça geçen kodlardan doldurulur ("Ön Değerlendirme Süreci" ve Maarif sitesindeki telafi programı belgelerindeki ön öğrenme ifadeleri). Kaynakta yoksa boş kalır. Yapay zekâ önkoşul tahmin etmez.
6. `order` tema içindeki sıradır (kod numarası). Dönüş planı (F14) bu sırayı kullanır.
7. Doğrulanamayan kayıt `is_demo: true` olur, arayüzde "örnek" rozetiyle görünür ve resmî kod gibi sunulmaz. Demo senaryosunda kullanılan kazanımlarda `is_demo: false` zorunludur.

**Otomatik kontrol (`tests/test_outcomes.py`).** Kod biçimi `^(MAT|FB)\.6\.\d+\.\d+$`; kimlikler benzersiz; metin boş değil; `source_url` `https://tymm.meb.gov.tr` ya da `https://mufredat.meb.gov.tr` ile başlıyor; `verified_*` dolu; `prerequisite_ids` listede var olan kodlar.

**Sunumda söylenecek cümle.** "Kazanımları biz yazmadık; Maarif programından aldık ve her birinin kaynak sayfası kayıtlı. Yapay zekâ yalnız bu listeden seçebilir; listede olmayan kodu kod reddeder."

### 8.4 Gerçek öğrenci verisi: neden yok, ne zaman olur

Gerçek öğrenci verisi kullanmamak bir eksik değil, bilinçli bir karardır. Veriler çocuklara ait; devamsızlık ve öğrenme durumu kişisel veridir; velinin açık izni ve okulun yetkisi olmadan kullanılamaz. Hackathonda gereken şey gerçek veri değil, gerçek **yapıdır**: şemalarımız e-Okul'un ders saati bazlı yoklamasını ve Maarif programının kod yapısını aynen taklit eder.

| Aşama | Veri | Nasıl |
|---|---|---|
| Hackathon (şimdi) | Sentetik sınıf; gerçek kazanımlar; gerçek resmî içerik bağlantıları | Bu belge |
| Hackathon (şimdi) | Gerçek öğretmen notu (öğrenci verisi değil) | Öğretmen anketi; ölçüm setinde ayrı alt grup |
| Pilot (sonra) | Bir okulda, bir dönem | Okul yönetimi ve il millî eğitim müdürlüğünden araştırma izni; veli bilgilendirmesi ve açık rıza; veriler okulda kalır, yapay zekâya kişisel veri gitmez (değişmez kural) |
| Ölçek (sonra) | e-Okul ve MEBİ | MEB ile resmî protokol |

Jüri "gerçek veriyle denediniz mi" derse cevap: "Hayır, bilerek. Çocuk verisini izinsiz kullanmayız. Yapıyı gerçekle aynı kurduk; pilot için izin sürecini yazdık."

## 9. API sözleşmesi

Tüm uç noktalar `/api/v1` altındadır ve JSON döner. Sunucu çalışırken tam belge `http://localhost:8000/docs` adresinde otomatik oluşur.

| Yöntem | Yol | İş | Özellik |
|---|---|---|---|
| GET | `/health` | `{status, mode: LIVE|DEMO, ai_ready, features}` | F12 |
| GET | `/classes/{class_id}` | Sınıf, öğrenciler, ders programı | F01 |
| GET | `/missed?class_id=&date=` | Devamsız öğrenci × kaçırılan ders saati | F01 |
| POST | `/notes` | `{slot_id, date, text}` → LessonNote | F02 |
| POST | `/packages/generate` | `{slot_id, date}` → Package (eşleştirme + üretim + denetim). Varsa mevcut paketi döner; yenisi için `?regenerate=true` | F03–F05 |
| GET | `/packages/{id}` | Paket ve kalite raporu | F05 |
| PUT | `/packages/{id}` | Öğretmen düzeltmesi; denetim yeniden çalışır, `version` artar | F06 |
| POST | `/packages/{id}/approve` | `{acknowledged_warnings: bool}`; PASS ya da REVIEW + onaylı uyarılar | F06 |
| POST | `/packages/{id}/reject` | `{reason}` | F06 |
| GET | `/students/{id}/packages` | Öğrencinin onaylı paketleri | F07 |
| POST | `/progress` | `{student_id, package_id, question_id, choice_index, channel}` → `{correct, hint?, steps?, state}` | F07 |
| GET | `/packages/{id}/parent-message?student_id=` | ParentMessage | F09, F26 |
| GET | `/dashboard?class_id=&date=` | Durum sayıları, öğrenci satırları, rehberlik uyarıları; F28 açıksa `school_catchup[]` | F10, F11, F28 |
| GET | `/content-links?outcome_id=` | Kataloğun eşleşen kayıtları | F13, F30 |
| GET | `/eval/summary` | Son ölçümün sayıları | F18 |
| POST | `/attendance` | `{date, slot_id, absent_student_ids[]}` → Attendance (`source: manual`) | F27 |
| POST | `/attendance/range` | `{student_id, from_date, to_date}` → açılan ders saatleri listesi | F27 |
| GET | `/warmup?class_id=&subject=&date=` | Bir önceki dersin onaylı paketinin 3 sorusu ve anahtarı (öğretmen ekranı; anahtar düğmeye basılınca görünür) | F29 |
| GET | `/students/{id}/return-plan?from=&to=` | Sıralı kazanımlar; ilk 5'i paket, kalanı `level: 2` | F14 |

Eklenti uç noktaları `FEATURE_*` bayrağı kapalıyken 404 döner. `/health` hangi bayrakların açık olduğunu `features` alanında bildirir; arayüz menüyü buna göre gösterir.

**Hata zarfı.** `{"error": {"code": "...", "message": "...", "details": {}}}`

| Kod | HTTP | Ne zaman |
|---|---|---|
| VALIDATION_ERROR | 422 | İstek şemaya uymuyor |
| NOT_FOUND | 404 | Kayıt yok ya da özellik kapalı |
| CONFLICT | 409 | Onaylanmış paket düzenlenmeye çalışılıyor; REJECT paket onaylanmaya çalışılıyor |
| AI_UNAVAILABLE | 503 | Anahtar yok, ağ yok, zaman aşımı |
| AI_BAD_OUTPUT | 502 | Yanıt bir yeniden denemeden sonra da şemaya uymadı |

`AI_UNAVAILABLE` geldiğinde sistem kendiliğinden demo verisine geçmez. Arayüz "Demo moduna geç" seçeneğini açıkça sunar; jüriye neyin canlı, neyin kayıtlı olduğu her zaman görünür.

## 10. Yapay zekâ bileşenleri ve kalite kapısı

### 10.1 Dört görev

| Görev | İstem dosyası | Girdi | Çıktı | Kodda doğrulama |
|---|---|---|---|---|
| Kazanım eşleştirme | `match_outcome.md` | sınıf, ders, not, kazanım listesi | `outcome_id`/null, `confidence`, `evidence_quote` | id listede olmalı; alıntı notta aynen geçmeli |
| Paket üretimi | `generate_package.md` | sınıf, ders, kazanım metni, not, okuma düzeyi | `summary`, 3 soru | şema; tam 3 soru; seçenekler farklı; `answer_index` 0–3 |
| Konu kontrolü | `topic_check.md` | kazanım, özet, sorular (anahtarsız) | `status`, `evidence`, `reason` | FAIL ise alıntı pakette geçmeli; geçmezse UNKNOWN |
| Bağımsız çözüm | `solve_question.md` | soru ve seçenekler (anahtarsız) | `answer_index`, `reason` | anahtarla karşılaştırılır |

İstemlerin tam metni Ek F'dedir. Hepsi aynı kalıptadır: Rol, Girdi, Kurallar (numaralı), Çıktı (tam JSON + "yalnız JSON döndür"). Eklentilerin hiçbiri yeni bir yapay zekâ görevi eklemez; hepsi kural ve sorgudur. Bu bilinçli bir karardır: limit ve doğrulama yükü artmaz.

### 10.2 Çağrı kuralları

- Sıcaklık: üretim 0–0,3; kontrol 0. Zaman aşımı 20 sn.
- Şemaya uymayan yanıt, hatayı açıklayan kısa bir notla bir kez yeniden istenir; yine uymazsa `AI_BAD_OUTPUT`.
- Önbellek: girdi özeti (hash) → yanıt, SQLite'ta. Aynı girdi ikinci kez çağrılmaz.
- Demo modunda tüm görevler `data/fixtures/` altındaki kayıtlı yanıtlardan gelir.
- Öğrenci adı, numarası ya da devamsızlık bilgisi hiçbir isteme girmez.
- Her çağrı loglanır: görev adı, süre, sonuç kodu. İstek ve yanıt içeriği loglanmaz.

### 10.3 Kalite kapısı: beş kontrol

| ID | Kontrol | Yöntem | FAIL örneği |
|---|---|---|---|
| ANSWER | Cevap anahtarı doğru mu | Önce kural (`answer_check.py`): desteklenen kalıplar (1) "hangisi k ile (tam) bölünür/bölünmez" ve seçenekler tam sayı → `n % k`; (2) iki kesrin toplamı ya da farkı → Python `Fraction`; (3) tam sayı dört işlem. Kalıp dışı soru → bağımsız çözüm görevi. Uyuşmazlık FAIL; ikisi de yapılamazsa UNKNOWN | "Hangisi 3 ile tam bölünür?" için anahtar "214" |
| OUTCOME | Paket doğru kazanımı mı işliyor | Konu kontrolü görevi | Bölünebilme yerine asal sayı anlatan özet |
| ACCESS | İmkân engeli | Türkçe kural listesi: "internetten", "araştırın", "videoyu izle", "satın al", "getirin", "yazdırın" gibi emir kipleri. Hikâyedeki geçmiş zaman ("Ali satın aldı") engel sayılmaz | "Evde internetten bir video bul" |
| LANGUAGE | Dil yükü | Kelime ≤ 180; ortalama cümle ≤ 14 kelime; en uzun cümle ≤ 25 kelime. Ateşman okunabilirlik puanı ek gösterge, eşik değil | 32 kelimelik tek cümle |
| VISUAL | Renk ve şekil bağımlılığı | Renk adları + "ile gösterilen, boyalı, renkli"; "şekildeki, grafikteki, resimdeki" | "Kırmızıyla gösterilen rakamları toplayın" |

Fen paketlerinde ANSWER çoğu zaman kurala uymaz (kavram sorusu); bağımsız çözüm görevi çalışır. Fen paketinde ACCESS listesine ek kural: evde deney yaptıran emir ("evde deneyin", "prize", "pil açın", "kabloyu") FAIL olur; deney yalnız katalogdaki simülasyondan önerilir (çocuk güvenliği).

Her bulgu `evidence` alanında paketteki ifadeyi aynen taşır; arayüz bu ifadeyi metnin içinde işaretler. Yeni bir kontrol, `Check` arayüzünü (`run(package) -> CheckResult`) uygulayan bir dosya eklenerek gelir.

### 10.4 Karar kuralı

1. OUTCOME FAIL ya da ANSWER FAIL → **Reddedildi**. Yanlış anahtar veya tek bir doğru seçeneğin bulunmaması onayı engeller. Öğretmen içeriği düzenleyip kaydettiğinde beş kontrol yeniden çalışır.
2. Başka herhangi bir FAIL ya da UNKNOWN → **İncele** (öğretmen düzeltir ya da "uyarıları gördüm" diyerek onaylar).
3. Beşi de PASS → **Uygun** (tek tıkla onay).
4. Yapay zekâ çalışmadan, yalnız kurallarla denetlenen paket hiçbir zaman Uygun olmaz.

## 11. EBA, MEBİ, video ve simülasyon entegrasyonu

**Kısa cevap.** EBA ve MEBİ'ye **yönlendiririz** (bağlantı), içeriklerini **gömmeyiz ve kopyalamayız**. PhET simülasyonlarını lisansına uyarak **gömeriz**. YouTube videolarını yalnız resmî kaynaktan ve gömmeye izin verilmişse gömeriz. Kendi paketimiz her zaman internetsiz çalışır; bağlantılar yalnız "Daha fazla öğren" ekidir. Hiçbir bağlantıyı yapay zekâ üretmez ya da seçmez.

### 11.1 EBA ve MEBİ: bağlantı

EBA ve MEBİ için herkese açık bir geliştirici API'si ya da gömme kodu bulamadık; içerikler giriş ister. Bu yüzden:

| Kaynak | Yapacağımız | Kayıt alanları |
|---|---|---|
| EBA | "EBA'da aç" düğmesi; yeni sekmede açılır | `kind: eba_link`, `requires_login: true`, `needs_internet: true` |
| MEBİ | "MEBİ'de aç" düğmesi + "okulun internetiyle MEBİ'den indir, evde internetsiz izle" notu | `kind: mebi_link`, `requires_login: true`; MEBİ içeriği mobil cihaza indirip internetsiz kullanmaya izin veriyor (MEB, 20 Kasım 2026) |

**Bağlantı hedefi (T-28A).** Batuhan, öğrenci hesabı olan biriyle (kendi kardeşi ya da bir öğretmen; şifre bizimle paylaşılmaz) giriş yapıp kazanıma uyan içeriğin sayfasına gider. Adres çubuğundaki adres girişten sonra da aynı içeriği açıyorsa `url` olarak kaydedilir. Kararlı bir konu adresi yoksa platformun ana sayfası kaydedilir ve kartta "Konu: Bölünebilme kuralları, 6. sınıf" gibi arama ipucu yazar. Bu durum `notes` alanına "kararlı adres yok" diye yazılır.

**Yapmayacağımız:** EBA ya da MEBİ sayfalarından otomatik veri çekmek; videoları indirip kendi sunucumuzda yayımlamak; kullanıcıdan EBA şifresi istemek; içerikleri iframe ile çerçevelemek.

### 11.2 PhET simülasyonu: gömme (fen için)

**Neden PhET.** Ücretsiz, araştırmaya dayalı fen ve matematik simülasyonları; HTML5 ile tarayıcıda çalışır; Türkçe çeviriler var; simülasyonlar öğrenciden kişisel veri toplamaz (gömülü olsa bile). Fen ünite 5 ve 6 deney ister; laboratuvarı olmayan okul için deney adımı simülasyonla yapılır.

**Lisans (uyulacak kurallar).**

- 29 Mart 2026'dan önce yayımlanan HTML simülasyon sürümleri CC BY 4.0'dır. Sonrakiler için PhET'in güncel kullanım koşulları geçerlidir: öğrenci ve eğitimciler ticari olmayan her amaçla (sınıf, ödev, öğrenci projesi) ücretsiz kullanabilir; ticari kullanım (reklamlı site, ücretli ürün vb.) PhET'ten lisans ister.
- Yetiş hackathonda ücretsiz ve ticari olmayan bir okul aracıdır, koşullara uyar. Ürün ileride ücretli olursa PhET ile ortaklık lisansı gerekir; yol haritasına yazılıdır (bölüm 23).
- Atıf her gömülü simülasyonun altında zorunludur: "PhET Interactive Simulations, University of Colorado Boulder, https://phet.colorado.edu". Simülasyon değiştirilmez, PhET logosu kendi logomuz gibi kullanılmaz.

**Adım adım (T-28B veri, T-34 bileşen).**

1. phet.colorado.edu'da simülasyon sayfasını aç. Simülasyonun "About" penceresinden sürüm ve yayım tarihini not et.
2. Sayfadaki "Embed" düğmesinden gömme kodunu kopyala. Kod varsayılan olarak İngilizce sürümü gösterir; adresteki `_en` ekini Türkçe yerel kodu ile değiştir (PhET'in Türkçe sayfalarının adresinde görünen `tr`). Türkçe sürüm var mı, sitenin "Translated Sims" (Çevrilmiş Simülasyonlar) listesinden kontrol et; yoksa İngilizce kalır ve `locale: "en"` yazılır.
3. Değiştirilmiş adresi tarayıcıda aç; simülasyon Türkçe açılıyorsa `embed_url` olarak kaydet. Uydurma adres yazma; yalnız kopyalayıp denediğin adres.
4. Katalog kaydı: `kind: simulation_embed`, `provider: "PhET"`, `title` (Türkçe adı), `outcome_ids`, `embed_url`, `url` (simülasyon sayfası), `locale`, `needs_internet: true`, `attribution` (yukarıdaki metin), `verified_by`, `verified_on`.
5. Arayüz bileşeni `SimulationCard`: `<iframe src={embed_url} title={title} allowfullscreen>`; altında atıf; üstünde "İnternet gerekir" rozeti; telefonda "tam ekranda aç" bağlantısı. A4 çıktıda iframe yerine kısa açıklama ve simülasyonun adı yazar.
6. Çevrimdışı: PhET'in iOS, Android ve Chromebook uygulamaları HTML5 simülasyonlarını çevrimdışı çalıştırır; okul tabletine önceden kurulabilir. Bu, hackathonda anlatılır; kodlanmaz.

**Aday simülasyonlar (T-28B'de doğrulanacak; doğrulanmadan kullanılmaz).**

| Kazanım | Aday PhET simülasyonu | Neden |
|---|---|---|
| FB.6.6.1 Maddelerin elektriği iletme durumu | Circuit Construction Kit: DC | Devre kurup farklı nesnelerin iletip iletmediği denenir |
| Ünite 6: direnç ve ampul parlaklığı | Circuit Construction Kit: DC; Resistance in a Wire | Direnç değişince parlaklık değişimi |
| FB.6.5.6 Yoğunluk | Density | Kütle, hacim ve yoğunluk ilişkisi |

Matematik demo konusu (bölünebilme) için PhET simülasyonu aranmaz; matematikte "Daha fazla öğren" yalnız MEBİ, EBA ve video kayıtlarıdır.

### 11.3 YouTube: ders ders tespit planı

Hazır video tek başına öğrenme getirmez (bölüm 2, J-PAL); video bu yüzden paketin yerine değil, "Daha fazla öğren" ekinde durur. Tespit önceden ve elle yapılır; yarışma günü bir kazanım için video aranmaz, katalogdan okunur.

**Kapsam ve sıra.**

| Sıra | Kazanım | Ne aranır | En fazla |
|---|---|---|---|
| 1 | MAT.6.1.2 (bölünebilme kriterleri) | 3 ve 9 ile bölünebilme; rakamlar toplamı yöntemi | 1 video |
| 2 | FB.6.6.1 (elektriği iletme durumları) | İletken ve yalıtkan maddeler; basit devre deneyi | 1 video |
| 3 | Vakit kalırsa: MAT.6.1.1, ünite 6'nın diğer kazanımları, FB.6.5.6 | Kazanım metnindeki anahtar kavramlar | Kazanım başına 1 |

**Ölçütler (hepsi sağlanmalı).**

1. **Resmî kaynak:** yalnız kamu kurumunun ya da Bakanlığın resmî kanalı. Kanalın resmî olduğu, kurumun kendi web sitesinden kanala verilen bağlantıyla doğrulanır. Özel yayınevi, kişisel kanal, reklam ya da ücretli içeriğe yönlendiren kanal kullanılmaz.
2. **Konu:** video kazanım metniyle birebir örtüşür; başka bir sınıfın programına göre değil, 6. sınıf düzeyinde anlatır.
3. **Süre:** 10 dakikadan kısa. Uzun videonun yalnız ilgili kısmı kullanılacaksa başlangıç ve bitiş saniyesi kaydedilir; gömme adresine YouTube oynatıcısının `start` ve `end` parametreleri eklenir.
4. **Dil ve erişilebilirlik:** Türkçe; altyazı varsa `notes`'a yazılır.
5. **Gömme izni:** videonun "Paylaş → Yerleştir" kodu alınır ve boş bir test sayfasında (`docs/embed-test.html`, yalnız yerelde) açılır. "Başka sitelerde oynatma devre dışı" ya da benzeri uyarı çıkarsa video gömülmez; kayıt `video_link` olarak yalnız bağlantı olur.
6. **Gizlilik:** gömme adresi gizliliği geliştirilmiş mod biçiminde yazılır: `https://www.youtube-nocookie.com/embed/<video-id>`.

**Arama yöntemi.** Genel YouTube araması yerine önce resmî kanalın sayfasına gidilir ve kanal içi arama kullanılır. Arama kelimeleri kazanım metninden alınır ("bölünebilme kuralları 6. sınıf", "iletken yalıtkan maddeler"). Her kazanım için 2 aday not edilir, ölçütlere en iyi uyan seçilir. Aday bulunamazsa video eklenmez; "Daha fazla öğren" yalnız MEBİ, EBA ve PhET'le kalır. Uydurma ya da denenmemiş adres asla yazılmaz.

**Çalışma tablosu (issue'ya yorum olarak doldurulur).**

| Kazanım | Aday 1 (kanal, başlık, süre, adres) | Aday 2 | Seçilen | Gömme testi | Başlangıç-bitiş | Not |
|---|---|---|---|---|---|---|
| MAT.6.1.2 | | | | Geçti / Geçmedi | | |
| FB.6.6.1 | | | | Geçti / Geçmedi | | |

**Katalog kaydı örneği** (değerler gösterim içindir; gerçek değerler tablodan gelir):

```json
{"id": "CL-MATH-03", "outcome_ids": ["MAT.6.1.2"], "kind": "video_embed",
 "provider": "<resmî kanal adı>", "title": "<video başlığı>",
 "url": "https://www.youtube.com/watch?v=<video-id>",
 "embed_url": "https://www.youtube-nocookie.com/embed/<video-id>",
 "locale": "tr", "requires_login": false, "needs_internet": true,
 "attribution": "<kanal adı>, YouTube", "verified_by": "Batuhan",
 "verified_on": "2026-12-19", "notes": "6 dk 40 sn; altyazı var"}
```

**Demo sabahı kontrolü.** Bütün `embed_url` kayıtları bir kez açılır; açılmayan kaydın `verified_on` alanı boşaltılır ve kayıt gizlenir. Bu çekirdek demoyu etkilemez.

**İleride ders ders çoğaltma.** Aynı ölçütler `docs/content-curation.md` kontrol listesindedir. Yeni bir ders ya da sınıf yalnız yeni katalog kayıtları demektir; kod değişmez. Her yeni kazanım için T-28C ile aynı issue açılır.

### 11.4 Katalog kuralları ve arayüz

1. Her kayıt bir ya da daha çok kazanıma bağlı; bir kazanım için en fazla 2 kayıt gösterilir (öncelik: simülasyon, MEBİ, EBA, video).
2. `verified_by` ve `verified_on` dolmadan kayıt gösterilmez.
3. Yapay zekâ bağlantı üretmez ve seçmez; seçim `outcome_id` ile yapılan bir sorgudur.
4. Fen için deney önerisi yalnız katalogdaki simülasyondan gelir; yapay zekâ evde yapılacak deney uydurmaz (bölüm 10.3).

Paketin altında "Daha fazla öğren" kartları: kaynak adı ve "Giriş gerekir", "İnternet gerekir" rozetleri. A4'te bu bölüm kısa bir liste olur.

**Sunum cümlesi.** "MEB ile ortak pilotta üç bağlantı kurulur: e-Okul yoklama verisi, MEBİ içerik kimliğiyle doğrudan konu bağlantısı ve EBA oturumuyla tek giriş. Bugünkü sürüm bunları sentetik veri ve elle doğrulanmış bağlantılarla taklit eder; izinsiz hiçbir içeriği çekmez."

### 11.5 İçerik görevlerinin GitHub issue metinleri

T-28 üç küçük göreve bölünür. Dilara aşağıdaki metinleri olduğu gibi issue'ya kopyalar; sahibi Batuhan'dır, inceleyen İlayda.

```
T-28A EBA ve MEBİ bağlantıları
Dal: data/T28A-eba-mebi | Öncelik: P1 | YZ: Düşük | Süre: 30 dk | Önce: T-06
Belge: bölüm 11.1 ve 11.4; docs/content-curation.md
Yapılacak:
- MAT.6.1.2 ve FB.6.6.1 için MEBİ ve EBA'da uygun içeriği bul (giriş yapan
  kişi şifresini paylaşmaz).
- Girişten sonra adres aynı içeriği açıyorsa url olarak kaydet; açmıyorsa ana
  sayfa + notes: "kararlı adres yok; arama: <konu>".
- backend/data/seed/content_catalog.json'a en fazla 4 kayıt ekle.
Kabul:
- [ ] Her kayıtta outcome_ids, kind, requires_login: true, needs_internet: true
- [ ] verified_by ve verified_on dolu
- [ ] python -m json.tool content_catalog.json hatasız; pytest yeşil
```

```
T-28B PhET simülasyonları
Dal: data/T28B-phet | Öncelik: P1 | YZ: Düşük | Süre: 45 dk | Önce: T-06
Belge: bölüm 11.2; docs/content-curation.md
Yapılacak:
- Bölüm 11.2'deki aday tablosundaki simülasyonları aç; kazanıma uyanları seç.
- Embed kodunu kopyala; _en ekini Türkçe yerel kodla değiştir; tarayıcıda dene.
- About penceresinden sürüm ve yayım tarihini notes'a yaz.
- Her simülasyon için bir simulation_embed kaydı ekle (attribution zorunlu).
Kabul:
- [ ] embed_url tarayıcıda açılıyor; Türkçe değilse locale: "en"
- [ ] attribution: PhET Interactive Simulations, University of Colorado
      Boulder, https://phet.colorado.edu
- [ ] verified_by, verified_on dolu; JSON geçerli; pytest yeşil
```

```
T-28C Resmî video tespiti
Dal: data/T28C-video | Öncelik: P1 | YZ: Düşük | Süre: 45 dk | Önce: T-06
Belge: bölüm 11.3; docs/content-curation.md
Yapılacak:
- Bölüm 11.3'teki çalışma tablosunu bu issue'ya yorum olarak doldur
  (kazanım başına 2 aday).
- Ölçütlerin hepsini sağlayan adayı seç; gömme testini yap.
- Geçerse video_embed, geçmezse video_link kaydı ekle; hiçbiri uymazsa ekleme
  ve nedenini yoruma yaz.
Kabul:
- [ ] Kanalın resmî olduğu kurum sitesinden doğrulandı (bağlantı yorumda)
- [ ] embed_url youtube-nocookie.com/embed biçiminde ve test sayfasında oynuyor
- [ ] Süre 10 dk altı ya da start/end saniyeleri kayıtlı
- [ ] verified_by, verified_on dolu; JSON geçerli; pytest yeşil
```

## 12. Ekranlar ve kullanıcı akışı

Görünüm ve bileşenler Dilara'nın tasarım oturumunda kesinleşir; bu bölüm her ekranın ne gösterdiğini ve hangi API'yi kullandığını sabitler.

| Rota | Ekran | Kim | Gösterdikleri | API |
|---|---|---|---|---|
| `/` | Başlangıç | Sunum | Demo okulu, rol seçimi, mod rozeti | `/health` |
| `/teacher` | Bugünün dersleri | Öğretmen | Ders saatleri, devamsız sayısı, not alanı, "Paket hazırla"; F27 açıksa devamsız işaretleme ve "Uzun devamsızlık gir" | `/missed`, `/notes`, `/packages/generate`, `/attendance`, `/attendance/range` |
| `/teacher/package/:id` | Paket inceleme | Öğretmen | Kazanım ve alıntı, özet, sorular, 5 kontrol, bulguların metinde işaretlenmesi, veli mesajı önizlemesi (F26 ile gün sayısı); düzenle, onayla, reddet | `/packages/{id}`, `/packages/{id}/parent-message` |
| `/teacher/dashboard` | Telafi durumu | Öğretmen | Devamsız öğrenciler ve durumları, takılınan soru, rehberlik uyarıları; F28 açıksa "Okulda telafi" listesi | `/dashboard` |
| `/teacher/warmup/:class/:subject` | Isınma (F29) | Öğretmen, sınıf | Tam ekran, büyük yazı, 3 soru tek tek; "cevabı göster" düğmesi | `/warmup` |
| `/student/:id` | Telafilerim | Öğrenci | Kaçırılan ders kartları; F14 açıksa "Dönüş planım" | `/students/{id}/packages`, `/students/{id}/return-plan` |
| `/student/:id/package/:pid` | Telafi paketi | Öğrenci | Özet, 3 soru, ipucu, adım adım çözüm, "Daha fazla öğren" (PhET kartı dahil) | `/packages/{id}`, `/progress`, `/content-links` |
| `/print/:pid` | A4 çıktı | Okul | Tek sayfa; ikinci sayfada cevap anahtarı | `/packages/{id}` |
| `/eval` | Ölçüm (P1) | Jüri | Doğruluk ve güven aralıkları | `/eval/summary` |

Ekran sayısı 9'dur; ısınma ekranı tek bileşenli basit bir sayfadır. Dönüş planı öğrenci ekranının içinde bir bölüm, yoklama girişi öğretmen ekranının içinde bir paneldir.

Her ekranda: yükleniyor, boş ve hata durumları (koda karşılık Türkçe mesaj ve ne yapılacağı); sağ üstte "Canlı" ya da "Demo modu" rozeti; klavyeyle kullanım; renk tek başına bilgi taşımaz; öğrenci ekranları telefonda rahat.

**Demo akışı (çekirdek):** `/` → `/teacher` → `/teacher/package/:id` (iki bulgu, düzelt, onayla, veli mesajı) → `/print/:pid` → `/student/:id/package/:pid` (bir yanlış, ipucu, doğru) → `/teacher/dashboard` (Elif için uyarı) → `/eval`.

**Demo akışı (Dalga 1 bitince eklenir):** pano "Okulda telafi" listesi (Mert) → fen paketi PhET kartı → ısınma ekranı. Her biri 10–15 saniye; toplam demo süresi kurala göre kısaltılır (bölüm 16.3).

## 13. Test ve ölçüm planı

**Birim testleri (her PR'da, yapay zekâ çağırmadan).**

| Alan | Test edilen |
|---|---|
| Kaçırılan dersler | Yoklama + program → doğru liste; devamsız yoksa boş liste |
| ACCESS | "İnternetten araştırın" yakalanır; "Ali kalem satın aldı" yakalanmaz; fen paketinde "evde deneyin" yakalanır |
| VISUAL | "Kırmızıyla gösterilen" yakalanır; "kırmızı elbiseli kız" hikâyesi yakalanmaz |
| LANGUAGE | Kelime, cümle, ortalama hesapları elle sayılmış örneklerle aynı |
| ANSWER | "Hangisi 3 ile tam bölünür: 214, 315, 422, 106" → 315 doğru, "214" FAIL; 2/7 + 3/7 = 5/7; kalıp dışı soru bağımsız çözüme gider; hiçbiri olmazsa UNKNOWN |
| Karar kuralı | Dört kuralın her biri için en az bir test |
| Yapay zekâ çıktısı | Bozuk JSON → bir yeniden deneme → `AI_BAD_OUTPUT`; listede olmayan kazanım ve nottan olmayan alıntı reddedilir |
| Kazanım verisi | `test_outcomes.py` (bölüm 8.3) |
| Rehberlik | 4 gün → paket; 5 gün → uyarı |
| Veli mesajı | En fazla 300 karakter; devamsızlık nedeni geçmez; F26 açıkken gün sayısı yoklamayla aynı |
| F27 yoklama girişi | Tarih aralığı yalnız o öğrencinin ders saatlerine açılır; hafta sonu ve programda olmayan gün atlanır; aynı ders saati iki kez eklenmez |
| F28 merdiven | 2 iş günü açılmamış paket → level 2 `not_started_2_days`; `stuck` → level 2; eşik → level 3; tamamlanan paket listede yok |
| F29 ısınma | Yalnız onaylı paket; o sınıf ve dersin tarihten önceki en son paketi; paket yoksa boş liste |
| F14 dönüş planı | Kazanımlar `order`'a göre; ilk 5'i paket, kalanı level 2 |
| Katalog | `verified_*` boş kayıt dönmez; PhET kaydında `attribution` dolu |

**Ölçüm seti 1 — kazanım eşleştirme.** Her kazanım için farklı üsluplarda (kısa, uzun, yazım hatalı, günlük dil) toplam 40–60 öğretmen notu; 5 not hiçbir kazanıma uymaz. İki kişi birbirinden habersiz etiketler; anlaşmazlığı üçüncü kişi çözer. Set çalıştırılmadan önce commit edilir ve dosya özeti `eval/README.md`'ye yazılır. Öğretmen anketinden gerçek öğretmen notu gelirse sete ayrı bir alt grup olarak eklenir. Karşılaştırma: anahtar kelime eşleştirmesi ile yapay zekâ. Rapor: doğruluk ve %95 Wilson güven aralığı.

**Ölçüm seti 2 — kalite kapısı.** 20 temiz paket; her birine tek bir hata eklenerek 5 hata türü × 20 = 100 bozuk paket (yanlış cevap anahtarı, yalnız renkle bilgi, imkân engeli, 25 kelimeyi aşan cümle, yanlış konu). Rapor: her hata türü için yakalama oranı ve güven aralığı; temiz paketlerde yanlış alarm oranı. 20 pakette hiç kaçırma yoksa "kaçırma oranı en fazla yaklaşık %15" denir (üç kuralı: 3/20), "%100" denmez. Eşik ayarı setin ayrı bir kısmında yapılır; raporlanan sayılar dokunulmamış kısımdan gelir. Karşılaştırma (P1): yalnız kurallar ve kurallar + yapay zekâ.

**Ölçmediğimiz şey.** Öğrenme kazancı (çocuk paketten sonra daha iyi öğreniyor mu) iki günde ölçülemez. Bunu sunumda kendimiz söyleriz ve pilot planına bağlarız (bölüm 8.4).

**Duman testi (demodan önce iki kez).**

- Temiz bilgisayarda README adımlarıyla kurulum 10 dakikadan kısa
- Canlı modda demo akışı baştan sona hatasız, paket süresi ölçüldü
- Wi-Fi kapalıyken demo modunda aynı akış hatasız (PhET kartı "İnternet gerekir" der ve paket yine çalışır)
- A4 çıktısı siyah-beyaz baskı önizlemesinde okunuyor
- Telefon boyutunda öğrenci ekranı düzgün
- `/eval` sayıları `eval/results.json` ile aynı
- Bütün açık `FEATURE_*` bayrakları kapatılınca çekirdek demo hâlâ çalışıyor
- Canlı adreste (bölüm 16.4) aynı akış; PIN olmadan paket üretimi denenince yalnız önbellek ve demo kaydı dönüyor


## 14. GitHub iş akışı

Repo Dilara'nın hesabındadır; diğer üç kişi çalışma arkadaşı (collaborator) olarak eklenir. **`main` dalına doğrudan kimse yazmaz.** Her iş bir issue, bir dal ve bir PR'dır. Görevleri Dilara atar, PR'ları Dilara birleştirir.

### 14.1 GitHub'da nerede ne var

| Yer | Ne için | Kim kullanır |
|---|---|---|
| **Issues** | Her görev (T-xx) ve her hata bir issue. Şablon: `.github/ISSUE_TEMPLATE/gorev.yml` | Dilara açar ve atar; herkes kendi issue'sunu okur ve yorum yazar |
| **Projects** (pano) | Görevlerin sütunlarda takibi: Yapılacak → Yapılıyor → İncelemede → Bitti | Herkes kendi kartını taşır |
| **Assignees** | Issue'nun sahibi | Dilara atar |
| **Labels** | `P0`, `P1`, `P2`, `area:backend`, `area:frontend`, `area:data`, `area:eval`, `area:docs`, `type:feat`, `type:bug`, `first-task`, `blocked`, `change-request` | Dilara ve sahibi |
| **Milestones** | "Akşam hazırlığı", "Gün 1", "Gün 2" | Dilara |
| **Branches** | Her issue için bir dal | Issue sahibi |
| **Pull requests** | Dalı `main`'e almak için inceleme isteği | Issue sahibi açar, inceleyen onaylar, Dilara birleştirir |
| **Actions** | CI: her PR'da test ve lint | Otomatik |

### 14.2 Dilara'nın kurulum adımları (bu akşam, T-01)

1. Repoyu oluştur: `yetis`. Repoyu **herkese açık** yapmak önerilir (içinde sır ve gerçek veri olmayacak). Korumalı dallar GitHub Free'de yalnız herkese açık repolarda; özel repolarda GitHub Pro, Team ya da Enterprise gerekir. Özel kalması gerekiyorsa GitHub Öğrenci Paketi'ndeki Pro hesabı kullanılabilir.
2. Bu belgeyle gelen başlangıç dosyalarını repo köküne koy ve ilk commit'i yap (`chore: project scaffolding`). Bu ilk commit doğrudan `main`'e girer; korumayı ondan sonra aç.
3. Settings → Collaborators: İlayda, Batuhan, Sümeyye'yi ekle; `CODEOWNERS` içindeki yer tutucuları GitHub kullanıcı adlarıyla değiştir.
4. Settings → Branches → `main` için kural: PR zorunlu; 1 onay zorunlu; CI (`backend`, `frontend`) geçmeden birleştirme yok; force push ve silme kapalı.
5. Labels ve Milestones'u oluştur.
6. Projects → yeni pano ("Board" görünümü), sütunlar: Yapılacak, Yapılıyor, İncelemede, Bitti. Repoyu bağla.
7. Bölüm 15'teki görev tablosundaki her satır için şablondan issue aç: başlık "T-xx ...", etiketler, milestone, sahibi, dal adı, kabul kriterleri, dokunulacak dosyalar, YZ seviyesi. Issue'yu panoya ekle.
8. Ekip grubuna repo bağlantısını ve "herkes kendi issue'sunu okusun, sorusunu issue'ya yazsın" mesajını at.

### 14.3 Bir görevin yaşam döngüsü (herkes için)

| Adım | Kim | Ne yapar |
|---|---|---|
| 1 | Dilara | Issue açar, atar, panoda "Yapılacak"a koyar |
| 2 | Sahibi | Kartı "Yapılıyor"a taşır. Kişi başı aynı anda en fazla 1 kart |
| 3 | Sahibi | `git checkout main && git pull --rebase origin main && git checkout -b <dal>` |
| 4 | Sahibi | Yapay zekâ oturumunu görev kartındaki istemle başlatır (Ek E); plan → onay → kod |
| 5 | Sahibi | Testleri ve lint'i kendi bilgisayarında çalıştırır |
| 6 | Sahibi | Commit (Conventional Commits) → `git push -u origin <dal>` |
| 7 | Sahibi | PR açar: şablonu doldurur, `Closes #<no>`, ekran görüntüsü; inceleyeni ekler; kartı "İncelemede"ye taşır |
| 8 | İnceleyen | 30 dakika içinde inceler: kabul kriterleri, testler, şema uyumu, gizlilik. "Approve" ya da "Request changes" |
| 9 | Sahibi | İstenen değişiklikleri aynı dalda yapar, push eder |
| 10 | Dilara | CI yeşil ve onay varsa "Squash and merge". Issue otomatik kapanır, kart "Bitti"ye geçer |
| 11 | Herkes | `git pull --rebase origin main` ile güncellenir |

**İnceleme kuralları.** Backend PR'larını Dilara, frontend ve veri PR'larını İlayda ya da Dilara inceler. Birinci sınıf arkadaşların PR'ına kısa ve öğretici yorum yazılır. İnceleyen kontrol listesi: kabul kriterleri; testler var ve geçiyor; yalnız issue'daki dosyalar değişmiş; şemaya uyuyor; anahtar ve gerçek veri yok; arayüz metinleri `strings.ts`'te.

**Dal ve commit adları.** Dal: `feat/T09-matching`, `fix/T12-color-rule`, `data/T05-class`, `eval/T24-notes`, `docs/T27-readme`. Commit: `feat(matching): validate evidence quote`, `data(outcomes): add grade 6 math`, `test(rules): past tense purchase is not a barrier`.

**Çakışma.** Dosyanın sahibi çözer. İki kişi aynı dosyaya ihtiyaç duyuyorsa önce konuşulur, biri bekler. Asla `git push --force` yapılmaz.

**Sürümler.** Her entegrasyondan sonra Dilara etiket atar: `v0.1-flow`, `v0.2-mvp`, `v1.0-demo`. Sunum `v1.0-demo` etiketinden yapılır.

**Birinci sınıf arkadaşlar için git kısa yolu.**

```bash
git checkout main && git pull --rebase origin main
git checkout -b data/T05-class               # issue'daki dal adı
# ... dosyayı düzenle ...
python -m json.tool backend/data/seed/class_6a.json > /dev/null && echo "JSON geçerli"
git add backend/data/seed/class_6a.json
git commit -m "data(class): add synthetic 6A class"
git push -u origin data/T05-class
# GitHub'da "Compare & pull request" > şablonu doldur > Create pull request
```

## 15. Ekip ve görev dağılımı

| Kişi | Rol | Sahibi olduğu yerler | İnceleyen |
|---|---|---|---|
| Dilara | Proje lideri; arayüz ve tasarım; entegrasyon; son birleştirme; demo | `frontend/`, `docs/`, `.github/` | İlayda |
| İlayda | Sunucu ve yapay zekâ; kalite kapısı | `backend/app/` | Dilara |
| Batuhan | Veri ve içerik: sentetik sınıf, kazanımlar, katalog, kural kelime listeleri | `backend/data/seed/` | İlayda |
| Sümeyye | Ölçüm verisi; README; demo metni; arayüz metinleri; veli mesajı bileşeni | `backend/eval/data/`, `README.md`, `docs/demo-script.md`, `strings.ts` | Dilara |

Batuhan ve Sümeyye'nin görevleri az kodla yapılır ama ürünün doğruluk sayıları ve demo verisi bu görevlere dayanır.

| ID | Görev | Sahibi | Önce | Süre | YZ |
|---|---|---|---|---|---|
| T-01 | Repo, dal koruması, etiketler, pano, şablonlar, CODEOWNERS, issue'lar | Dilara | — | 45 dk | Düşük |
| T-02 | Sunucu iskeleti: FastAPI, config, `/health`, Pydantic şemaları, CI | İlayda | T-01 | 1,5 sa | Orta |
| T-03 | Arayüz iskeleti: Vite, React, TS, router, API istemcisi, `types.ts`, `strings.ts`, mod rozeti | Dilara | T-01 | 1 sa | Orta |
| T-04 | `docs/contracts/` örnek JSON yanıtları | Sümeyye | T-01 | 45 dk | Düşük |
| T-05 | Sentetik sınıf: `class_6a`, `timetable`, `attendance`, `weekly_plan` | Batuhan | T-01 | 1 sa | Düşük |
| T-06 | Kazanım listesi: 6. sınıf matematik tema 1 + fen ünite 5–6; `extract_outcomes.py` + insan kontrolü + `test_outcomes.py` (bölüm 8.3). Betik kısmında İlayda yardım eder | Batuhan | T-01 | 1,5 sa | Orta |
| T-07 | F01 kaçırılan dersler servisi, `/missed`, testleri | İlayda | T-02, T-05 | 1 sa | Orta |
| T-08 | Yapay zekâ sağlayıcısı: canlı + demo + önbellek + yeniden deneme | İlayda | T-02 | 1,5 sa | Yüksek |
| T-09 | F03 kazanım eşleştirme: istem, servis, alıntı doğrulaması, testler | İlayda | T-06, T-08 | 1,5 sa | Yüksek |
| T-10 | F04 paket üretimi: istem, servis, şema doğrulaması | İlayda | T-09 | 1,5 sa | Yüksek |
| T-11 | ACCESS ve VISUAL kelime listeleri + 40 test cümlesi | Batuhan, Sümeyye | T-01 | 1 sa | Düşük |
| T-12 | F05 kurallar: ACCESS, VISUAL, LANGUAGE + testler | İlayda | T-11 | 1,5 sa | Orta |
| T-13 | F05 ANSWER, OUTCOME, karar kuralı (paralel çağrı) | İlayda | T-10, T-12 | 1,5 sa | Yüksek |
| T-14 | F06 paket uç noktaları ve SQLite | İlayda | T-13 | 1 sa | Orta |
| T-15 | F07 ilerleme, F10 pano verisi, F11 rehberlik, F09 veli mesajı uç noktaları | Dilara | T-14 | 1,5 sa | Orta |
| T-16 | Ekran: Bugünün dersleri | Dilara | T-03, T-04 | 1 sa | Orta |
| T-17 | Ekran: Paket inceleme (bulgu işaretleme, düzenle, onayla) | Dilara | T-16 | 1,5 sa | Orta |
| T-18 | Ekran: Öğrenci paketi ve Telafilerim | Dilara | T-03, T-04 | 1,5 sa | Orta |
| T-19 | Ekran: A4 yazdırma; siyah-beyaz baskı testi Batuhan'da | Dilara, Batuhan | T-18 | 1 sa | Düşük |
| T-20 | Bileşen: Veli mesajı önizlemesi (telefon çerçevesi) | Sümeyye | T-03 | 1 sa | Düşük |
| T-21 | `strings.ts`: tüm buton, hata, boş durum metinleri | Sümeyye | T-03 | 45 dk | Düşük |
| T-22 | Ekran: Telafi durumu panosu ve rehberlik uyarısı | Dilara | T-15 | 1 sa | Orta |
| T-23 | Demo modu kayıtları (`fixtures/`) | İlayda, Batuhan | T-14 | 45 dk | Orta |
| T-24 | Ölçüm seti 1: notlar + çapraz etiketleme | Sümeyye, Batuhan | T-06 | 2 sa | Düşük |
| T-25 | Ölçüm seti 2: temiz ve bozuk paketler | Sümeyye | T-14 | 1,5 sa | Düşük |
| T-26 | `run_eval.py`, `results.json`, `/eval/summary` | İlayda | T-24, T-25 | 1 sa | Orta |
| T-27 | README, `docs/demo-script.md`, jüri soru-cevap listesi, slayt iskeleti | Sümeyye | T-14 | 2 sa | Düşük |
| T-28A | İçerik: EBA ve MEBİ bağlantıları (issue metni bölüm 11.5) | Batuhan | T-06 | 30 dk | Düşük |
| T-28B | İçerik: PhET simülasyon kayıtları (bölüm 11.2, 11.5) | Batuhan | T-06 | 45 dk | Düşük |
| T-28C | İçerik: resmî video tespiti (bölüm 11.3, 11.5) | Batuhan | T-06 | 45 dk | Düşük |

**Eklenti görevleri (bölüm 22).** Issue'ları akşam açılır ama "Yapılacak" sütununa `v0.2-mvp` etiketinden sonra taşınır. Dalga 1 önce, Dalga 2 vakit kalırsa.

| ID | Görev | Sahibi | Önce | Süre | YZ | Dalga |
|---|---|---|---|---|---|---|
| T-29 | F26 veli mesajı şablonları (kısa ve uzun devamsızlık) + 10 örnek; suçlayıcı olmayan dil | Sümeyye | T-21 | 30 dk | Düşük | 1 |
| T-30 | F26 + F28 + F29 sunucu: veli mesajında gün sayısı, `services/ladder.py`, `/dashboard` `school_catchup[]`, `/warmup`, testler | İlayda | T-14, T-29 | 1,5 sa | Orta | 1 |
| T-31 | F27 yoklama girişi: `/attendance`, `/attendance/range`, AbsenceRange açma, testler | İlayda | T-07 | 1 sa | Orta | 1 |
| T-32 | Ekranlar: yoklama paneli, "Okulda telafi" listesi, ısınma ekranı | Dilara | T-22, T-30, T-31 | 1,5 sa | Orta | 1 |
| T-33 | Fen demo dilimi: fen ders saati, yoklama satırı, haftalık plan, fen öğretmen notu | Batuhan | T-05, T-06 | 45 dk | Düşük | 1 |
| T-34 | `SimulationCard` ve "Daha fazla öğren" kartları (rozet, atıf, A4 karşılığı) | Sümeyye | T-18, T-28B | 1 sa | Orta | 1 |
| T-35 | Fen paketi demo kaydı (`fixtures/`): canlı bir kez üret, kontrol et, kaydet | İlayda, Batuhan | T-33, T-23 | 30 dk | Orta | 1 |
| T-36 | F14 dönüş planı: `/return-plan` + öğrenci ekranındaki bölüm | İlayda (sunucu), Dilara (ekran) | T-31 | 1,5 sa | Orta | 2 |
| T-37 | F16 sesli okuma (Web Speech API, Türkçe ses yoksa düğme gizlenir) | Sümeyye | T-18 | 45 dk | Orta | 2 |
| T-38 | F15 okulda çevrimdışı paket (PWA önbelleği) | Dilara | T-18 | 1 sa | Orta | 2 |
| T-39 | Ölçüm ekranı `/eval` | Sümeyye | T-26 | 45 dk | Orta | 2 |
| T-40 | Canlıya alma: Dockerfile, tek servis, PIN ve çağrı sınırı, Render (bölüm 16.4) | Dilara (İlayda ile) | T-14 | 1 sa | Orta | Çekirdek |

P2 işler için issue açılmaz; bölüm 22'deki tabloda durur.

**Yük dengesi.** İlayda'nın görevleri kritik yoldur. Arayüz `docs/contracts/` örnekleriyle onu beklemeden ilerler. İlayda geride kalırsa T-15'i zaten Dilara alıyor; gerekirse T-26 Dilara'ya geçer. Dalga 1'de İlayda'nın işi en fazla 2,5 saattir (T-30, T-31) ve hepsi kural koddur; yapay zekâ görevi eklenmez. İlayda geride kalırsa T-31 kesilir (yoklama seed verisinden gelir) ve T-30'dan önce F28 yapılır.

## 16. Yarışma günü planı ve kuralları

### 16.1 Zaman planı

Saatler yarışmanın resmî programı gelince kaydırılır; sıra değişmez.

| Zaman | Dilara | İlayda | Batuhan | Sümeyye | Kapı |
|---|---|---|---|---|---|
| 18 Aralık akşam (en geç 24.00) | T-01, T-03 | T-02 | T-05, T-06 | T-04 | İskelet `main`'de; `/health` ve boş arayüz çalışıyor; sentetik veri commit edildi |
| 1. gün sabah | Tasarım oturumu, T-16 | T-07, T-08, T-09 | T-11, T-28A | T-11, T-21, T-24 | **Entegrasyon 1 (13.00):** not → kazanım API'den çalışıyor |
| 1. gün öğleden sonra | T-17, T-18 | T-10, T-12, T-13 | T-24 etiket, T-28C | T-24, T-20 | **Entegrasyon 2 (18.00) `v0.1-flow`:** not → paket → kapı → onay ekranda; canlı adreste ilk deneme (T-40) |
| 1. gün akşam | T-15, T-19, T-22 | T-14, T-23 | T-19 baskı, T-23, T-33 | T-25, T-27, T-29 | **Entegrasyon 3 (22.00) `v0.2-mvp`:** tüm P0, demo modu dahil; canlı adres güncel |
| 1. gün gece (22.00–01.00) | T-32 | T-30, T-31 | T-28B, T-35 | T-34 | **Entegrasyon 3,5 (01.00) `v0.3-plus`:** Dalga 1 bayrakları açık; bayraklar kapalıyken çekirdek demo hâlâ çalışıyor |
| 2. gün sabah | T-36 ekran, T-38, hata | T-26, T-36 sunucu | Duman testi, katalog kontrolü | T-37, T-39, slaytlar | **Entegrasyon 4 (11.00): kod dondurma** |
| Kod dondurmadan sonra | Prova, demo kaydı | Yalnız kritik hata | Duman testi | Sunum provası | `v1.0-demo` |

### 16.2 Ekip ritmi

- **Açılış (15 dk, 1. gün başında):** Herkes kendi issue'larını panoda görür; sorular o an sorulur.
- **Durum toplantısı (her 3 saatte 10 dk, ayakta):** Herkes üç cümle söyler: ne bitti, ne yapıyorum, nerede takıldım. Engel varsa çözümün sahibi o an belirlenir.
- **20 dakika kuralı:** 20 dakika ilerleyemeyen gruba yazar. Sessiz beklemek en pahalı hatadır.
- **Mesajlaşma:** Teknik sorular issue yorumuna (kalıcı ve aranabilir); acil durum WhatsApp grubuna. Gruba anahtar, şifre, kişisel veri yazılmaz.
- **Entegrasyondan 30 dk önce:** Herkes açık PR'ını incelemeye hazır hale getirir; bitmeyen iş bir sonraki kapıya kalır; yarım kod `main`'e girmez.
- **Kod dondurmadan sonra:** Yalnız demoyu bozan hata düzeltilir, o da PR ile.
- **Uyku:** 18 Aralık gecesi plana dahildir. 1. gün gecesi Dalga 1 en geç 01.00'de kesilir; bitmeyen iş Dalga 2'ye kalır ya da yol haritasına geçer. En az 4 saat uyku planlanır; vardiyalı uyunabilir (iki kişi uyurken iki kişi çalışır).
- **Dalga kuralı:** Dalga 1, `v0.2-mvp` etiketi atılmadan başlamaz. Dalga 2, `v0.3-plus` atılmadan başlamaz. Her eklenti kendi `FEATURE_*` bayrağının arkasındadır; sorun çıkarsa bayrak kapatılır, kod geri alınmaz.

### 16.3 Sunum rolleri

| Bölüm | Süre (yaklaşık) | Konuşan |
|---|---|---|
| Problem ve tek çocuk hikâyesi (mevsimlik işten geç dönen ya da kaza geçiren çocuk) | 30 sn | Sümeyye |
| Neden mevcut sistem yetmiyor (e-Okul, EKİP, evde eğitimin 12 hafta sınırı) | 20 sn | Batuhan |
| Canlı demo | 90 sn | Dilara (ekran), İlayda (anlatım) |
| Sayılar: doğruluk ve güven aralığı | 30 sn | İlayda |
| Eşitlik, gizlilik, MEB ile yol haritası | 30 sn | Dilara |

Herkesin söz alması jüriye ekip olduğumuzu gösterir. Süre yarışma kurallarına göre uyarlanır.

### 16.4 Canlıya alma (yarışma sırasında herkese açık adres)

**Karar.** Tek servis: FastAPI hem API'yi (`/api/v1`) hem de derlenmiş arayüzü aynı adresten sunar. Tek adres, CORS ayarı yok, ortam değişkenleri tek yerde. Yayın için Render'da Docker servisi kullanılır.

| Konu | Karar | Neden |
|---|---|---|
| Paketleme | Kökte `Dockerfile`: 1. aşama Node 20 ile `frontend` derlenir; 2. aşama Python 3.12 ile sunucu kurulur, derlenmiş arayüz kopyalanır | Tek imaj, yerelde de aynı çalışır |
| Arayüzü sunma | FastAPI'nin tek sayfa uygulama desteği (`app.frontend`, FastAPI 0.138.0 ve sonrası) ya da `StaticFiles` + her yolu `index.html`'e düşüren yol. `/api/v1` önce tanımlanır | İstemci tarafı rotalar (`/teacher/...`) yenilemede 404 vermez |
| Barındırma | Render web servisi (Docker). Ücretsiz planda servis 15 dakika trafik almazsa uyur ve uyanması yaklaşık bir dakika sürer; dosya sistemi kalıcı değildir | Yarışma 2 gün; maliyet en az |
| Uyuma sorunu | Sunumdan 10 dakika önce adres açılır ve sekme açık bırakılır. Ekip isterse yarışma süresince ücretli en küçük plana geçer (ücret saniye bazında hesaplanır) ve bitince geri döner | Jüri bir dakika beklemez |
| Veritabanı | SQLite her açılışta seed verisinden kurulur; demo paketleri `fixtures/`'tan gelir | Kalıcı disk gerekmez; her yeniden başlatma temiz demo demektir |
| Ortam değişkenleri | Render panelinde gizli değişken olarak: `AI_PROVIDER`, `AI_API_KEY`, `MODEL_*`, `DEMO_MODE`, `FEATURE_*`, `LIVE_PIN`. Repoya ve sohbete girmez | Değişmez kural 1 |
| Anahtar koruması | Canlı adres herkese açık olduğu için yapay zekâ çağıran uç noktalar (`/packages/generate`, `PUT /packages/{id}`) `X-Live-Pin` başlığı ister; PIN yoksa yalnız önbellek ve demo kayıtları döner. Ayrıca sunucu tarafında dakika başına çağrı sınırı (`LIVE_RATE_PER_MIN`, varsayılan 10) | Bağlantıyı bulan herkes kredimizi harcayamaz |
| Sağlık kontrolü | Render sağlık yolu: `/api/v1/health` | Bozuk sürüm yayına girmez |
| Ne zaman yayınlanır | Otomatik yayın kapalı. Dilara her entegrasyon kapısında etiketi atınca "Manual Deploy" yapar. İlk deneme Entegrasyon 2'de (`v0.1-flow`), sürprizler erken çıksın | `main`'e her birleştirmede yeniden başlama olmaz |
| B planı | Yayın bozulursa sunum Dilara'nın bilgisayarından, aynı etiketle ve demo moduyla | Bölüm 20 |

**Görev.** T-40 Canlıya alma: `Dockerfile`, tek servis sunumu, PIN ve çağrı sınırı, Render kurulumu, duman testi canlı adreste. Sahibi Dilara (PIN ve sınır kodu İlayda ile), Entegrasyon 2'de ilk deneme, Entegrasyon 3'te kalıcı. Süre 1 saat; YZ Orta.

## 17. Yapay zekâ araçları ve limit yönetimi

İki ayrı limit var: ekibin kod yazarken kullandığı araçların limiti ve ürünün kendi API limiti. İlke: güçlü model yalnız düşünmenin pahalı olduğu işe, hızlı ve ucuz model tekrar eden işe.

### 17.1 Görev seviyesine göre model

| Seviye | Ne için | Claude | Codex | Diğer araçlar (Antigravity vb.) |
|---|---|---|---|---|
| Yüksek | Mimari karar, istem dosyaları, kalite kapısı mantığı, yapay zekâ sağlayıcısı, çözülemeyen hata, kritik PR incelemesi | En güçlü model (Opus sınıfı) | Yüksek akıl yürütme ayarı | Model seçicideki en güçlü model |
| Orta | Özellik uygulama, ekran, uç nokta, test yazma | Varsayılan model (Sonnet sınıfı) | Orta akıl yürütme | Varsayılan model |
| Düşük | JSON veri, metin düzeltme, şablon kod, commit mesajı, küçük stil | Hızlı model (Haiku sınıfı) | Düşük akıl yürütme | En hızlı model |

Bölüm 15'teki "YZ" sütunu bu tabloya göre seçilmiştir. Araçların model adları ve limitleri değişebilir; seviye mantığı değişmez.

### 17.2 Limit kuralları

1. **Bir oturum = bir issue.** Issue bitince yeni oturum. Uzayan sohbet her mesajda daha çok limit yer.
2. **Bağlamı kısa ver:** `AGENTS.md` + bu belgenin ilgili bölümü + issue metni + dokunulacak dosyalar. Tüm repoyu yapıştırma.
3. **Önce plan, sonra kod.** Yanlış yönde yazılmış kod en büyük israftır.
4. **Küçük değişiklik iste:** "Yalnız `services/matching.py` ve testini değiştir."
5. **Hata çıktısını kısalt:** son 30 satır ve çalıştırılan komut.
6. **Aynı soruyu iki araca paralel sorma.**
7. **Kodu çalıştırmadan commit etme;** testleri kendin çalıştır.
8. **Yedek araç:** Biri dolunca aynı issue öteki araçta, aynı bağlamla sürer.
9. **Yüksek seviyeyi koru:** Gün başında kimin hangi işte yüksek seviye kullanacağı bellidir (aşağıda); diğer işlerde kullanılmaz.

| Kişi | Ana araç | Yüksek seviye ne zaman | Not |
|---|---|---|---|
| Dilara | Claude | Tasarım oturumu, entegrasyon hataları, PR incelemesi | Ekranlarda orta |
| İlayda | Kendi tercihi | T-08, T-09, T-10, T-13 | Kritik yol; limiti önceliklidir |
| Batuhan | Ücretsiz ya da düşük seviye | Gerekmez | Üretilen JSON satır satır kontrol edilir |
| Sümeyye | Ücretsiz ya da düşük/orta | Gerekmez | Metin ve basit bileşen |

### 17.3 Ürünün API limiti

- Geliştirme demo modunda yapılır (`DEMO_MODE=1` varsayılan). Canlı çağrı yalnız yapay zekâ görevini yazan kişi ve entegrasyon testleri yapar.
- Önbellek: aynı girdi ikinci kez çağrılmaz.
- Paket başına en fazla 6 çağrı: eşleştirme 1 + üretim 1 + konu kontrolü 1 + bağımsız çözüm en fazla 3. Kuralla hesaplanan sorularda bağımsız çözüm çağrılmaz.
- `MODEL_GENERATE` ve `MODEL_CHECK` ayrıdır; ölçümde yeterli çıkarsa kontroller daha küçük modelle yapılır.
- Ölçüm setleri dondurulduktan sonra bir kez çalışır; sonuçlar önbellekte kalır.
- API anahtarı yalnız Dilara'nın bilgisayarındaki `backend/.env` dosyasında; İlayda geliştirmede kendi anahtarını kullanır. Anahtar sohbet, issue ya da ekran görüntüsüyle paylaşılmaz.

### 17.4 AGENTS.md, CLAUDE.md ve skill'ler: neden ve nasıl

- **AGENTS.md** araçtan bağımsız ortak talimattır; Codex gibi araçlar repo kökündeki bu dosyayı okur. Kendiliğinden okumayan araçta oturumun başına yapıştırılır.
- **CLAUDE.md** Claude Code'un otomatik okuduğu dosyadır; içinde `@AGENTS.md` satırı AGENTS.md'yi içeri alır, böylece kurallar tek yerde kalır.
- **Skill'ler** (`.claude/skills/`) Claude Code'un ihtiyaç anında yüklediği iş tarifleridir: `yetis-gorev` (issue'dan PR'a akış), `yetis-istem` (istem değişikliği), `yetis-veri` (veri dosyaları).
- **Görev kartları** (`docs/gorev-kartlari.md`) her kişinin oturumu nasıl başlatacağını yazar.
- Bu dosyalar repoda durur ve PR ile güncellenir; PDF'teki kopyaları (Ekler) yalnız okumak içindir.

## 18. Yarışmada gelecek ek isteklere hazırlık

| Gelebilecek istek | Nereye eklenir | Kod değişikliği |
|---|---|---|
| Yeni bir denetim | `services/quality/` altında `Check` arayüzünü uygulayan dosya; `gate.py` listesine kayıt | Arayüz `checks` dizisini genel çizdiği için arayüze dokunulmaz |
| Başka ders ya da sınıf | `outcomes.json`, `timetable.json`, `content_catalog.json` | Yalnız veri; istemler ders ve sınıfı parametre alır |
| Yeni dağıtım kanalı | `distribution.py` içinde yeni fonksiyon + önizleme bileşeni | Küçük |
| Yeni okuma düzeyi ya da dil | `reading_level` parametresi ve istem | Küçük; çeviri doğruluğu riski söylenir |
| Özelliği açıp kapatma | `config.py` içinde `FEATURE_*` bayrakları | Yok |
| Arayüz metni | `strings.ts` | Yok |

### 18.1 Organizatör ve jüri beklentileri

Yarışma başında organizatörün açıkladığı beklentiler ve puanlama ölçütleri ilk 30 dakika içinde aşağıdaki tabloya yazılır (`docs/beklentiler.md`, Dilara). Her beklenti var olan bir özelliğe ya da bir CR'ye bağlanır; hiçbir beklenti açıkta kalmaz.

| Beklenti ya da ölçüt (organizatörün sözleriyle) | Karşılayan özellik ya da bölüm | Durum | Sunumda nerede |
|---|---|---|---|
| ör. "Yapay zekâ çözümün merkezinde olmalı" | F03–F05, bölüm 10, ölçüm ekranı | Var | Canlı demo + sayılar |
| ör. "Çalışan prototip ve canlı adres" | T-40, bölüm 16.4 | Var | Sunumun başında adres |
| ... | ... | Var / CR açılacak / Yol haritası | ... |

Yarışma sırasında gelen yeni istekler aynı tabloya eklenir ve aşağıdaki süreçle karara bağlanır.

**Değişiklik isteği süreci.** (1) Dilara isteği `change-request` etiketli issue olarak yazar (CR-01). (2) Dilara ve İlayda 10 dakikalık etki analizi yapar. (3) Karar: kod dondurmaya en az 2 saat var ve iş 2 saatten kısaysa "şimdi yap"; değilse "demo düzeyinde yap" (arayüzde gösterilir, arkası kayıtlı veriyle; sunumda söylenir) ya da "yol haritasına koy". (4) Yapılacaksa normal PR süreci. MVP'yi riske atan istek kod dondurmadan sonra yapılmaz.

### 18.2 Jürinin muhtemel soruları

| Soru | Cevap |
|---|---|
| Öğretmen not yazmazsa? | Haftalık plandaki konu kullanılır; paket "tahmini konu" olur ve öğretmen onayı yine gerekir |
| Yapay zekâ yanlış üretirse? | Kalite kapısı beş kontrol yapar, yakalama oranını ölçüyoruz; öğretmen onayı olmadan paket çocuğa gitmez |
| Evinde internet yoksa? | Okulda çevrimdışı paket, A4 çıktı, veliye SMS |
| Kişisel veri? | Yapay zekâya öğrenci bilgisi gitmez; devamsızlık nedeni tutulmaz; demo tamamen sentetik |
| MEBİ'den farkı ne? | MEBİ öğrencinin aramasını bekler; Yetiş devamsızlıktan tetiklenir ve interneti olmayan çocuğa da ulaşır |
| Ölçeklenir mi? | Paket ders saati başına bir kez üretilir; maliyet öğrenci sayısıyla değil ders saati sayısıyla artar |
| Öğrenme kazancını ölçtünüz mü? | Hayır; iki günde ölçülemez. Bir okulda bir dönemlik pilotla ölçmeyi planlıyoruz |
| Paket gerçek dersin yerini tutar mı? | Tutmaz; tutmaya çalışmıyor. Paket bir sonraki derse köprüdür. Paketi bitiremeyen çocuk okulda öğretmenle 15 dakikaya, uzun devamsızlıkta rehberliğe çıkar (telafi merdiveni). Isınma soruları bütün sınıfa yarar |
| MEB'in EKİP programı zaten var | EKİP devamsızlık riskini izliyor ve önlemeye çalışıyor; Yetiş kaçırılan dersi geri getiriyor. Rakip değil tamamlayıcı; rehberlik uyarımız EKİP'in risk takibini besleyebilir |
| Mevsimlik işçi çocuğunun telefonu bile yok | Bu yüzden A4 ve okulda telafi var. Dönüş planı haftalarca uzak kalan çocuğun neyi hangi sırayla telafi edeceğini öğretmene verir |
| Gerçek öğrenci verisiyle denediniz mi? | Hayır, bilerek. Çocuk verisi izinsiz kullanılmaz. Yapı e-Okul ve Maarif ile aynı; pilot için izin süreci yazılı (bölüm 8.4) |
| EBA videolarını neden gömmediniz? | EBA ve MEBİ giriş ister ve herkese açık gömme yolu yok; izinsiz çerçeveleme yapmayız. Bağlantı veririz; PhET'i lisansına uyarak gömeriz |
| Bu bir yapay zekâ projesi mi, yoklama uygulaması mı? | Yoklama kısmı bilerek kuraldır. Yapay zekâ notu kazanıma bağlar, çocuğun okuyacağı paketi üretir ve paketi denetler; üçünün doğruluğunu ölçüyoruz |


## 19. Eleştirel inceleme: projeye bir rakip gözüyle saldırı

Bu bölüm projeyi yenmek isteyen bir jüri üyesi ya da rakip gibi okur. Her saldırının yanında planda aldığımız önlem yazılıdır. Sunumdan önce ekip bu tabloyu birlikte okur.

| # | Saldırı | Neden ciddi | Planda aldığımız önlem |
|---|---|---|---|
| 1 | "Bu bir yapay zekâ projesi değil, yoklama uygulaması." | Tema yapay zekâ; jüri ilk bunu sorar | Yoklama kısmı bilerek kural. Yapay zekânın üç işi (eşleştirme, üretim, denetim) ayrı ayrı gösterilir ve doğrulukları ölçülür (bölüm 13) |
| 2 | "Öğretmen her ders not yazmaz." | Benimsenme riski | Not isteğe bağlı ve tek cümle; yalnız devamsız olan derslerde istenir; yoksa haftalık plan ve "tahmini konu" |
| 3 | "Tek cümleden üretilen özet yüzeysel ve uydurma olur." | Çocuğa yanlış bilgi | Üretim, programdan aynen alınmış kazanım metnine ve nota dayanır; 180 kelime sınırı; kalite kapısı; öğretmen onayı |
| 4 | "Kalite kapısını kendiniz yazıp kendiniz ölçtünüz." | Sayıların güvenilirliği | Setler dondurulur; etiketleri kuralları yazmayan kişiler koyar; güven aralığı ve üç kuralı; temel yöntemle karşılaştırma; eşik ayarı ayrı alt sette |
| 5 | "Her şey sahte; gerçek veri yok." | İnandırıcılık | Sentetik ama gerçekçi veri; kazanımlar programdan aynen ve kaynaklı; ekranda "simüle edildi" açıkça yazılı; öğretmen anketinden gelen notlar ayrı alt grup |
| 6 | "En dezavantajlı çocuk yine ulaşamaz." | Tema eşitlik | A4, okulda çevrimdışı, veliye SMS; uzun devamsızlıkta içerik yerine insan (rehberlik uyarısı). "Video okuldan kopmuş çocuğu geri getirmez" bunu biz söyleriz |
| 7 | "İki gün için kapsam fazla." | Yarım demo | Çekirdek demo ve kesme sırası tanımlı (bölüm 6.2); P1 yalnız P0 bitince |
| 8 | "İki kişi kritik yolu taşıyor." | Tek nokta arızası | Sözleşme önce sabitlenir, arayüz beklemez; T-15 ve T-26 Dilara'ya geçebilir; ekranlar 8'e indirildi (veli önizlemesi paket incelemenin içinde) |
| 9 | "Demo yavaş; jüri 40 saniye bekler." | Demonun etkisi | Kontroller paralel; aşamalar ekranda akar; demo paketi önceden üretilmiş ve önbellekte; demo modu yedek |
| 10 | "MEB bunu bir haftada yapar." | Özgünlük | Rakip değil ortak: MEB'in iki sistemi arasındaki boşluğu gösteren çalışan bir prototip. Ayırıcı olan, denetlenmiş içerik ve internetsiz tasarım |
| 11 | "Veliye SMS gizlilik sorunu." | KVKK | Yalnız önizleme; gerçekte MEB'in var olan bildirim kanalından ve velinin izniyle; devamsızlık nedeni hiç yok |
| 12 | "GitHub kuralları kâğıt üzerinde kalır." | Düzen bozulur | Korumalı dal, zorunlu inceleme, CI; korumalı dal için repo herkese açık ya da Pro hesap (bölüm 14.2) |
| 13 | "Videoları EBA'dan gömün." | Beklenti | İzinsiz gömme ve veri çekme yapmayız; bağlantı veririz; PhET'i lisansına uyarak gömeriz; gerçek entegrasyon MEB ile |
| 14 | "Öğrenci paketi açmaz." | Etki | Kısa paket, kâğıt seçeneği, veliye bildirim (veliye bilgi vermenin devamsızlığı azalttığına dair kanıt var); 2 iş günü açılmayan paket okulda telafi listesine düşer (F28); kullanım oranı pilotta ölçülür |
| 15 | "Telafi paketi gerçek dersin yerini tutmaz; sürekli devamsız çocuk paketi de bitiremez." | Ürünün temel varsayımına saldırı | Kabul ediyoruz ve tasarım buna göre: telafi merdiveni (paket → okulda 15 dk → rehberlik, bölüm 4.2); paket köprüdür; ısınma soruları bütün sınıfa (F29); dönüş planı uzun devamsızlıkta sıralı yol verir (F14) |
| 16 | "MEB'in EKİP programı aynı işi yapıyor." | Özgünlük | EKİP riski izler ve önlemeye çalışır; kaçırılan dersin içeriğini öğrenciye ulaştırmaz (haberlerde böyle bir bileşen yok). Yetiş tamamlayıcıdır |
| 17 | "Mevsimlik işçi çocuğu için uygulama anlamsız." | Tema eşitlik | Hedef ilk önce uygulama değil öğretmen ve okul: A4, okulda telafi, dönüş planı. Uygulama yalnız kanallardan biri |
| 18 | "Eklentilerle sistem karmaşıklaştı." | Bakım ve demo riski | Eklentilerin hiçbiri yeni yapay zekâ görevi eklemez; hepsi kural ve sorgu; her biri bayrak arkasında; bayraklar kapalıyken çekirdek demo testle doğrulanır |

**Saldırılardan çıkan plan değişiklikleri (bu sürüme işlendi):**

- Kazanımlar uydurma demo metni yerine Maarif programından aynen ve kaynaklı alınır (T-06).
- Veli mesajı önizlemesi ayrı ekran yerine paket inceleme ekranının içinde; ekran sayısı 8.
- Kalite kapısının yapay zekâ kontrolleri paralel çalışır; demo paketi önceden üretilir.
- Çekirdek demo ve kesme sırası yazıldı.
- Sunumda "neyi ölçmedik" açıkça söylenir.
- Demo sınıfı 6/A; demo konusu gerçek ve güncel kazanım MAT.6.1.2 (bölünebilme); ANSWER kuralı bölünebilme kalıbını hesaplar.
- Telafi merdiveni, veli mesajında gün sayısı, yoklama girişi, ısınma ve fen simülasyonu Dalga 1 olarak planlandı (bölüm 22).

## 20. Riskler ve B planları

| Risk | Olasılık | Etki | Önlem | B planı |
|---|---|---|---|---|
| Yarışma alanında internet yok ya da yavaş | Orta | Yüksek | Demo modu P0 | Demo modunda sunum, rozet "Demo"; o da olmazsa ekran kaydı |
| Ürün API limiti biter | Düşük | Yüksek | Önbellek, çağrı bütçesi, geliştirme demo modunda | İkinci anahtar ya da demo modu |
| Kod aracı limiti biter | Orta | Orta | Bölüm 17 kuralları | Yedek araç, aynı bağlam |
| Yapay zekâ yanıtı şemaya uymuyor | Orta | Orta | Katı istem, bir yeniden deneme, şema doğrulaması | Demo senaryosu için kayıtlı yanıtlar |
| Kalite kapısı çok yanlış alarm veriyor | Orta | Orta | T-11 test cümleleri, ölçüm seti 2 | Eşik ayarı ayrı alt sette |
| Kritik yolda gecikme | Orta | Yüksek | Sözleşme önce; arayüz beklemez | Görev aktarımı; P1 kısılır |
| Birleştirme çakışması | Orta | Orta | Klasör sahipliği, küçük PR, sık rebase | Dosya sahibi çözer |
| Birinci sınıf arkadaşlar takılır | Orta | Düşük | Örnekli issue'lar, 20 dk kuralı | 10 dk eşli çalışma |
| Demo bilgisayarı sorun çıkarır | Düşük | Yüksek | Temiz kurulum testi | İlayda'nın bilgisayarında aynı etiket |
| Bağlantı verilen sayfa açılmaz | Orta | Düşük | Demo sabahı kontrol | Paket bağlantısız da tam çalışır |
| Yazıcı yok | Yüksek | Düşük | Baskı önizlemesi | Önceden basılmış A4 jüriye verilir |
| Canlı adres uyuyor ya da açılmıyor | Orta | Orta | Sunumdan 10 dk önce açılır; gerekirse ücretli plan (bölüm 16.4) | Dilara'nın bilgisayarından aynı etiket |
| Canlı adresten yabancılar yapay zekâ kredisi harcar | Düşük | Orta | `X-Live-Pin` ve çağrı sınırı | Anahtar Render panelinden değiştirilir |

## 21. Kararlar ve açık sorular

**Verilen kararlar (18 Aralık gece).**

| Konu | Karar | Gerekçe |
|---|---|---|
| Kademe ve sınıf | 6. sınıf (ortaokul) | Bölüm 4.1 |
| Ders | Matematik çekirdek (P0), fen eklenti (P1, Dalga 1) | Matematikte cevap kuralla doğrulanır; fen PhET ile laboratuvar eşitsizliğine cevap verir |
| Demo kazanımları | MAT.6.1.2 ve FB.6.6.1 | Gerçek, güncel, doğrulanmış kodlar |
| Eklentiler | Dalga 1: F26, F27, F28, F29, F30; Dalga 2: F14, F16, F15, F18 ekranı; P2 ve yol haritası ayrı | Bölüm 22 ve 23 |
| Gerçek öğrenci verisi | Kullanılmaz | Bölüm 8.4 |
| Rehberlik eşiği | 5 ders günü (`GUIDANCE_THRESHOLD_DAYS`) | Yapılandırılabilir; pilotta okulla belirlenir |

**Açık sorular.** Cevaplanınca ilgili bölüm ve repo dosyaları güncellenir. İlk üçü bu akşam cevaplanmalı.

- Yarışmanın resmî programı (organizatörden): kodlamanın başlama ve bitiş saati, sunum saati ve süresi, teslim biçimi (GitHub bağlantısı, video, canlı adres), puanlama ölçütleri. Zaman planı ve sunum buna göre kaydırılır (bölüm 16, 18.1)
- Üründe hangi yapay zekâ sağlayıcısı (ör. Claude, OpenAI, Gemini) ve kimin hesabından, kimin kredisiyle; canlı adreste de bu anahtar kullanılır (bölüm 7, 16.4, 17)
- Herkesin GitHub kullanıcı adı (Dilara'da var; repo kurulurken CODEOWNERS'a yazılır); bilgisayarlarda git, Python 3.12 ve Node 20 kurulu mu (bölüm 14)
- Batuhan ve Sümeyye'nin bildiği diller ve kod araçları (bölüm 15, 17)
- Yarışma alanında internet ve yazıcı (bölüm 20)
- Proje adı "Yetiş" kalıyor mu
- e-Okul ders bazında işlenen konuyu kaydediyor mu (bir öğretmene sorulacak)
- MEBİ ve EBA'da kararlı konu adresi var mı (T-28A)

## 22. Eklentiler: öncelik, iş yükü ve uygulama planı

Bu bölüm P0 bittikten sonra eklenecek özellikleri sıralar ve her birinin nasıl yapılacağını yazar. Yapay zekâ araçları bir eklenti görevi aldığında önce bu bölümü okur.

**Kurallar.**

1. Hiçbir eklenti P0 `main`'e girmeden (`v0.2-mvp`) başlamaz.
2. Her eklenti bir `FEATURE_*` bayrağının arkasındadır (varsayılan kapalı). Sorun çıkarsa bayrak kapatılır; kod geri alınmaz. Bayraklar kapalıyken çekirdek demo testle doğrulanır.
3. Hiçbir eklenti yeni bir yapay zekâ görevi ya da yeni bir istem eklemez. Hepsi kural, sorgu ya da var olan görevlerin yeniden kullanımıdır. Böylece limit ve doğrulama yükü artmaz.
4. Hiçbir eklenti devamsızlığın nedenini sormaz, tutmaz, tahmin etmez.
5. Sıra: değer yüksek ve iş az olan önce. Dalga 1 bu gece (1. gün gecesi) hedeflenir; Dalga 2 vakit kalırsa; P2 ve yol haritası sunumda anlatılır.

### 22.1 Öncelik sırası

| Sıra | Eklenti | Değeri ve dayanağı | İş yükü | Dalga | Görev ve bayrak |
|---|---|---|---|---|---|
| 1 | F28 Telafi merdiveni: okulda telafi listesi | En sert eleştiriye cevap; evde desteği olmayan çocuğa okulda insan. Dayanak: ders saatleri içindeki ve öğretmenle yapılan destek daha etkili (Nickow vd.) | Az | 1 | T-30, T-32; `FEATURE_LADDER` |
| 2 | F26 Veli mesajında gün sayısı ve konular | Telafiden önlemeye geçiş. Dayanak: veli devamsızlığı düşük tahmin ediyor; kişiye özel bilgi kronik devamsızlığı azalttı (Rogers ve Feller) | Çok az | 1 | T-29, T-30; `FEATURE_PARENT_ABSENCE_COUNT` |
| 3 | F27 Yoklama girişi ve tarih aralığı | Ürün e-Okul bağlantısı olmadan bir okulda kullanılabilir; mevsimlik işten dönen çocuk girilebilir. Dayanak: geç başlama ve erken ayrılma süreleri (Eğitim-Sen) | Az | 1 | T-31, T-32; `FEATURE_MANUAL_ATTENDANCE` |
| 4 | F30 Fen paketi ve PhET | Laboratuvar eşitsizliğine somut cevap; ikinci ders sistemin genelliğini gösterir. Dayanak: PhET ticari olmayan eğitim kullanımı ve atıf koşulları | Az-orta (çoğu veri) | 1 | T-28B, T-33, T-34, T-35; `FEATURE_CONTENT_LINKS` |
| 5 | F29 Derse dönüş ısınması | Devamsız çocuk sınıfta yalnız kalmaz; bütün sınıfa 2 dakikalık tekrar. Var olan onaylı soruları kullanır | Çok az | 1 | T-30, T-32; `FEATURE_WARMUP` |
| 6 | F18 Ölçüm ekranı | Jüriye doğruluk sayıları (bölüm 13) | Az | 2 | T-39 |
| 7 | F14 Dönüş planı | Haftalarca uzak kalan çocuğa sıralı yol. Dayanak: kesintili öğrenim birikimli öğrenmeyi engelliyor (Uysal vd.) | Orta | 2 | T-36; `FEATURE_RETURN_PLAN` |
| 8 | F16 Sesli okuma | Okuma güçlüğü ve görme yetersizliği | Az | 2 | T-37; `FEATURE_TTS` |
| 9 | F15 Okulda çevrimdışı paket (PWA) | İnternet kesilse de okul cihazında açılır | Orta | 2 | T-38; `FEATURE_OFFLINE` |

**Sunum eklentisi (kod yok).** "EKİP'i tamamlıyoruz" çerçevesi: EKİP devamsızlık riskini izler, Yetiş kaçırılan dersi geri getirir; rehberlik uyarımız EKİP'in risk takibini besleyebilir. Entegrasyon varmış gibi konuşulmaz.

### 22.2 Dalga 1 tarifleri

**F28 Telafi merdiveni.**

- Dosya: `backend/app/services/ladder.py`; fonksiyon `compute_ladder(progress_rows, absent_days, today, cfg) -> list[LadderItem]`. Saf fonksiyon; veritabanı bilmez.
- Kural (sırayla, ilk uyan): devamsız gün ≥ `GUIDANCE_THRESHOLD_DAYS` → level 3 `threshold`; `state == stuck` → level 2 `stuck`; `state == not_started` ve paket onayından bu yana ≥ `LADDER_NOT_STARTED_DAYS` (2) iş günü → level 2 `not_started_2_days`; dönüş planında 5'ten sonraki kazanım → level 2 `beyond_return_plan`. `done` olan paket listede yer almaz.
- API: `/dashboard` yanıtına `school_catchup[]` eklenir (bayrak açıksa). Her satır: öğrenci, paket, ders, konu, `level`, `reason`, takılınan soru.
- Ekran: panoda "Okulda telafi" bölümü; satırda neden Türkçe yazar ("2 gündür başlamadı", "9 ile bölünebilme sorusunda takıldı"). Renk tek başına bilgi taşımaz.
- Kabul: bölüm 13'teki F28 testleri; demo senaryosu adım 9.

**F26 Veli mesajında gün sayısı ve konular.**

- Dosya: `backend/app/services/distribution.py` içindeki veli mesajı fonksiyonu. Yeni alan `absent_days_this_month`: o ay içinde öğrencinin en az bir ders saatinde devamsız olduğu gün sayısı; yoklamadan sayılır.
- Şablon (Sümeyye T-29'da kesinleştirir, `strings` değil sunucu şablonu olarak `distribution.py` yanındaki `parent_templates.py`): "Sayın veli, {ad} bu ay {gün} gün derslere katılamadı. Kaçırdığı konular: {konu} ({ders}). Telafisi hazır: uygulamada, okulda ya da kâğıtta. Sorunuz için sınıf öğretmenine ulaşabilirsiniz."
- Sınırlar: en fazla 300 karakter; en fazla 3 konu (fazlası "ve 2 konu daha"); "neden", "mazeret", "yine" gibi suçlayıcı ya da neden soran kelime yok (test).
- Kabul: gün sayısı yoklamayla aynı; şablon testleri; demo senaryosu adım 10.

**F27 Yoklama girişi.**

- Dosya: `backend/app/services/attendance.py` içinde `record_absence(...)` ve `expand_range(student_id, from_date, to_date, timetable) -> list[Attendance]`.
- Kural: aralıktaki pazartesi–cuma günleri; yalnız öğrencinin sınıfının programındaki ders saatleri; aynı (tarih, ders saati, öğrenci) ikinci kez eklenmez; resmî tatiller bu sürümde dikkate alınmaz (bilinen sınır, README'de yazar).
- API: `POST /attendance`, `POST /attendance/range` (bölüm 9). Kayıt `source: manual`.
- Ekran: öğretmen ekranında ders saati satırında öğrenci seçerek işaretleme; "Uzun devamsızlık gir" penceresi: öğrenci, başlangıç ve bitiş tarihi. Neden alanı yoktur.
- Kabul: bölüm 13'teki F27 testleri; seed verisiyle aynı ekran akışı bozulmaz.

**F30 Fen paketi ve PhET.**

- Veri: T-06 fen kazanımları (FB.6.6.1 dahil); T-33 fen ders saati (ör. `WED-3-6A`), bir yoklama satırı, haftalık plan, örnek öğretmen notu ("İletken ve yalıtkan maddeler, basit devre deneyi"); T-28B PhET kaydı (bölüm 11.2 adımları).
- Kod: üretim ve kalite kapısı aynıdır; ACCESS'e fen kuralı eklenir (evde deney emri FAIL, bölüm 10.3). Arayüzde `SimulationCard` (T-34).
- Demo: fen paketi canlı bir kez üretilir, kontrol edilir ve `fixtures/` altına kaydedilir (T-35).
- Kabul: demo modunda fen paketi açılır; PhET kartı ve atıf görünür; internet yokken kart "İnternet gerekir" der, paket çalışır.

**F29 Derse dönüş ısınması.**

- Dosya: `backend/app/services/warmup.py`; o sınıf ve ders için verilen tarihten önceki en son onaylı paketin soruları.
- API: `GET /warmup`. Ekran: tam ekran, büyük yazı, soru soru ilerleme, "Cevabı göster" düğmesi. Öğrenci adı görünmez (devamsız çocuk sınıf önünde işaretlenmez).
- Kabul: bölüm 13'teki F29 testi; demo senaryosu adım 12.

### 22.3 Dalga 2 tarifleri

**F14 Dönüş planı.** `services/return_plan.py`: aralıktaki kaçırılan ders saatleri → haftalık plandaki `outcome_ids` → tekilleştir → (ders, `order`) sırası. MEB metninde geçen önkoşul listede yoksa başa eklenir. İlk `RETURN_PLAN_PACKAGES` (5) kazanım için paket var olan üretim akışıyla haftalık plan konusundan üretilir ("tahmini konu" etiketi, öğretmen onayı zorunlu); kalanı merdivende level 2. Çağrı bütçesi: önbellek ve demo kaydı; canlıda en fazla 5 paket.

**F18 Ölçüm ekranı.** `/eval`: iki ölçüm seti için doğruluk, güven aralığı, yanlış alarm; sayılar `eval/results.json`'dan; "neyi ölçmedik" kutusu.

**F16 Sesli okuma.** Web Speech API; tarayıcıda Türkçe ses yoksa düğme gizlenir; yalnız özet ve sorular okunur.

**F15 Okulda çevrimdışı paket.** PWA önbelleği: onaylı paket ve öğrenci ekranı okul cihazında önbelleğe alınır; ilerleme internet gelince gönderilir. Zaman yetmezse kesilir; A4 aynı ihtiyacı karşılar.

### 22.4 P2 (vakit kalırsa; issue açılmaz)

| ID | Eklenti | Değeri | Not |
|---|---|---|---|
| F25 | Ders arkadaşı | Akran desteği düşük maliyetle yüksek etki gösteriyor (EEF) | Öğretmen olmayan destek daha zayıf (Nickow vd.); arkadaş paketle ve öğretmen kontrolünde çalışır. Eşleştirmeyi öğretmen yapar; hep aynı öğrenciye yük binmez |
| F32 | Bir hafta sonra tek tekrar sorusu | Aralıklı tekrar | Var olan soruların biri; kural |
| F33 | Öğretmenin sesli notu | Öğretmen yükü azalır | Tarayıcının Türkçe tanıma kalitesi önce denenir |
| F34 | Veli için sesli mesaj | Okuma güçlüğü olan veli | Kanıt karışık; yazılı mesaj da işe yarayabiliyor |
| F19–F24 | Bölüm 6.1'deki P2 listesi | — | — |

## 23. İleride yapılacaklar (yol haritası)

Bunlar hackathonda kodlanmaz; sunumda "sonraki adım" olarak anlatılır.

| Konu | Neden şimdi değil | Ne gerekir |
|---|---|---|
| İnternetsiz okullara yaygınlaştırma | Hackathon kapsamı dışında | Kendi sunucumuzu yazmayız. Okul cihazında çevrimdışı kullanım F15 (PWA) ile sağlanır. İleride, belki, onaylı Yetiş paketleri Kolibri gibi var olan açık kaynak çevrimdışı bir platforma içerik olarak aktarılabilir |
| e-Okul, EBA, MEBİ bağlantısı | Resmî işbirliği gerekir | MEB ile protokol; e-Okul yoklama verisi, MEBİ içerik kimliği, EBA ile tek giriş |
| MEB bildirim kanalıyla veli mesajı | Gerçek SMS gönderimi izin ve altyapı ister | MEB'in var olan veli bildirim kanalı; velinin izni |
| EKİP ile veri paylaşımı | Resmî program | Rehberlik uyarısının EKİP risk takibine akması |
| Lise ve ilkokul; diğer dersler | Bir günde tek kademe | Veri işi: kazanımlar (bölüm 8.3 aynı yöntem), katalog. İlkokulda sesli özet zorunlu olur; lisede devamsızlık sınırına yaklaşan öğrenci için uyarı |
| Pilot ve öğrenme ölçümü | İzin ve zaman | Bir okul, bir dönem; araştırma izni ve veli rızası; paket kullanım oranı, merdiven basamakları, sonraki derste başarı (bölüm 8.4) |
| PhET ticari lisans | Ürün ücretsiz kaldıkça gerekmez | Ücretli sürüm olursa PhET ortaklık lisansı |
| F25, F32, F33, F34 | Bölüm 22.4 | Pilotta öğretmenlerle önceliklendirme |

## Ekler

Aşağıdaki metinler repo kökündeki dosyaların kopyasıdır. Asıl kaynak repodaki dosyalardır; değişiklik PR ile yapılır.

### Ek A — AGENTS.md

Repodaki dosya: `AGENTS.md`

### Ek B — CLAUDE.md

Repodaki dosya: `CLAUDE.md`

### Ek C — Claude Code skill'leri

Repodaki dosya: `.claude/skills/yetis-gorev/SKILL.md`

Repodaki dosya: `.claude/skills/yetis-istem/SKILL.md`

Repodaki dosya: `.claude/skills/yetis-veri/SKILL.md`

### Ek D — GitHub şablonları

Repodaki dosya: `.github/ISSUE_TEMPLATE/gorev.yml`

Repodaki dosya: `.github/ISSUE_TEMPLATE/hata.yml`

Repodaki dosya: `.github/pull_request_template.md`

Repodaki dosya: `.github/CODEOWNERS`

Repodaki dosya: `.github/workflows/ci.yml`

### Ek E — Görev kartları ve oturum başlangıç istemleri

Repodaki dosya: `docs/gorev-kartlari.md`

### Ek F — Ürünün yapay zekâ istemleri

Repodaki dosya: `docs/prompts/match_outcome.md`

Repodaki dosya: `docs/prompts/generate_package.md`

Repodaki dosya: `docs/prompts/topic_check.md`

Repodaki dosya: `docs/prompts/solve_question.md`

### Ek G — Ortam ve karar kayıtları

Repodaki dosya: `.env.example`

Repodaki dosya: `docs/decisions/ADR-001.md`

### Ek H — Kaynaklar

- ERG Eğitim İzleme Raporu 2026 (Sabah, Posta ve İndigo Dergisi haberleri): https://www.sabah.com.tr/yasam/okul-siralarinda-devamsizlik-alarmi-7711658
- MEB, MEBİ yenilenen yüzü (20 Kasım 2026): https://www.meb.gov.tr/mebi-yenilenen-yuzu-ve-yapay-zeka-destekli-ozellikleriyle-yayinda/haber/42599/tr
- MEB Erken Uyarı Sistemi (Yeni Birlik): https://www.gazetebirlik.com/egitim/meb-devamsizliga-karsi-15-ilde-75-okulda-erken-uyari-sistemi-baslatiyor/1125729
- Evde ve hastanede eğitim (Hürriyet): https://www.hurriyet.com.tr/egitim/saglik-problemleri-egitime-engel-degil-42584464
- Liu, Lee ve Gershenson, The Short- and Long-Run Impacts of Secondary School Absences: https://www.iza.org/publications/dp/12613
- Bergman ve Chan, Leveraging Technology to Engage Parents at Scale: https://www.irp.wisc.edu/newsevents/workshops/2017/participants/papers/20-Bergman-OrignalSubmission-SRW2017.pdf
- J-PAL, Leveraging mobile phones for learning (2026): https://www.povertyactionlab.org/pt-br/print/pdf/node/8138422?lang=en
- PhET lisans ve kullanım koşulları: https://phet.colorado.edu/mn/licensing/html
- YouTube video ve oynatma listesi yerleştirme: https://support.google.com/youtube/answer/171780
- GitHub korumalı dallar: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches
- Google Classroom, öğrenci çalışmalarının görünümü: https://support.google.com/edu/classroom/answer/6020284
- StandUp: https://www.producthunt.com/products/standup-3 · ClassCatch AI: https://devpost.com/software/classcatch-ai
- KVK Kurulu Kararı 2020/255: https://www.kvkk.gov.tr/Icerik/6894/2020-255
- Maarif Modeli temel eğitim çerçeve planları (2026-2027'de 1, 2, 3, 5, 6, 7. sınıflar): https://tymm.meb.gov.tr/taslak-cerceve-planlari/temel-egitim
- Fen Bilimleri 6. sınıf üniteleri: https://tymm.meb.gov.tr/ogretim-programlari/fen-bilimleri-dersi/7
- Fen 6. sınıf ünite 6, FB.6.6.1: https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/414
- Ortaokul matematik 6. sınıf temaları: https://tymm.meb.gov.tr/ogretim-programlari/ortaokul-matematik-dersi/7
- MAT.6.1.1 ve MAT.6.1.2 (Kütahya ÖDM konu soru dağılımı): https://kutahyaodm.meb.gov.tr/meb_iys_dosyalar/2025_09/17222152_6_matematik.pdf
- Maarif 5. sınıf matematik telafi programı (ön öğrenme örneği): https://tymm.meb.gov.tr/upload/telafi/telafi-matematik-5.pdf
- İYEP 2026-2027 (MEB): https://www.meb.gov.tr/iyep-2026-2027-egitim-ogretim-yilinda-ilkokul-2-ve-3-siniflarda-uygulanacak/haber/41691/tr
- Eğitim-Sen mevsimlik tarım araştırması (bianet): https://bianet.org/haber/tarim-iscisi-cocuklar-okula-en-az-bir-ay-gec-basliyor-103708 ve https://bianet.org/haber/kilic-10-cocuktan-biri-karnesini-goremiyor-hukumet-onlem-alsin-125014
- Uysal vd. (2016), Mevsimlik tarım işçilerinin çocuklarının temel eğitim sorunları: https://dergipark.org.tr/tr/pub/auebfd/article/444936
- Mevsimlik tarım işçiliği, fındık örneği (YÖK tezi): https://acikbilim.yok.gov.tr/handle/20.500.12812/353812
- MEB, evde ve hastanede eğitim (12 hafta): https://www.meb.gov.tr/evde-ve-hastanede-sunulan-imknlarla-11-bin-ogrencinin-egitimi-kesintisiz-suruyor/haber/35343/tr
- EKİP ve 2027 Yıllık Programı (Karar): https://www.karar.com/guncel-haberler/okula-devamsizlik-icin-yeni-takip-sistemi-geliyor-2081233
- Rogers ve Feller (2018), Reducing Student Absences at Scale by Targeting Parents' Misbeliefs: https://www.hks.harvard.edu/publications/reducing-student-absences-scale-targeting-parents-misbeliefs
- Nickow, Oreopoulos ve Quan, tutoring meta-analizi: https://www.nber.org/papers/w27476
- EEF, akran desteği: https://qrf.org/sites/default/files/2023-04/peer-tutoring.pdf
- Kolibri (Learning Equality): https://www.learningequality.org/kolibri/
- PhET başlangıç ve kullanım (ticari olmayan eğitim kullanımı, uygulamalar): https://phet.colorado.edu/be/help-center/getting-started
- PhET gizlilik politikası: https://phet.colorado.edu/sv/privacy-policy
