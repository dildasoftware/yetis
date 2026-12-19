export const strings = {
  app: {
    name: "Yetiş",
    subtitle: "Ders Telafi Paketi",
  },
  subjects: {
    MATH: "Matematik",
    SCI: "Fen Bilimleri",
  },
  days: {
    MON: "Pazartesi",
    TUE: "Salı",
    WED: "Çarşamba",
    THU: "Perşembe",
    FRI: "Cuma",
  },
  status: {
    mode: {
      LIVE: "Canlı",
      DEMO: "Demo modu",
    },
    verdict: {
      PASS: "Uygun",
      REVIEW: "İncele",
      REJECT: "Reddedildi",
    },
    package: {
      draft: "Taslak",
      review: "İncelemede",
      approved: "Onaylandı",
      rejected: "Reddedildi",
    },
    progress: {
      not_started: "Başlamadı",
      in_progress: "Devam ediyor",
      done: "Yetişti",
      stuck: "Takıldı",
      guidance: "Rehberlikte",
    },
    check: {
      PASS: "Uygun",
      FAIL: "Sorun bulundu",
      UNKNOWN: "Belirsiz",
    },
  },
  errors: {
    network: "Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.",
    notFound: "İstenen kayıt bulunamadı.",
    unexpected: "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.",
  },
  contentLinks: {
    sectionTitle: "Daha fazla öğren",
    requiresLogin: "Giriş gerekir",
    needsInternet: "İnternet gerekir",
    mebiOfflineNote: "Okulun internetiyle MEBİ'den indir, evde internetsiz izle.",
    simulationPrintNote:
      "Etkileşimli simülasyon — okul veya ev cihazında tarayıcıdan açılabilir.",
    videoPrintNote: "Resmî ders videosu — tarayıcı üzerinden izlenebilir.",
    providerPrefix: "Kaynak:",
    urlPrefix: "Bağlantı:",
    attributionPrefix: "Atıf:",
    kind: {
      eba_link: "EBA bağlantısı",
      mebi_link: "MEBİ bağlantısı",
      video_embed: "Resmî video",
      video_link: "Resmî video",
      simulation_embed: "PhET simülasyonu",
    },
  },
  print: {
    toolbarLabel: "A4 yazdırma araç çubuğu",
    backLink: "Başlangıca dön",
    toolbarHint:
      "Siyah-beyaz A4 baskıya uygundur. Cevap anahtarı otomatik olarak 2. sayfada basılır.",
    printButton: "A4 Yazdır",
    loadingTitle: "Telafi paketi yükleniyor...",
    errorTitle: "Paket yüklenemedi",
    errorFallback: "Paket bilgileri alınırken bir sorun oluştu.",
    retryButton: "Tekrar dene",
    notFoundTitle: "Paket bulunamadı",
    notFoundBody:
      "Aradığınız telafi paketi bulunamadı. Paket kodunu kontrol edip yeniden deneyin.",
    notApprovedTitle: "Bu paket henüz yazdırmaya açık değil",
    notApprovedBody:
      "Öğretmen onayı tamamlanmadan hiçbir telafi paketi öğrenciye veya A4 baskıya açılmaz.",
    notApprovedStatusPrefix: "Mevcut paket durumu:",
    notApprovedReason: {
      draft:
        "Paket henüz taslak aşamasındadır. Kalite kapısı denetimi ve öğretmen onayı tamamlanmalıdır.",
      review:
        "Paket öğretmen incelemesindedir. İnceleme ekranından onaylandıktan sonra A4 çıktısı alınabilir.",
      rejected:
        "Paket reddedilmiştir. Reddedilen paketler öğrenciye ve yazdırmaya açılamaz.",
    },
    worksheetTitle: "Telafi Çalışma Kâğıdı",
    gradeSuffix: ". Sınıf",
    periodSuffix: ". Ders",
    dateLabel: "Ders tarihi:",
    slotLabel: "Ders saati:",
    outcomeLabel: "Kazanım:",
    outcomeUnmatched: "Belirtilmedi",
    estimatedTopicBadge: "Tahmini konu",
    packageCodeLabel: "Paket:",
    studentNameField: "Öğrenci adı:",
    summaryHeading: "Konu Özeti",
    questionsHeading: "Kontrol Soruları",
    questionLabel: "Soru",
    choiceLetters: ["A", "B", "C", "D"],
    pageOneFooter:
      "Sayfa 1 / 2 — Soruları önce kendin dene. İpuçları ve adım adım çözümler 2. sayfadadır.",
    answerKeyTitle: "Cevap Anahtarı, İpuçları ve Adım Adım Çözümler",
    answerKeySubtitle:
      "Uygulama notu: Bu sayfayı öğrenci soruları denedikten sonra kontrol için ayrı verebilirsiniz.",
    correctAnswerPrefix: "Doğru cevap:",
    hintPrefix: "İpucu:",
    stepsHeading: "Adım adım çözüm:",
    pageTwoFooter: "Sayfa 2 / 2 — Yetiş A4 Cevap Anahtarı",
  },
} as const;
