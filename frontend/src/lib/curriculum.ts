import type { ContentLink, Subject } from '../api/types';

export interface CurriculumOutcome {
  id: string;
  grade: number;
  subject: Subject;
  theme: string;
  order: number;
  shortTitle: string;
  text: string;
  components: string[];
  keywords: string[];
  sourceUrl: string;
}

/**
 * backend/data/seed/outcomes.json dosyasından birebir alınan doğrulanmış 6. sınıf MEB kazanımları.
 * Kod ya da kazanım metni uydurulmaz (AGENTS.md 7.10, 7.11).
 */
export const OUTCOMES: CurriculumOutcome[] = [
  {
    id: 'MAT.6.1.1',
    grade: 6,
    subject: 'MATH',
    theme: 'Sayılar ve Nicelikler (1)',
    order: 1,
    shortTitle: 'Çarpanlar ve katlar',
    text: 'Karşılaştığı problem durumlarında bir doğal sayının çarpan ve katlarına yönelik muhakeme yapabilme',
    components: [
      'a) Karşılaştığı durumlarda bir doğal sayının çarpan ve katlarına yönelik varsayımlarda bulunur.',
      'b) Varsayımına yönelik örnek durumların içerdiği ilişkileri inceleyerek bir doğal sayının çarpan ve katlarına ilişkin genellemeleri belirler.',
      'c) Elde ettiği genellemelerin varsayımını karşılayıp karşılamadığını çeşitli modellerle gösterir.',
      'ç) Varsayımı ile ilgili ulaştığı sonuca yönelik doğrulayabileceği matematiksel bir önermeyi sözel ya da sembolik temsil ile sunar.',
      'd) Farklı problemlerin pratik yoldan çözümüne yönelik oluşturduğu önermenin gerekçelerini sunar.',
      'e) Önermenin geçerliliğini destekleyen kapsayıcı örnekler verir.',
      'f) İşe koştuğu doğrulamanın benzer önermelere uygulanıp uygulanamayacağını değerlendirir.',
    ],
    keywords: ['çarpanlar', 'katlar', 'bölenler', 'doğal sayı', 'çarpan ağacı'],
    sourceUrl: 'https://tymm.meb.gov.tr/ortaokul-matematik-dersi/unite/456',
  },
  {
    id: 'MAT.6.1.2',
    grade: 6,
    subject: 'MATH',
    theme: 'Sayılar ve Nicelikler (1)',
    order: 2,
    shortTitle: 'Bölünebilme kuralları',
    text: 'Bir doğal sayının 2, 3, 4, 5, 6, 9 ve 10 ile tam bölünebilme kriterlerine ilişkin çıkarım yapabilme',
    components: [
      'a) Bir doğal sayının katlarını veya basamak değerlerini dikkate alarak 2, 3, 4, 5, 6, 9 ve 10’a tam bölünebilme kriterleri ile ilgili varsayımlarda bulunur.',
      'b) 2, 3, 4, 5, 6, 9 ve 10’un katlarını ve basamak değerlerini inceleyerek genellemeleri belirler.',
      'c) Elde ettiği genellemelerin, varsayımını karşılayıp karşılamadığını örnekler ile sınar.',
      'ç) Bir doğal sayının 2, 3, 4, 5, 6, 9 ve 10 ile tam bölünebilmesindeki kriterlere ilişkin önerme sunar.',
      'd) Bir doğal sayının 2, 3, 4, 5, 6, 9 ve 10 ile tam bölünebilmesindeki kriterlerin farklı durumlarda kullanışlılığını değerlendirir.',
    ],
    keywords: [
      'bölünebilme',
      'tam bölünebilme',
      '3 ile bölünebilme',
      'rakamları toplamı',
      'basamak değeri',
      '2, 3, 4, 5, 6, 9, 10',
    ],
    sourceUrl: 'https://tymm.meb.gov.tr/ortaokul-matematik-dersi/unite/456',
  },
  {
    id: 'MAT.6.1.3',
    grade: 6,
    subject: 'MATH',
    theme: 'Sayılar ve Nicelikler (1)',
    order: 3,
    shortTitle: 'Asal sayılar ve asal çarpanlar',
    text: 'Bir doğal sayının asal olma durumunu ve asal çarpanlarını çözümleyebilme',
    components: [
      'a) Bir doğal sayının asal olup olmadığını ve asal çarpanlarını belirler.',
      'b) Asal sayıların özelliklerini ve bir doğal sayı ile asal çarpanları arasındaki ilişkileri belirler.',
    ],
    keywords: [
      'asal sayılar',
      'asal çarpanlar',
      'asal çarpan algoritması',
      'asal çarpan ağacı',
      'Eratosten kalburu',
    ],
    sourceUrl: 'https://tymm.meb.gov.tr/ortaokul-matematik-dersi/unite/456',
  },
  {
    id: 'MAT.6.1.4',
    grade: 6,
    subject: 'MATH',
    theme: 'Sayılar ve Nicelikler (1)',
    order: 4,
    shortTitle: 'Ortak kat ve ortak bölen',
    text: 'Günlük hayat problemleri ya da matematiksel durumlar üzerinden ortak kat ve ortak böleni yorumlayabilme',
    components: [
      'a) Problemlerde ya da matematiksel durumlarda verilen iki sayının ortak katlarını ve ortak bölenlerini inceler.',
      'b) İncelediği ortak kat veya ortak bölen ilişkilerini çizim, tablo ve sayı doğrusu gibi matematiksel temsillerle ifade eder.',
      'c) İki sayının ortak katlarını ve ortak bölenlerini kendi ifadelerini kullanarak açıklar.',
    ],
    keywords: ['ortak kat', 'ortak bölen', 'aralarında asal', 'günlük hayat problemleri'],
    sourceUrl: 'https://tymm.meb.gov.tr/ortaokul-matematik-dersi/unite/456',
  },
  {
    id: 'FB.6.5.1',
    grade: 6,
    subject: 'SCI',
    theme: 'Maddenin Ayırt Edici Özellikleri',
    order: 1,
    shortTitle: 'Genleşme ve büzülme',
    text: 'Isı etkisiyle maddelerin genleşip büzüleceğine yönelik bilimsel gözleme dayalı tahmin edebilme',
    components: [
      'a) Ön bilgi ve deneyimiyle maddelerin genleşip büzüleceğine yönelik önerme oluşturur.',
      'b) Gözleme dayalı olan ve olmayan günlük yaşam ile ilişkili önermeleri karşılaştırır.',
      'c) Tahminlerini temellendirmek için gözlem verilerinden sonuç çıkarır.',
      'ç) Günlük yaşam ile ilişkili gözlemlenmemiş duruma ilişkin tahminde bulunur.',
      'd) Tahminlerin geçerliğini sorgular.',
    ],
    keywords: ['genleşme', 'büzülme', 'ısı', 'sıcaklık', 'ayırt edici özellik'],
    sourceUrl: 'https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/413',
  },
  {
    id: 'FB.6.5.2',
    grade: 6,
    subject: 'SCI',
    theme: 'Maddenin Ayırt Edici Özellikleri',
    order: 2,
    shortTitle: 'Erime, donma ve kaynama noktası',
    text: 'Maddelerin erime, donma ve kaynama noktasını gösteren deney yapabilme',
    components: [
      'a) Maddelerin erime, donma ve kaynama noktasını gösteren deney tasarlar.',
      'b) Deney ile ilgili ölçme ve veri analizi yapar.',
    ],
    keywords: ['erime noktası', 'donma noktası', 'kaynama noktası', 'hâl değişimi', 'saf madde'],
    sourceUrl: 'https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/413',
  },
  {
    id: 'FB.6.5.3',
    grade: 6,
    subject: 'SCI',
    theme: 'Maddenin Ayırt Edici Özellikleri',
    order: 3,
    shortTitle: 'Yoğunluk hesaplamaları',
    text: 'Yoğunluğa ilişkin hesaplamalar yaparak bilimsel veriye dayalı tahmin edebilme',
    components: [
      'a) Yoğunluğa ilişkin verilere veya ön bilgilerine dayalı önerme oluşturur.',
      'b) Yoğunluğa ilişkin veriye dayalı ve dayalı olmayan önermeleri karşılaştırır.',
      'c) Yoğunluğa ilişkin hesaplama ve tahmin yapar.',
      'ç) Tahminlerin geçerliğini sorgular.',
    ],
    keywords: ['yoğunluk', 'kütle', 'hacim', 'yoğunluk hesaplama', 'dereceli silindir'],
    sourceUrl: 'https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/413',
  },
  {
    id: 'FB.6.5.4',
    grade: 6,
    subject: 'SCI',
    theme: 'Maddenin Ayırt Edici Özellikleri',
    order: 4,
    shortTitle: 'Yüzme, batma ve askıda kalma',
    text: 'Deneyler sonucunda çeşitli maddelerin yoğunluklarına ilişkin tümdengelimsel akıl yürütebilme',
    components: [
      'a) Çeşitli maddelerin yoğunluklarına ilişkin hipotezler kurarak test eder.',
      'b) Geçerli hipotezleri yeni durumları açıklamak için kullanır.',
    ],
    keywords: ['yoğunluk', 'yüzme', 'batma', 'askıda kalma', 'hipotez'],
    sourceUrl: 'https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/413',
  },
  {
    id: 'FB.6.5.5',
    grade: 6,
    subject: 'SCI',
    theme: 'Maddenin Ayırt Edici Özellikleri',
    order: 5,
    shortTitle: 'Suyun katı ve sıvı yoğunluğu',
    text: 'Suyun katı ve sıvı hâllerine ait yoğunlukları karşılaştırarak bu durumun canlılar için önemi hakkında bilimsel çıkarımlar yapabilme',
    components: [
      'a) Suyun katı ve sıvı hâlleri ile ilgili nitelikleri tanımlar.',
      'b) Suyun katı ve sıvı hâllerine ait yoğunlukları ile ilgili veri toplar ve kaydeder.',
      'c) Suyun katı ve sıvı hâllerine ait yoğunluk farkının canlılar için önemli olduğunu yorumlar ve değerlendirir.',
    ],
    keywords: ['su', 'buz', 'yoğunluk farkı', 'donma', 'canlı yaşamı'],
    sourceUrl: 'https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/413',
  },
  {
    id: 'FB.6.5.6',
    grade: 6,
    subject: 'SCI',
    theme: 'Maddenin Ayırt Edici Özellikleri',
    order: 6,
    shortTitle: 'Yoğunluk modeli oluşturma',
    text: 'Yoğunluk ile ilgili bilimsel model oluşturabilme',
    components: ['a) Yoğunluk ile ilgili model önerir.', 'b) Yeni kanıtlarla modeli yeniler.'],
    keywords: ['yoğunluk', 'bilimsel model', 'tasarım', 'taka', 'yüzme'],
    sourceUrl: 'https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/413',
  },
  {
    id: 'FB.6.6.1',
    grade: 6,
    subject: 'SCI',
    theme: 'Elektriğin İletimi ve Direnç',
    order: 1,
    shortTitle: 'İletken ve yalıtkan maddeler',
    text: 'Maddelerin elektriği iletme durumlarını gösteren deney yapabilme',
    components: [
      'a) Maddelerin iletme durumlarını test etmek için elektrik devresi tasarlar.',
      'b) Deney ile ilgili ölçme ve veri analizi yapar.',
    ],
    keywords: [
      'iletken maddeler',
      'yalıtkan maddeler',
      'elektrik devresi',
      'elektriği iletme',
      'basit devre deneyi',
    ],
    sourceUrl: 'https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/414',
  },
  {
    id: 'FB.6.6.2',
    grade: 6,
    subject: 'SCI',
    theme: 'Elektriğin İletimi ve Direnç',
    order: 2,
    shortTitle: 'Ampul parlaklığı ve direnç',
    text: 'Elektrik devresindeki ampulün parlaklığının bağlı olduğu değişkenleri belirlemeye yönelik deney yapabilme',
    components: [
      'a) Elektrik devresindeki ampulün parlaklığının bağlı olduğu değişkenleri belirleyebilecek bir deney tasarlar.',
      'b) Deney ile ilgili ölçme ve veri analizi yapar.',
    ],
    keywords: [
      'ampul parlaklığı',
      'elektriksel direnç',
      'kesit alanı',
      'uzunluk',
      'iletkenin cinsi',
    ],
    sourceUrl: 'https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/414',
  },
  {
    id: 'FB.6.6.3',
    grade: 6,
    subject: 'SCI',
    theme: 'Elektriğin İletimi ve Direnç',
    order: 3,
    shortTitle: 'Ayarlanabilir direnç (reosta)',
    text: 'Ayarlanabilir direncin ampulün parlaklığına etkilerine yönelik bilimsel çıkarım yapabilme',
    components: [
      'a) Reosta kullanarak elektriksel dirence ait nitelikleri tanımlar.',
      'b) Direncin değişkenliğini dikkate alarak toplar ve kaydeder.',
      'c) Ampulün parlaklığı üzerinde elektriksel direncin etkili olduğunu yorumlar ve değerlendirir.',
    ],
    keywords: ['reosta', 'ayarlanabilir direnç', 'elektriksel direnç', 'ampul parlaklığı'],
    sourceUrl: 'https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/414',
  },
];

/**
 * backend/data/seed/content_catalog.json dosyasından birebir alınan doğrulanmış katalog.
 * EBA/MEBİ yalnız dış bağlantıdır (asla iframe). PhET yalnız doğrulanmış _tr.html embed_url ile gömülür.
 */
export const CATALOG_LINKS: ContentLink[] = [
  {
    id: 'CL-EBA-01',
    outcome_ids: ['MAT.6.1.2'],
    kind: 'eba_link',
    provider: 'EBA',
    title: 'EBA — 6. Sınıf Matematik: Bölünebilme Kuralları',
    url: 'https://www.eba.gov.tr',
    embed_url: null,
    locale: 'tr',
    requires_login: true,
    needs_internet: true,
    attribution: 'Millî Eğitim Bakanlığı (MEB)',
    verified_by: 'Batuhan',
    verified_on: '2026-12-19',
  },
  {
    id: 'CL-MEBI-01',
    outcome_ids: ['MAT.6.1.2'],
    kind: 'mebi_link',
    provider: 'MEBİ',
    title: 'MEBİ — 6. Sınıf Matematik: Bölünebilme Kuralları',
    url: 'https://mebi.eba.gov.tr/',
    embed_url: null,
    locale: 'tr',
    requires_login: true,
    needs_internet: true,
    attribution: 'Millî Eğitim Bakanlığı (MEB)',
    verified_by: 'Batuhan',
    verified_on: '2026-12-19',
  },
  {
    id: 'CL-EBA-02',
    outcome_ids: ['FB.6.6.1'],
    kind: 'eba_link',
    provider: 'EBA',
    title: 'EBA — 6. Sınıf Fen Bilimleri: İletken ve Yalıtkan Maddeler',
    url: 'https://www.eba.gov.tr',
    embed_url: null,
    locale: 'tr',
    requires_login: true,
    needs_internet: true,
    attribution: 'Millî Eğitim Bakanlığı (MEB)',
    verified_by: 'Batuhan',
    verified_on: '2026-12-19',
  },
  {
    id: 'CL-MEBI-02',
    outcome_ids: ['FB.6.6.1'],
    kind: 'mebi_link',
    provider: 'MEBİ',
    title: 'MEBİ — 6. Sınıf Fen Bilimleri: İletken ve Yalıtkan Maddeler',
    url: 'https://mebi.eba.gov.tr/',
    embed_url: null,
    locale: 'tr',
    requires_login: true,
    needs_internet: true,
    attribution: 'Millî Eğitim Bakanlığı (MEB)',
    verified_by: 'Batuhan',
    verified_on: '2026-12-19',
  },
  {
    id: 'CL-PHET-01',
    outcome_ids: ['FB.6.6.1', 'FB.6.6.2'],
    kind: 'simulation_embed',
    provider: 'PhET',
    title: 'Devre Kurulum Aracı: DC',
    url: 'https://phet.colorado.edu/tr/simulations/circuit-construction-kit-dc',
    embed_url:
      'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_tr.html',
    locale: 'tr',
    requires_login: false,
    needs_internet: true,
    attribution:
      'PhET Interactive Simulations, University of Colorado Boulder, https://phet.colorado.edu',
    verified_by: 'Batuhan',
    verified_on: '2026-12-19',
  },
  {
    id: 'CL-PHET-02',
    outcome_ids: ['FB.6.6.2'],
    kind: 'simulation_embed',
    provider: 'PhET',
    title: 'Bir Telin Direnci',
    url: 'https://phet.colorado.edu/tr/simulations/resistance-in-a-wire',
    embed_url:
      'https://phet.colorado.edu/sims/html/resistance-in-a-wire/latest/resistance-in-a-wire_tr.html',
    locale: 'tr',
    requires_login: false,
    needs_internet: true,
    attribution:
      'PhET Interactive Simulations, University of Colorado Boulder, https://phet.colorado.edu',
    verified_by: 'Batuhan',
    verified_on: '2026-12-19',
  },
  {
    id: 'CL-PHET-03',
    outcome_ids: ['FB.6.5.3', 'FB.6.5.6'],
    kind: 'simulation_embed',
    provider: 'PhET',
    title: 'Özkütle (Yoğunluk)',
    url: 'https://phet.colorado.edu/tr/simulations/density',
    embed_url: 'https://phet.colorado.edu/sims/html/density/latest/density_tr.html',
    locale: 'tr',
    requires_login: false,
    needs_internet: true,
    attribution:
      'PhET Interactive Simulations, University of Colorado Boulder, https://phet.colorado.edu',
    verified_by: 'Batuhan',
    verified_on: '2026-12-19',
  },
];

export function findOutcome(id: string | null | undefined): CurriculumOutcome | undefined {
  if (!id) return undefined;
  return OUTCOMES.find((o) => o.id === id);
}

export function outcomesBySubject(subject: Subject): CurriculumOutcome[] {
  return OUTCOMES.filter((o) => o.subject === subject).sort((a, b) =>
    a.theme === b.theme ? a.order - b.order : a.theme.localeCompare(b.theme, 'tr'),
  );
}

export function linksForOutcome(outcomeId: string): ContentLink[] {
  return CATALOG_LINKS.filter((link) => link.outcome_ids.includes(outcomeId));
}

function normalizeTr(text: string): string {
  return text.replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
}

/** Öğretmen notu veya konu girişinden aynı dersin en güçlü eşleşen 6. sınıf kazanımını bulur. */
export function detectOutcomeFromText(
  text: string,
  subject: Subject,
): CurriculumOutcome | undefined {
  const norm = normalizeTr(text);
  if (norm.length < 3) return undefined;
  const candidates = outcomesBySubject(subject);
  const byCode = candidates.find((o) => norm.includes(normalizeTr(o.id)));
  if (byCode) return byCode;

  let best: { outcome: CurriculumOutcome; score: number } | undefined;
  for (const outcome of candidates) {
    let score = 0;
    if (norm.includes(normalizeTr(outcome.shortTitle))) score += 4;
    for (const kw of outcome.keywords) {
      if (norm.includes(normalizeTr(kw))) score += 2;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { outcome, score };
    }
  }
  return best?.outcome;
}

/** Seçilen müfredat konusunu sunucu eşleştiricisinin kesin okuyacağı kısa ders notuna çevirir. */
export function formatTopicNote(outcome: CurriculumOutcome): string {
  const kw = outcome.keywords.slice(0, 3).join(', ');
  return `${outcome.shortTitle} (${outcome.id}): ${kw}.`.slice(0, 280);
}
