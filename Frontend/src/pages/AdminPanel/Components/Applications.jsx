import { Link } from 'react-router-dom';
import { useApplicationCounts } from '../../../utils/api';
import styles from '../AdminPanel.module.css';
import PageHead from './PageHead';
import RestaurantApplications from './RestaurantApplications';
import CourierApplications from './CourierApplications';
import useTexts from '../../../language/useTexts';
import useFeatureFlag from '../../../featureFlags/useFeatureFlag';

const applicationsTexts = {
  da: {
    title: 'Ansøgninger',
    subtitle: 'Gennemgå oplysninger og dokumenter, før du giver adgang til MTOGO.',
    restaurants: 'Restauranter',
    couriers: 'Chauffører',
    waiting: 'ansøgninger afventer handling'
  },
  en: {
    title: 'Applications',
    subtitle: 'Review details and documents before you give access to MTOGO.',
    restaurants: 'Restaurants',
    couriers: 'Couriers',
    waiting: 'applications waiting for action'
  }
};

export default function Applications({ type }) {
  const counts = useApplicationCounts();
  const driverApplication = useFeatureFlag('driverApplication');
  const restaurants = type === 'restaurant' || !driverApplication;
  const texts = useTexts(applicationsTexts);

  return (
    <>
      <PageHead
        title={texts.title}
        subtitle={texts.subtitle}
      />

      <div className={styles.tabs}>
        {restaurants ? (
          <button className={styles.tabActive}>{texts.restaurants} · {counts.restaurants}</button>
        ) : (
          <Link to="/admin/ansoegninger/restaurant" className={styles.tab}>
            {texts.restaurants} · {counts.restaurants}
          </Link>
        )}
        {driverApplication &&
          (restaurants ? (
            <Link to="/admin/ansoegninger/chauffoer" className={styles.tab}>
              {texts.couriers} · {counts.couriers}
            </Link>
          ) : (
            <button className={styles.tabActive}>{texts.couriers} · {counts.couriers}</button>
          ))}
        <span className={styles.tabsRight}>{counts.total} {texts.waiting}</span>
      </div>

      {restaurants ? <RestaurantApplications onDecided={counts.reload} /> : <CourierApplications onDecided={counts.reload} />}
    </>
  );
}
