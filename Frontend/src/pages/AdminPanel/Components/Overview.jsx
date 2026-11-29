import { useEffect, useState } from 'react';
import StatCard from '../../../components/StatCard';
import dash from '../../../components/DashboardLayout.module.css';
import styles from '../AdminPanel.module.css';
import { getAdminOverview } from '../../../utils/api';
import PageHead from './PageHead';
import useTexts from '../../../language/useTexts';
import useFeatureFlag from '../../../featureFlags/useFeatureFlag';

const overviewTexts = {
  da: {
    title: 'Overblik',
    subtitle: 'Status på ordrer, partnere og ansøgninger lige nu.',
    activeOrders: 'Ordrer i gang',
    activeOrdersNote: 'Endnu ikke leveret eller annulleret',
    restaurants: 'Restauranter',
    restaurantsNote: 'Oprettede restauranter',
    couriers: 'Chauffører',
    couriersNote: 'Godkendte chauffører',
    restaurantApplications: 'Restaurantansøgninger',
    courierApplications: 'Chaufføransøgninger',
    waiting: 'Afventer behandling',
    totalApplications: 'Ansøgninger i alt',
    totalNote: 'Restauranter og chauffører'
  },
  en: {
    title: 'Overview',
    subtitle: 'Status on orders, partners and applications right now.',
    activeOrders: 'Orders in progress',
    activeOrdersNote: 'Not yet delivered or cancelled',
    restaurants: 'Restaurants',
    restaurantsNote: 'Created restaurants',
    couriers: 'Couriers',
    couriersNote: 'Approved couriers',
    restaurantApplications: 'Restaurant applications',
    courierApplications: 'Courier applications',
    waiting: 'Waiting for review',
    totalApplications: 'Applications in total',
    totalNote: 'Restaurants and couriers'
  }
};

export default function Overview() {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const texts = useTexts(overviewTexts);
  const driverApplication = useFeatureFlag('driverApplication');

  useEffect(() => {
    getAdminOverview()
      .then((res) => setOverview(res.data))
      .catch((err) => setError(err.message));
  }, []);

  const value = (key) => (overview ? overview[key] : '–');

  return (
    <>
      <PageHead title={texts.title} subtitle={texts.subtitle} />
      {error && <p className={styles.errorText}>{error}</p>}

      <div className={dash.statGrid}>
        <StatCard label={texts.activeOrders} value={value('activeOrders')} note={texts.activeOrdersNote} />
        <StatCard label={texts.restaurants} value={value('restaurants')} note={texts.restaurantsNote} />
        <StatCard label={texts.couriers} value={value('couriers')} note={texts.couriersNote} />
        <StatCard
          label={texts.restaurantApplications}
          value={value('restaurantApplications')}
          note={texts.waiting}
        />
        {driverApplication && (
          <StatCard
            label={texts.courierApplications}
            value={value('courierApplications')}
            note={texts.waiting}
          />
        )}
        <StatCard label={texts.totalApplications} value={value('totalApplications')} note={texts.totalNote} />
      </div>
    </>
  );
}
