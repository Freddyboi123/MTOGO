import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import cx from '../utils/cx';
import ui from '../styles/shared.module.css';
import styles from './RestaurantMenu.module.css';
import { fetchMenu, fetchRestaurant, fetchRestaurantRating } from '../utils/api';
import RestaurantRatingSummary from '../components/RestaurantRatingSummary';
import RestaurantReviews from '../components/RestaurantReviews';
import useFeatureFlag from '../featureFlags/useFeatureFlag';
import restaurantImage from '../utils/restaurantImage';
import useBasket from '../basket/useBasket';
import useTexts from '../language/useTexts';

const basketTranslations = {
  da: {
    title: 'Din bestilling',
    empty: 'Din kurv er tom. Tilføj en ret fra menuen.',
    from: 'Fra',
    otherRestaurant: 'Din kurv har retter fra en anden restaurant. Du kan kun bestille fra én restaurant ad gangen.',
    emptyAndAdd: 'Tøm kurven og tilføj',
    keep: 'Behold min bestilling',
    fewer: 'Færre',
    more: 'Flere',
    total: 'I alt',
    checkout: 'Gå til betaling',
    fine: 'Alle priser er inkl. levering og moms.',
    add: 'Tilføj'
  },
  en: {
    title: 'Your order',
    empty: 'Your basket is empty. Add a dish from the menu.',
    from: 'From',
    otherRestaurant: 'Your basket has dishes from another restaurant. You can only order from one restaurant at a time.',
    emptyAndAdd: 'Empty the basket and add',
    keep: 'Keep my order',
    fewer: 'Fewer',
    more: 'More',
    total: 'Total',
    checkout: 'Go to payment',
    fine: 'All prices include delivery and VAT.',
    add: 'Add'
  }
};

const restaurantMenuTexts = {
  da: {
    back: '← Alle restauranter',
    loading: 'Henter menuen…',
    error: 'Restauranten kunne ikke findes. Prøv igen om lidt.',
    emptyMenu: 'Restauranten har ikke tilføjet en menu endnu.',
    emptyCategory: 'Der er ingen retter i denne kategori endnu.',
    unavailable: 'Udsolgt',
    currency: 'kr.',
    phone: 'Tlf.'
  },
  en: {
    back: '← All restaurants',
    loading: 'Loading the menu…',
    error: 'The restaurant could not be found. Please try again shortly.',
    emptyMenu: 'The restaurant has not added a menu yet.',
    emptyCategory: 'There are no dishes in this category yet.',
    unavailable: 'Sold out',
    currency: 'kr.',
    phone: 'Phone'
  }
};

function formatPrice(price) {
  return `${Number(price).toLocaleString('da-DK', { maximumFractionDigits: 2 })} ${restaurantMenuTexts.da.currency}`;
}

export default function RestaurantMenu() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [status, setStatus] = useState('loading');
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [pendingItem, setPendingItem] = useState(null);
  const [rating, setRating] = useState(null);
  const ordering = useFeatureFlag('ordering');
  const ratingsEnabled = useFeatureFlag('ratings');
  const { basket, total, add, increase, decrease, isOtherRestaurant } = useBasket();
  const restaurantMenu = useTexts(restaurantMenuTexts);
  const basketTexts = useTexts(basketTranslations);

  useEffect(() => {
    setStatus('loading');
    Promise.all([fetchRestaurant(id), fetchMenu(id)])
      .then(([restaurantData, menuData]) => {
        setRestaurant(restaurantData);
        setMenu(menuData);
        setSelectedCategoryId(menuData[0]?.id ?? null);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, [id]);

  // Loaded on its own, so the menu still shows if the ratings can not be fetched
  useEffect(() => {
    setRating(null);
    if (!ratingsEnabled) return;
    let cancelled = false;
    fetchRestaurantRating(id)
      .then((data) => !cancelled && setRating(data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id, ratingsEnabled]);

  function handleAdd(item) {
    if (isOtherRestaurant(restaurant.id)) {
      setPendingItem(item);
      return;
    }
    add(restaurant, item);
  }

  function emptyAndAdd() {
    add(restaurant, pendingItem);
    setPendingItem(null);
  }

  const selectedCategory = menu.find((category) => category.id === selectedCategoryId);
  const address = restaurant
    ? [restaurant.street, [restaurant.postalCode, restaurant.city].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join(', ')
    : '';

  return (
    <>
      <SiteHeader />

      <div className={styles.cover}>
        <img src={restaurantImage(restaurant)} alt={restaurant?.name ?? ''} />
        <Link to="/restauranter" className={styles.back}>
          {restaurantMenu.back}
        </Link>
      </div>

      {status !== 'ready' && (
        <section className={cx(ui.page, styles.head)}>
          <p className={styles.state}>
            {status === 'loading' ? restaurantMenu.loading : restaurantMenu.error}
          </p>
        </section>
      )}

      {status === 'ready' && (
        <section className={cx(ui.page, styles.head)}>
          <div>
            {restaurant.city && <p className={ui.eyebrow}>{restaurant.city}</p>}
            <h1 className={styles.title}>{restaurant.name}</h1>
            {restaurant.description && (
              <p className={cx(ui.lead, styles.description)}>{restaurant.description}</p>
            )}
            <p className={styles.meta}>
              {[address, restaurant.phoneNumber && `${restaurantMenu.phone} ${restaurant.phoneNumber}`].filter(Boolean).join('     ·     ')}
            </p>
          </div>
          {rating && (
            <div className={styles.headAside}>
              <RestaurantRatingSummary rating={rating} />
            </div>
          )}
        </section>
      )}

      <section className={cx(ui.page, ordering ? styles.layout : styles.layoutMenuOnly)}>
        <div>
          {status === 'ready' && menu.length === 0 && (
            <p className={styles.state}>{restaurantMenu.emptyMenu}</p>
          )}

          {status === 'ready' && menu.length > 0 && (
            <>
              <div className={styles.tabs}>
                {menu.map((category) => (
                  <button
                    key={category.id}
                    className={category.id === selectedCategoryId ? styles.tabActive : styles.tab}
                    onClick={() => setSelectedCategoryId(category.id)}
                  >
                    {category.name}
                  </button>
                ))}
              </div>

              <div className={styles.intro}>
                <h2>{selectedCategory.name}</h2>
              </div>

              {selectedCategory.items.length === 0 && (
                <p className={styles.state}>{restaurantMenu.emptyCategory}</p>
              )}

              <div className={styles.menuGrid}>
                {selectedCategory.items.map((item) => (
                  <article
                    className={item.available === false ? styles.itemUnavailable : styles.item}
                    key={item.id}
                  >
                    <div>
                      <h3>{item.name}</h3>
                      {item.description && <p>{item.description}</p>}
                      {item.available === false && (
                        <div className={styles.itemFlag}>{restaurantMenu.unavailable}</div>
                      )}
                      <div className={styles.itemPrice}>{formatPrice(item.price)}</div>
                    </div>
                    {ordering && (
                      <button
                        className={styles.addButton}
                        aria-label={`${basketTexts.add} ${item.name}`}
                        disabled={item.available === false}
                        onClick={() => handleAdd(item)}
                      >
                        +
                      </button>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </div>

        {ordering && (
          <aside className={styles.basket}>
            <h2>{basketTexts.title}</h2>

            {pendingItem && (
              <div className={styles.conflict}>
                <p>{basketTexts.otherRestaurant}</p>
                <div className={styles.conflictActions}>
                  <button className={cx(ui.btn, ui.btnPrimary)} onClick={emptyAndAdd}>
                    {basketTexts.emptyAndAdd}
                  </button>
                  <button className={cx(ui.btn, ui.btnOutline)} onClick={() => setPendingItem(null)}>
                    {basketTexts.keep}
                  </button>
                </div>
              </div>
            )}

            {basket.lines.length === 0 && <p className={styles.emptyBasket}>{basketTexts.empty}</p>}

            {basket.lines.length > 0 && (
              <>
                <p className={styles.address}>
                  {basketTexts.from} {basket.restaurantName}
                </p>

                {basket.lines.map((line) => (
                  <div className={styles.line} key={line.menuItemId}>
                    <div className={styles.lineRow}>
                      <span>
                        {line.quantity} × {line.name}
                      </span>
                      <span>{formatPrice(line.price * line.quantity)}</span>
                    </div>
                    <div className={styles.quantity}>
                      <button aria-label={basketTexts.fewer} onClick={() => decrease(line.menuItemId)}>
                        −
                      </button>
                      <span>{line.quantity}</span>
                      <button aria-label={basketTexts.more} onClick={() => increase(line.menuItemId)}>
                        +
                      </button>
                    </div>
                  </div>
                ))}

                <hr className={ui.divider} />

                <div className={ui.sumTotal}>
                  <span>{basketTexts.total}</span>
                  <span>{formatPrice(total)}</span>
                </div>

                <Link
                  to="/betaling"
                  className={cx(ui.btn, ui.btnPrimary, ui.btnBlock, styles.checkoutButton)}
                >
                  {basketTexts.checkout} · {formatPrice(total)}
                </Link>
              </>
            )}

            <p className={styles.fine}>{basketTexts.fine}</p>
          </aside>
        )}
      </section>

      {status === 'ready' && rating && (
        <div className={ui.page}>
          <RestaurantReviews comments={rating.latestComments} />
        </div>
      )}

      <SiteFooter variant="slim" />
    </>
  );
}
