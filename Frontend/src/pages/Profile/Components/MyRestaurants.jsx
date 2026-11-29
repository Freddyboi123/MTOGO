import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyRestaurants } from '../../../utils/api';
import cx from '../../../utils/cx';
import useTexts from '../../../language/useTexts';
import ui from '../../../styles/shared.module.css';
import styles from '../Profile.module.css';

const profileTexts = {
  da: {
    partner: 'Restaurantpartner',
    restaurants: {
      title: 'Mine restauranter',
      choose: 'Vælg en restaurant for at åbne dens panel.',
      none: 'Du har ingen restauranter endnu. Ansøg under "Mine ansøgninger".',
      open: 'Åbn restaurantpanel →'
    }
  },
  en: {
    partner: 'Restaurant partner',
    restaurants: {
      title: 'My restaurants',
      choose: 'Choose a restaurant to open its panel.',
      none: 'You have no restaurants yet. Apply under "My applications".',
      open: 'Open restaurant panel →'
    }
  }
};

export default function MyRestaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const all = useTexts(profileTexts);
  const texts = all.restaurants;

  useEffect(() => {
    async function loadRestaurants() {
      try {
        const res = await getMyRestaurants();
        setRestaurants(res.data.data);
      } catch {
        setRestaurants([]);
      }
    }
    loadRestaurants();
  }, []);

  return (
    <>
      <div className={ui.block}>
        <h2>{texts.title}</h2>
        <p className={styles.sectionHint}>
          {restaurants.length > 0
            ? texts.choose
            : texts.none}
        </p>
      </div>
      {restaurants.map((restaurant) => (
        <article className={styles.statusCard} key={restaurant.id}>
          <div className={ui.sectionLabel}>{all.partner}</div>
          <h3>{restaurant.name}</h3>
          <p className={styles.statusMeta}>
            {restaurant.street}, {restaurant.postalCode} {restaurant.city}
          </p>
          <Link
            to={`/restaurantpanel/${restaurant.id}`}
            className={cx(ui.btn, ui.btnPrimary, ui.btnSmall, ui.btnBlock, styles.statusAction)}
          >
            {texts.open}
          </Link>
        </article>
      ))}
    </>
  );
}
