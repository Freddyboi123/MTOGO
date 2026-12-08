import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchRestaurants } from '../../../utils/api';
import useFeatureFlag from '../../../featureFlags/useFeatureFlag';
import cx from '../../../utils/cx';
import useTexts from '../../../language/useTexts';
import ui from '../../../styles/shared.module.css';
import restaurantImage from '../../../utils/restaurantImage';
import styles from '../Landing.module.css';

const SEARCH_DELAY_MS = 250;
const MAX_FAVORITES = 6;

const landingTexts = {
  da: {
    favorites: {
      title: 'Lokale favoritter',
      lead: 'De steder, du vender tilbage til. Og dem, du ikke har opdaget endnu.',
      seeAll: 'Se alle restauranter →',
      showMore: 'Vis flere',
      loading: 'Henter restauranter…',
      error: 'Restauranterne kunne ikke hentes.',
      noMatch: 'Ingen restauranter matcher dit valg.',
      empty: 'Der er ingen restauranter lige nu.'
    }
  },
  en: {
    favorites: {
      title: 'Local favourites',
      lead: 'The places you keep coming back to. And the ones you have not found yet.',
      seeAll: 'See all restaurants →',
      showMore: 'Show more',
      loading: 'Loading restaurants…',
      error: 'The restaurants could not be loaded.',
      noMatch: 'No restaurants match your choice.',
      empty: 'There are no restaurants right now.'
    }
  }
};

export default function LocalFavorites({ cuisine = '', query = '' }) {
  const restaurantOverview = useFeatureFlag('restaurantOverview');
  const [restaurants, setRestaurants] = useState([]);
  const [status, setStatus] = useState('loading');
  const texts = useTexts(landingTexts).favorites;

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      fetchRestaurants({ cuisine, query })
        .then((data) => {
          if (cancelled) return;
          setRestaurants(data);
          setStatus('ready');
        })
        .catch(() => !cancelled && setStatus('error'));
    }, SEARCH_DELAY_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cuisine, query]);

  const filtered = cuisine !== '' || query.trim() !== '';
  const overviewPath = cuisine ? `/restauranter?cuisine=${cuisine}` : '/restauranter';

  return (
    <section className={cx(ui.page, styles.section)}>
      <div className={styles.sectionHead}>
        <div>
          <h2 className={cx(ui.display, styles.sectionTitle)}>{texts.title}</h2>
          <p className={ui.lead}>
            {texts.lead}
          </p>
        </div>
        {restaurantOverview && (
          <Link to={overviewPath} className={ui.linkAccent}>
            {texts.seeAll}
          </Link>
        )}
      </div>

      {status === 'loading' && <p className={ui.fieldHint}>{texts.loading}</p>}
      {status === 'error' && <p className={ui.fieldHint}>{texts.error}</p>}
      {status === 'ready' && restaurants.length === 0 && (
        <p className={ui.fieldHint}>
          {filtered ? texts.noMatch : texts.empty}
        </p>
      )}

      {status === 'ready' && restaurants.length > 0 && (
        <div className={styles.grid}>
          {restaurants.slice(0, MAX_FAVORITES).map((restaurant) => (
            <Link
              key={restaurant.id}
              to={restaurantOverview ? `/restaurant/${restaurant.id}` : '/'}
              className={styles.card}
            >
              <div className={styles.cardPhoto}>
                <img src={restaurantImage(restaurant)} alt={restaurant.name} />
              </div>
              <div className={styles.cardBody}>
                <h3>{restaurant.name}</h3>
                {restaurant.description && (
                  <p className={styles.cardKind}>{restaurant.description}</p>
                )}
                {restaurant.city && <p className={styles.cardDelivery}>{restaurant.city}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}

      {restaurantOverview && status === 'ready' && restaurants.length > 0 && (
        <p className={styles.showMore}>
          <Link to={overviewPath} className={cx(ui.btn, ui.btnOutline)}>
            {texts.showMore}
          </Link>
        </p>
      )}
    </section>
  );
}
