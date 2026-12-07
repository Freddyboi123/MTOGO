import RatingStars, { formatRating } from './RatingStars';
import styles from './RestaurantRatingSummary.module.css';
import useLanguage from '../language/useLanguage';
import { pickTexts } from '../language/languages';

const summaryTexts = {
  da: {
    title: 'Bedømmelser',
    categories: {
      averageFoodRating: 'Maden',
      averageOverallRating: 'Samlet oplevelse',
      averageAgentRating: 'Buddet'
    },
    outOf: 'af 5',
    rating: 'bedømmelse',
    ratings: 'bedømmelser',
    none: 'Ingen bedømmelser endnu'
  },
  en: {
    title: 'Ratings',
    categories: {
      averageFoodRating: 'Food',
      averageOverallRating: 'Overall experience',
      averageAgentRating: 'Courier'
    },
    outOf: 'of 5',
    rating: 'rating',
    ratings: 'ratings',
    none: 'No ratings yet'
  }
};

const CATEGORIES = ['averageFoodRating', 'averageOverallRating', 'averageAgentRating'];

export default function RestaurantRatingSummary({ rating }) {
  const { language } = useLanguage();
  const texts = pickTexts(summaryTexts, language);

  if (!rating || rating.ratingCount === 0) {
    return (
      <section className={styles.summary} aria-label={texts.title}>
        <p className={styles.none}>{texts.none}</p>
      </section>
    );
  }

  return (
    <section className={styles.summary} aria-label={texts.title}>
      <p className={styles.count}>
        {rating.ratingCount} {rating.ratingCount === 1 ? texts.rating : texts.ratings}
      </p>
      <dl className={styles.fields}>
        {CATEGORIES.map((category) => (
          <div key={category} className={styles.field}>
            <dt>{texts.categories[category]}</dt>
            <dd>
              <RatingStars value={rating[category]} />
              <span className={styles.value}>
                {formatRating(rating[category], language)} {texts.outOf}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
