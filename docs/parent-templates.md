# Veli mesajı şablonları

F26 ve US-14 için bu önizleme, veliyi aylık devamsızlık toplamı, kaçırılan
konular ve telafi seçenekleri hakkında bilgilendirir.
[Proje tasarımı](PROJE.md)

## Kısa devamsızlık

Öğrenci rehberlik eşiğinin altındaysa ve öğretmen onaylı telafi paketi varsa
aşağıdaki metni kullan. Aile paketi uygulamadan açabilir veya okuldan basılı
alabilir.

```text
Sayın veli, {ad} bu ay {gün} gün derslere katılamadı. Kaçırdığı konular: {konu} ({ders}). Telafiye uygulamadan ulaşabilir, basılı paketi okuldan alabilirsiniz.
```

## Rehberlik eşiğinde veya üstünde

Ardışık devamsızlık rehberlik eşiğine ulaştığında veya eşiği geçtiğinde
aşağıdaki metni kullan. Bu durumda telafi planını görüşmek için aileyi
okulun rehberlik servisine yönlendir.

```text
Sayın veli, {ad} bu ay {gün} gün derslere katılamadı. Kaçırdığı konular: {konu} ({ders}). Telafiyi birlikte planlamak için okulun rehberlik servisiyle yüz yüze görüşebilirsiniz.
```

## Yer tutucular ve kurallar

| Yer tutucu | Doldurulacak bilgi |
| --- | --- |
| `{ad}` | Öğrencinin görünen adı. Aşağıdaki örnekler sentetik adlarla hazırlanmıştır. |
| `{gün}` | Öğrencinin o ay en az bir ders saatini kaçırdığı farklı günlerin sayısı. Aynı gün içinde kaçırılan dersler tek gün sayılır. |
| `{konu}` | En fazla üç konu adı. Gösterilmeyen konu varsa listenin sonuna `ve N konu daha` ekle. `N` gösterilmeyen konu sayısıdır. |
| `{ders}` | Gösterilen konuların ders adları. Her ders bir kez yazılır. |

Şablon seçiminde mevcut rehberlik durumunu kullan. Demo ayarında
`GUIDANCE_THRESHOLD_DAYS` 5 ardışık iş günüdür. SMS’teki `{gün}` her zaman
aylık toplamı gösterir. Örneğin ay boyunca 7 farklı gün ders kaçıran öğrencinin
son devamsızlık serisi 2 iş günüyse rehberlik eşiğine ulaşmış sayılmaz.

Yer tutucuları doldurduktan sonra boşluk ve noktalama dâhil SMS gövdesini
Python `len` ile say. Uzunsa adı ve konu adlarını anlaşılır biçimde kısalt.
Gerekirse daha az konu gösterip `N` değerini güncelle. Sınırı yeniden kontrol
et ve en fazla 300 karakterlik metni önizlemeye ver.

### Mesajda kullanılmayacak ifadeler

- `neden`, `niçin`, `mazeret`
- `yine`, `maalesef`
- `ihmal`, `disiplinsiz`, `sorumsuz`

Bu liste doldurulmuş SMS gövdesine uygulanır. Mesaj devamsızlığın sebebini
sormaz ve aileyi ya da öğrenciyi suçlamaz.

## Doldurulmuş örnekler

Ardışık iş günü sütunu şablon seçimini gösterir. Karakter sayısı yalnız SMS
sütunundaki metne aittir.

| Şablon | Aylık gün | Ardışık iş günü | SMS | Karakter |
| --- | ---: | ---: | --- | ---: |
| Kısa | 1 | 1 | Sayın veli, Su bu ay 1 gün derslere katılamadı. Kaçırdığı konular: 3 ile bölünebilme (Matematik). Telafiye uygulamadan ulaşabilir, basılı paketi okuldan alabilirsiniz. | 167 |
| Kısa | 2 | 2 | Sayın veli, Deniz A. bu ay 2 gün derslere katılamadı. Kaçırdığı konular: Devre elemanları, İletken ve yalıtkan maddeler (Fen Bilimleri). Telafiye uygulamadan ulaşabilir, basılı paketi okuldan alabilirsiniz. | 206 |
| Kısa | 3 | 2 | Sayın veli, Öykü Naz K. bu ay 3 gün derslere katılamadı. Kaçırdığı konular: Asal sayılar, Ortak katlar, Bölünebilme kuralları (Matematik). Telafiye uygulamadan ulaşabilir, basılı paketi okuldan alabilirsiniz. | 208 |
| Kısa | 4 | 4 | Sayın veli, Can Ö. bu ay 4 gün derslere katılamadı. Kaçırdığı konular: Yoğunluk, Isınma ve soğuma, Çarpanlar ve 2 konu daha (Fen Bilimleri ve Matematik). Telafiye uygulamadan ulaşabilir, basılı paketi okuldan alabilirsiniz. | 223 |
| Kısa | 7 | 2 | Sayın veli, Asya Y. bu ay 7 gün derslere katılamadı. Kaçırdığı konular: Maddenin hâl değişimi (Fen Bilimleri). Telafiye uygulamadan ulaşabilir, basılı paketi okuldan alabilirsiniz. | 180 |
| Uzun | 5 | 5 | Sayın veli, İdil bu ay 5 gün derslere katılamadı. Kaçırdığı konular: Ortak katlar (Matematik). Telafiyi birlikte planlamak için okulun rehberlik servisiyle yüz yüze görüşebilirsiniz. | 182 |
| Uzun | 6 | 5 | Sayın veli, Ali E. bu ay 6 gün derslere katılamadı. Kaçırdığı konular: Isınma ve soğuma, Yoğunluk (Fen Bilimleri). Telafiyi birlikte planlamak için okulun rehberlik servisiyle yüz yüze görüşebilirsiniz. | 202 |
| Uzun | 8 | 6 | Sayın veli, Yağmur Nur T. bu ay 8 gün derslere katılamadı. Kaçırdığı konular: Asal sayılar, Bölünebilme kuralları, Ampul parlaklığı (Matematik ve Fen Bilimleri). Telafiyi birlikte planlamak için okulun rehberlik servisiyle yüz yüze görüşebilirsiniz. | 249 |
| Uzun | 12 | 7 | Sayın veli, Arda M. bu ay 12 gün derslere katılamadı. Kaçırdığı konular: Maddenin hâl değişimi, Elektriksel direnç, Ortak bölenler ve 1 konu daha (Fen Bilimleri ve Matematik). Telafiyi birlikte planlamak için okulun rehberlik servisiyle yüz yüze görüşebilirsiniz. | 263 |
| Uzun | 16 | 8 | Sayın veli, Gülce Nehir Ö. bu ay 16 gün derslere katılamadı. Kaçırdığı konular: Yoğunluk ve kütle, Elektriksel direnç, Bölünebilme kuralları ve 2 konu daha (Fen Bilimleri ve Matematik). Telafiyi birlikte planlamak için okulun rehberlik servisiyle yüz yüze görüşebilirsiniz. | 273 |
