// Bütün Türkçe arayüz metinleri burada (AGENTS.md 7.7). Sahibi: Sümeyye (T-21 doldurur).
// Bileşenlerde sabit Türkçe metin yazılmaz; strings.<bölüm>.<anahtar> kullanılır.
// Öğrenciye "devamsız" denmez; öğretmen ekranında nötr dil ("gelemeyenler").

export const strings = {
  app: {
    name: 'Yetiş',
    tagline: 'Kaçırılan ders boş kalmaz.',
    schoolLine: 'Demo Ortaokulu · 6/A',
    skipToContent: 'İçeriğe geç',
  },
  mode: {
    live: 'Canlı',
    demo: 'Demo modu',
    unknown: 'Bağlantı yok',
    label: 'Çalışma modu',
  },
  roles: {
    label: 'Rol',
    teacher: 'Öğretmen',
    student: 'Öğrenci',
    parent: 'Veli',
  },
  nav: {
    label: 'Menü',
    today: 'Bugün',
    dashboard: 'Kim yetişti?',
    eval: 'Ölçüm',
    myLessons: 'Derslerim',
    parentMessage: 'Mesaj',
  },
  reading: {
    label: 'Okuma ayarları',
    textSize: 'Yazı boyutu',
    textSizes: { normal: 'A', large: 'A+', larger: 'A++' },
    textSizeNames: { normal: 'normal', large: 'büyük', larger: 'çok büyük' },
    highContrast: 'Yüksek kontrast',
  },
  pages: {
    home: {
      title: 'Kaçırdığın ders seni bekliyor. Birlikte yetişelim.',
      lead: 'Gelemeyen öğrenciye kaçırdığı dersin kısa telafisi. Öğretmen onaylamadan hiçbir paket öğrenciye gitmez.',
      chooseRole: 'Kim olarak bakmak istersin?',
      teacherCta: 'Öğretmen olarak başla',
      studentCta: 'Öğrenci gözüyle bak',
      parentCta: 'Veli mesajını gör',
    },
    teacherToday: { title: 'Bugünün dersleri' },
    packageReview: { title: 'Paket inceleme' },
    dashboard: { title: 'Kim yetişti?' },
    warmup: { title: 'Derse dönüş ısınması' },
    studentPackages: { title: 'Seni bekleyen dersler' },
    studentPackage: { title: 'Telafi paketi' },
    printA4: { title: 'A4 çıktı' },
    parentMessage: { title: 'Veli mesajı' },
    eval: { title: 'Ölçüm sonuçları' },
    notFound: { title: 'Bu sayfa yok', action: 'Başlangıca dön' },
    placeholder: 'Bu ekran yapım aşamasında.',
  },
  states: {
    loading: 'Yükleniyor…',
    emptyTitle: 'Burada henüz bir şey yok',
    retry: 'Tekrar dene',
  },
  errors: {
    VALIDATION_ERROR: {
      title: 'Bilgiler eksik ya da hatalı',
      action: 'Alanları kontrol edip yeniden deneyin.',
    },
    NOT_FOUND: {
      title: 'Aradığınız kayıt bulunamadı',
      action: 'Listeye dönüp yeniden seçin.',
    },
    CONFLICT: {
      title: 'Bu işlem şu an yapılamıyor',
      action: 'Onaylanmış paket düzenlenemez; gerekirse yeni paket hazırlayın.',
    },
    AI_UNAVAILABLE: {
      title: 'Yapay zekâya şu anda ulaşılamıyor',
      action: 'Biraz sonra tekrar deneyin ya da demo moduna geçin. Sistem kendiliğinden geçmez.',
    },
    AI_BAD_OUTPUT: {
      title: 'Yapay zekâ beklenmeyen bir yanıt verdi',
      action: 'Bir kez daha deneyin. Sorun sürerse demo moduna geçin.',
    },
    NETWORK_ERROR: {
      title: 'Sunucuya bağlanılamadı',
      action: 'İnternet bağlantısını ve sunucunun açık olduğunu kontrol edin.',
    },
    UNKNOWN: {
      title: 'Beklenmeyen bir sorun oldu',
      action: 'Sayfayı yenileyip yeniden deneyin.',
    },
  },
  status: {
    verdict: { PASS: 'Uygun', REVIEW: 'İncele', REJECT: 'Reddedildi' },
    progress: {
      not_started: 'Başlamadı',
      in_progress: 'Devam ediyor',
      done: 'Yetişti',
      stuck: 'Takıldı',
      guidance: 'Rehberlikte',
    },
    packageStatus: {
      draft: 'Taslak',
      review: 'İncelemede',
      approved: 'Onaylandı',
      rejected: 'Reddedildi',
    },
  },
  subjects: { MATH: 'Matematik', SCI: 'Fen Bilimleri' },
} as const;

export type Strings = typeof strings;
