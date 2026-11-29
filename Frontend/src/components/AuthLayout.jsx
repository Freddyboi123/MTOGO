import { Link } from 'react-router-dom';
import useTexts from '../language/useTexts';
import ui from '../styles/shared.module.css';
import styles from './AuthLayout.module.css';

const authTexts = {
  da: {
    layout: {
      eyebrow: 'God mad. Godt nabolag.',
      titleTop: 'Mere smag.',
      titleBottom: 'Mindre hverdag.',
      bodyTop: 'Opdag lokale favoritter, og få dit næste',
      bodyBottom: 'gode måltid leveret lige til døren.',
      footnote: 'Lavet lokalt. Nydt hjemme.',
      back: '← Tilbage til restauranter'
    }
  },
  en: {
    layout: {
      eyebrow: 'Good food. Good neighbourhood.',
      titleTop: 'More flavour.',
      titleBottom: 'Less routine.',
      bodyTop: 'Discover local favourites, and get your next',
      bodyBottom: 'good meal delivered right to your door.',
      footnote: 'Made locally. Enjoyed at home.',
      back: '← Back to restaurants'
    }
  }
};

export default function AuthLayout({ children }) {
  const texts = useTexts(authTexts).layout;

  return (
    <div className={styles.auth}>
      <aside className={styles.aside}>
        <div className={styles.photo} />
        <div className={styles.logo}>MTOGO</div>
        <div className={styles.asideText}>
          <p className={ui.eyebrowLight}>{texts.eyebrow}</p>
          <h2 className={styles.asideTitle}>
            {texts.titleTop}
            <br />
            {texts.titleBottom}
          </h2>
          <p className={styles.asideBody}>
            {texts.bodyTop}
            <br />
            {texts.bodyBottom}
          </p>
          <p className={styles.footnote}>{texts.footnote}</p>
        </div>
      </aside>

      <main className={styles.main}>
        <Link to="/" className={ui.linkQuiet}>
          {texts.back}
        </Link>
        <div className={styles.form}>{children}</div>
      </main>
    </div>
  );
}
