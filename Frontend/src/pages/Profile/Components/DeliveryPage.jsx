import { Link } from 'react-router-dom';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../Profile.module.css';
import useTexts from '../../../language/useTexts';

const profileTexts = {
  da: {
    delivery: {
      title: 'Delivery page',
      hint: 'Se ordrer, der er klar til levering, tag en ordre og følg dine ture.',
      partner: 'Chaufførpartner',
      availableTitle: 'Ledige leverancer',
      availableNote: 'Ordrer klar til afhentning, som endnu ikke har en chauffør.',
      availableLink: 'Se ledige leverancer →',
      tripsTitle: 'Mine ture',
      tripsNote: 'Dine accepterede leverancer og deres status.',
      tripsLink: 'Åbn mine ture →'
    }
  },
  en: {
    delivery: {
      title: 'Delivery page',
      hint: 'See orders that are ready for delivery, take an order and follow your trips.',
      partner: 'Courier partner',
      availableTitle: 'Available deliveries',
      availableNote: 'Orders ready for pickup that do not have a courier yet.',
      availableLink: 'See available deliveries →',
      tripsTitle: 'My trips',
      tripsNote: 'Your accepted deliveries and their status.',
      tripsLink: 'Open my trips →'
    }
  }
};

export default function DeliveryPage() {
  const texts = useTexts(profileTexts).delivery;

  return (
    <>
      <div className={ui.block}>
        <h2>{texts.title}</h2>
        <p className={styles.sectionHint}>
          {texts.hint}
        </p>
      </div>
      <article className={styles.statusCard}>
        <div className={ui.sectionLabel}>{texts.partner}</div>
        <h3>{texts.availableTitle}</h3>
        <p className={styles.statusMeta}>{texts.availableNote}</p>
        <Link
          to="/chauffoerpanel"
          className={cx(ui.btn, ui.btnPrimary, ui.btnSmall, ui.btnBlock, styles.statusAction)}
        >
          {texts.availableLink}
        </Link>
      </article>
      <article className={styles.statusCard}>
        <div className={ui.sectionLabel}>{texts.partner}</div>
        <h3>{texts.tripsTitle}</h3>
        <p className={styles.statusMeta}>{texts.tripsNote}</p>
        <Link
          to="/chauffoerpanel/ture"
          className={cx(ui.btn, ui.btnOutline, ui.btnSmall, ui.btnBlock, styles.statusAction)}
        >
          {texts.tripsLink}
        </Link>
      </article>
    </>
  );
}
