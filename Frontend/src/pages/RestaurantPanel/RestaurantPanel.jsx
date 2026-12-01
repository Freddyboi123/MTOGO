import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import useTexts from '../../language/useTexts';
import DashboardLayout from '../../components/DashboardLayout';
import { getMyRestaurant } from '../../utils/api';
import cx from '../../utils/cx';
import ui from '../../styles/shared.module.css';
import dash from '../../components/DashboardLayout.module.css';
import styles from './RestaurantPanel.module.css';
import PanelStats from './Components/PanelStats';
import RestaurantInfo from './Components/RestaurantInfo';
import MenuPanel from './Components/MenuPanel';
import OpeningHours from './Components/OpeningHours';
import ActiveOrders from './Components/ActiveOrders';
import useFeatureFlag from '../../featureFlags/useFeatureFlag';

const restaurantPanelTranslations = {
  da: {
    publicPage: 'Se offentlig side ↗',
    nav: {
      overview: 'Overblik',
      orders: 'Ordrer',
      restaurant: 'Min restaurant',
      menu: 'Menu & varer',
      hours: 'Åbningstider'
    },
    role: 'Restaurantpartner',
    breadcrumb: 'Restaurantpanel',
    loading: 'Henter restaurant…',
    back: '← Tilbage til mine restauranter',
    eyebrow: 'Dit køkken på MTOGO',
    title: 'Min restaurant',
    subtitle: 'Administrer din side, hold menuen frisk, og få overblik over dagens ordrer.'
  },
  en: {
    publicPage: 'See public page ↗',
    nav: {
      overview: 'Overview',
      orders: 'Orders',
      restaurant: 'My restaurant',
      menu: 'Menu & items',
      hours: 'Opening hours'
    },
    role: 'Restaurant partner',
    breadcrumb: 'Restaurant panel',
    loading: 'Loading restaurant…',
    back: '← Back to my restaurants',
    eyebrow: 'Your kitchen on MTOGO',
    title: 'My restaurant',
    subtitle: 'Manage your page, keep the menu fresh, and get an overview of the orders of the day.'
  }
};

const buildItems = (id, ordering, openingHours, nav) =>
  [
    { to: `/restaurantpanel/${id}/overblik`, label: nav.overview },
    ordering && { to: `/restaurantpanel/${id}/ordrer`, label: nav.orders },
    { to: `/restaurantpanel/${id}`, label: nav.restaurant },
    { to: `/restaurantpanel/${id}/menu`, label: nav.menu },
    openingHours && { to: `/restaurantpanel/${id}/aabningstider`, label: nav.hours }
  ].filter(Boolean);

const sectionIds = {
  overblik: 'overblik',
  ordrer: 'ordrer',
  menu: 'menu',
  aabningstider: 'menu'
};

export default function RestaurantPanel() {
  const { id, '*': section } = useParams();
  const [myRestaurant, setMyRestaurant] = useState(null);
  const [error, setError] = useState('');
  const ordering = useFeatureFlag('ordering');
  const openingHours = useFeatureFlag('openingHours');
  const texts = useTexts(restaurantPanelTranslations);

  async function loadRestaurant() {
    try {
      const res = await getMyRestaurant(id);
      setMyRestaurant(res.data.data);
      setError('');
    } catch (err) {
      setMyRestaurant(null);
      setError(err.message);
    }
  }

  useEffect(() => {
    loadRestaurant();
  }, [id]);

  const loaded = Boolean(myRestaurant);

  useEffect(() => {
    if (!loaded) {
      return;
    }
    const target = document.getElementById(sectionIds[section] ?? 'restaurant');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [section, loaded]);

  if (!myRestaurant) {
    return (
      <DashboardLayout
        role={texts.role}
        items={buildItems(id, ordering, openingHours, texts.nav)}
        breadcrumb={texts.breadcrumb}
        user={texts.role}
        helpLink
      >
        <p className={ui.fieldHint}>{error || texts.loading}</p>
        <Link to="/min-profil" state={{ section: 'Mine restauranter' }} className={ui.linkAccent}>
          {texts.back}
        </Link>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role={texts.role}
      items={buildItems(id, ordering, openingHours, texts.nav)}
      breadcrumb={`${myRestaurant.name}  /  ${texts.breadcrumb}`}
      user="Luca Moretti"
      helpLink
    >
      <div className={dash.head}>
        <div>
          <p className={ui.eyebrow}>{texts.eyebrow}</p>
          <h1 className={dash.title}>{texts.title}</h1>
          <p className={dash.subtitle}>
            {texts.subtitle}
          </p>
        </div>
        <div className={dash.actions}>
          <Link to={`/restaurant/${id}`} className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}>
            {texts.publicPage}
          </Link>
        </div>
      </div>

      <div id="overblik">
        <PanelStats categories={myRestaurant.categories ?? []} />
      </div>
      <div id="restaurant">
        <RestaurantInfo myRestaurant={myRestaurant} onRestaurantChanged={setMyRestaurant} />
      </div>

      <div id="menu" className={openingHours ? styles.split : styles.single}>
        <MenuPanel restaurantId={id} categories={myRestaurant.categories ?? []} onMenuChanged={loadRestaurant} />
        {openingHours && <OpeningHours />}
      </div>

      {ordering && (
        <div id="ordrer">
          <ActiveOrders restaurantId={id} />
        </div>
      )}
    </DashboardLayout>
  );
}
