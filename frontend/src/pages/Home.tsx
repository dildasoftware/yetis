import { Link } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { DEMO_STUDENT_ID } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './Home.module.css';

const home = strings.pages.home;

export default function Home() {
  return (
    <div className={styles.grid}>
      <section className={styles.hero} aria-labelledby="page-title">
        <h1 id="page-title" className={styles.title}>
          {home.title}
        </h1>
        <p className={styles.lead}>{home.lead}</p>
      </section>
      <section className={styles.mascotCard}>
        <Mascot size={148} />
        <h2>{strings.design.maskot}</h2>
      </section>
      <nav className={styles.roles} aria-label={home.chooseRole}>
        <h2 className={styles.rolesTitle}>{home.chooseRole}</h2>
        <Link to="/teacher" className={`${styles.role} ${styles.teacher}`}>
          {home.teacherCta}
        </Link>
        <Link to={`/student/${DEMO_STUDENT_ID}`} className={`${styles.role} ${styles.student}`}>
          {home.studentCta}
        </Link>
        <Link to="/parent" className={`${styles.role} ${styles.parent}`}>
          {home.parentCta}
        </Link>
      </nav>
    </div>
  );
}
