import { PagePlaceholder } from '../components/PagePlaceholder';
import { strings } from '../lib/strings';

/** Yazdırma sayfası uygulama kabuğunun dışında çizilir (üst çubuk kâğıda çıkmasın). */
export default function PrintA4() {
  return (
    <main id="main" style={{ maxWidth: '210mm', margin: '0 auto', padding: '15mm' }}>
      <PagePlaceholder title={strings.pages.printA4.title} />
    </main>
  );
}
