import { Link } from 'react-router-dom';
import useFeatureFlag from '../../../featureFlags/useFeatureFlag';
import cx from '../../../utils/cx';
import useTexts from '../../../language/useTexts';
import ui from '../../../styles/shared.module.css';
import styles from '../Landing.module.css';

// Opens the restaurant list with the category already chosen.
const landingTexts = {
  da: {
    inspiration: {
      title: 'Lidt inspiration til i aften',
      italyEyebrow: 'En lille bid af Italien',
      italyTitle: 'Pizza, pasta og god stemning.',
      italyLink: 'Find din italienske favorit →',
      greenEyebrow: 'Friskt, grønt og fuldt af smag',
      greenTitleTop: 'God energi.',
      greenTitleBottom: 'Endnu bedre MTOGO',
      greenLink: 'Udforsk bowls & salater →'
    }
  },
  en: {
    inspiration: {
      title: 'A little inspiration for tonight',
      italyEyebrow: 'A small bite of Italy',
      italyTitle: 'Pizza, pasta and a good atmosphere.',
      italyLink: 'Find your Italian favourite →',
      greenEyebrow: 'Fresh, green and full of flavour',
      greenTitleTop: 'Good energy.',
      greenTitleBottom: 'Even better MTOGO',
      greenLink: 'Explore bowls & salads →'
    }
  }
};

function PromoLink({ cuisine, enabled, children }) {
  const className = cx(ui.linkQuiet, styles.promoLink);

  return enabled ? (
    <Link to={`/restauranter?cuisine=${cuisine}`} className={className}>
      {children}
    </Link>
  ) : (
    <span className={className}>{children}</span>
  );
}

export default function Inspiration() {
  const restaurantOverview = useFeatureFlag('restaurantOverview');
  const texts = useTexts(landingTexts).inspiration;

  return (
    <section className={cx(ui.page, styles.section)}>
      <h2 className={cx(ui.display, styles.sectionTitle)}>{texts.title}</h2>
      <div className={styles.promoGrid}>
        <article className={styles.promo}>
          <div className={styles.promoText}>
            <p className={cx(ui.eyebrow, styles.promoEyebrow)}>{texts.italyEyebrow}</p>
            <h3>{texts.italyTitle}</h3>
            <PromoLink cuisine="ITALIENSK" enabled={restaurantOverview}>{texts.italyLink}</PromoLink>
          </div>
          <img className={styles.promoPhoto} src="/images/restaurant-pizza.png" alt="" />
        </article>

        <article className={styles.promoSand}>
          <div className={styles.promoText}>
            <p className={cx(ui.eyebrow, styles.promoEyebrow)}>{texts.greenEyebrow}</p>
            <h3>
              {texts.greenTitleTop}
              <br />
              {texts.greenTitleBottom}
            </h3>
            <PromoLink cuisine="GROENT" enabled={restaurantOverview}>{texts.greenLink}</PromoLink>
          </div>
          <img className={styles.promoPhoto} src="/images/restaurant-bowl.png" alt="" />
        </article>
      </div>
    </section>
  );
}
