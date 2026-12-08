import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import SiteHeader from '../../components/SiteHeader';
import SiteFooter from '../../components/SiteFooter';
import RestaurantFilters from '../../components/RestaurantFilters';
import cx from '../../utils/cx';
import ui from '../../styles/shared.module.css';
import styles from './Restaurants.module.css';
import useLanguage from '../../language/useLanguage';
import { pickTexts } from '../../language/languages';
import { fetchRestaurantRatings, fetchRestaurants } from '../../utils/api';
import restaurantImage from '../../utils/restaurantImage';
import { cuisineLabel } from '../../components/RestaurantFilters';
import { formatRating } from '../../components/RatingStars';
import useFeatureFlag from '../../featureFlags/useFeatureFlag';

const SEARCH_DELAY_MS = 250;
const PAGE_SIZE = 9;

const restaurantListTexts = {
  da: {
    eyebrow: 'Alle restauranter',
    title: 'Find dit næste måltid',
    lead: 'Udforsk restauranterne på MTOGO, og vælg hvor du vil bestille fra.',
    sortedBy: 'Sorteret efter afstand til',
    clearAddress: 'Fjern adresse',
    loading: 'Henter restauranter…',
    error: 'Restauranterne kunne ikke hentes. Prøv igen om lidt.',
    outOfReach: 'Der er ingen restauranter inden for rækkevidde af din adresse.',
    noMatch: 'Ingen restauranter matcher dit valg.',
    empty: 'Der er ingen restauranter endnu.',
    away: 'km væk',
    rating: 'bedømmelse',
    ratings: 'bedømmelser',
    noRatings: 'Ingen bedømmelser endnu',
    previous: 'Forrige',
    next: 'Næste',
    page: 'Side',
    of: 'af'
  },
  en: {
    eyebrow: 'All restaurants',
    title: 'Find your next meal',
    lead: 'Explore the restaurants on MTOGO, and choose where to order from.',
    sortedBy: 'Sorted by distance to',
    clearAddress: 'Remove address',
    loading: 'Loading restaurants…',
    error: 'The restaurants could not be loaded. Please try again shortly.',
    outOfReach: 'There are no restaurants within reach of your address.',
    noMatch: 'No restaurants match your choice.',
    empty: 'There are no restaurants yet.',
    away: 'km away',
    rating: 'rating',
    ratings: 'ratings',
    noRatings: 'No ratings yet',
    previous: 'Previous',
    next: 'Next',
    page: 'Page',
    of: 'of'
  }
};

export default function Restaurants() {
  const location = useLocation();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const texts = pickTexts(restaurantListTexts, language);
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [restaurants, setRestaurants] = useState([]);
  const [status, setStatus] = useState('loading');
  const [page, setPage] = useState(1);
  const [ratings, setRatings] = useState(null);
  const ratingsEnabled = useFeatureFlag('ratings');
  const showRatings = ratingsEnabled && ratings !== null;
  const cuisine = searchParams.get('cuisine') ?? '';
  const near = location.state?.near ?? null;

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      fetchRestaurants({ cuisine, query, latitude: near?.latitude, longitude: near?.longitude })
        .then((data) => {
          if (cancelled) return;
          setRestaurants(data);
          setPage(1);
          setStatus('ready');
        })
        .catch(() => !cancelled && setStatus('error'));
    }, SEARCH_DELAY_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cuisine, query, near?.latitude, near?.longitude]);

  // The list still shows without ratings if they can not be fetched
  useEffect(() => {
    if (!ratingsEnabled) return;
    let cancelled = false;
    fetchRestaurantRatings()
      .then((list) => {
        if (cancelled) return;
        setRatings(Object.fromEntries(list.map((rating) => [rating.restaurantId, rating])));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ratingsEnabled]);

  function handleCuisineChange(value) {
    setSearchParams(value ? { cuisine: value } : {}, { replace: true, state: location.state });
  }

  function clearNear() {
    navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
  }

  const filtered = cuisine !== '' || query.trim() !== '';
  const pageCount = Math.ceil(restaurants.length / PAGE_SIZE);
  const pageRestaurants = restaurants.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <>
      <SiteHeader />

      <section className={cx(ui.page, styles.section)}>
        <p className={ui.eyebrow}>{texts.eyebrow}</p>
        <h1 className={cx(ui.display, styles.title)}>{texts.title}</h1>
        <p className={cx(ui.lead, styles.lead)}>
          {texts.lead}
        </p>

        <RestaurantFilters
          cuisine={cuisine}
          onCuisineChange={handleCuisineChange}
          query={query}
          onQueryChange={setQuery}
        />

        {near && (
          <p className={styles.near}>
            {texts.sortedBy} {near.label}.{' '}
            <button type="button" className={styles.nearClear} onClick={clearNear}>
              {texts.clearAddress}
            </button>
          </p>
        )}

        <div className={styles.results}>
          {status === 'loading' && <p className={styles.state}>{texts.loading}</p>}
          {status === 'error' && (
            <p className={styles.state}>{texts.error}</p>
          )}
          {status === 'ready' && restaurants.length === 0 && (
            <p className={styles.state}>
              {near
                ? texts.outOfReach
                : filtered
                  ? texts.noMatch
                  : texts.empty}
            </p>
          )}

          {status === 'ready' && restaurants.length > 0 && (
            <div className={styles.grid}>
              {pageRestaurants.map((restaurant) => (
                <Link
                  key={restaurant.id}
                  to={`/restaurant/${restaurant.id}`}
                  className={styles.card}
                >
                  <div className={styles.cardPhoto}>
                    <img src={restaurantImage(restaurant)} alt={restaurant.name} />
                  </div>
                  <div className={styles.cardBody}>
                    <h2>{restaurant.name}</h2>
                    {restaurant.cuisine && (
                      <p className={styles.cardCuisine}>{cuisineLabel(restaurant.cuisine, language)}</p>
                    )}
                    {restaurant.description && (
                      <p className={styles.cardDescription}>{restaurant.description}</p>
                    )}
                    {showRatings && ratings[restaurant.id] && (
                      <p className={styles.cardRating}>
                        <span className={styles.cardRatingStar} aria-hidden="true">★</span>
                        <span>{formatRating(ratings[restaurant.id].averageOverallRating, language)}</span>
                        <span className={styles.cardRatingCount}>
                          ({ratings[restaurant.id].ratingCount}{' '}
                          {ratings[restaurant.id].ratingCount === 1 ? texts.rating : texts.ratings})
                        </span>
                      </p>
                    )}
                    {showRatings && !ratings[restaurant.id] && (
                      <p className={cx(styles.cardRating, styles.cardRatingNone)}>{texts.noRatings}</p>
                    )}
                    {restaurant.city && <p className={styles.cardCity}>{restaurant.city}</p>}
                    {restaurant.distanceKm != null && (
                      <p className={styles.cardDistance}>
                        {restaurant.distanceKm.toLocaleString('da-DK')} {texts.away}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}

          {status === 'ready' && pageCount > 1 && (
            <div className={styles.pagination}>
              <button
                type="button"
                className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                {texts.previous}
              </button>
              <span>
                {texts.page} {page} {texts.of} {pageCount}
              </span>
              <button
                type="button"
                className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
                disabled={page === pageCount}
                onClick={() => setPage(page + 1)}
              >
                {texts.next}
              </button>
            </div>
          )}
        </div>
      </section>

      <SiteFooter />
    </>
  );
}
