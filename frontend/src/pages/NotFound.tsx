import { Link } from 'react-router-dom';
import { PagePlaceholder } from '../components/PagePlaceholder';
import { strings } from '../lib/strings';

export default function NotFound() {
  return (
    <PagePlaceholder title={strings.pages.notFound.title}>
      <Link to="/">{strings.pages.notFound.action}</Link>
    </PagePlaceholder>
  );
}
