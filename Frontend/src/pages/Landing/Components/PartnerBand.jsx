import { Link } from 'react-router-dom';
import cx from '../../../utils/cx';
import useTexts from '../../../language/useTexts';
import ui from '../../../styles/shared.module.css';
import styles from '../Landing.module.css';

const landingTexts = {
  da: {
    partner: {
      eyebrow: 'God mad fortjener godt selskab',
      titleTop: 'Har du en restaurant?',
      titleBottom: 'Lad os dele din gode MTOGO',
      note: 'Nå flere lokale gæster med MTOGO',
      link: 'Bliv restaurantpartner →'
    }
  },
  en: {
    partner: {
      eyebrow: 'Good food deserves good company',
      titleTop: 'Do you have a restaurant?',
      titleBottom: 'Let us share your good MTOGO',
      note: 'Reach more local guests with MTOGO',
      link: 'Become a restaurant partner →'
    }
  }
};

export default function PartnerBand() {
  const texts = useTexts(landingTexts).partner;

  return (
    <section className={ui.page}>
      <div className={styles.partnerBand}>
        <div>
          <p className={ui.eyebrowLight}>{texts.eyebrow}</p>
          <h2 className={styles.partnerTitle}>
            {texts.titleTop}
            <br />
            {texts.titleBottom}
          </h2>
          <p className={styles.partnerNote}>{texts.note}</p>
        </div>
        <Link to="/ansoeg/restaurant" className={cx(ui.btn, ui.btnLight)}>
          {texts.link}
        </Link>
      </div>
    </section>
  );
}
