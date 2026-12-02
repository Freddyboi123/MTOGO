import RatingStars from './RatingStars';
import styles from './RestaurantReviews.module.css';
import useLanguage from '../language/useLanguage';
import { pickTexts } from '../language/languages';

const reviewTexts = {
  da: {
    title: 'Hvad siger kunderne',
    none: 'Ingen kunder har skrevet en kommentar endnu.',
    categories: {
      foodRating: 'Maden',
      overallRating: 'Samlet',
      agentRating: 'Buddet'
    }
  },
  en: {
    title: 'What customers say',
    none: 'No customers have written a comment yet.',
    categories: {
      foodRating: 'Food',
      overallRating: 'Overall',
      agentRating: 'Courier'
    }
  }
};

const CATEGORIES = ['foodRating', 'overallRating', 'agentRating'];

function formatDate(value, language) {
  return new Date(value).toLocaleDateString(language === 'en' ? 'en-GB' : 'da-DK', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export default function RestaurantReviews({ comments }) {
  const { language } = useLanguage();
  const texts = pickTexts(reviewTexts, language);

  return (
    <section className={styles.reviews} aria-label={texts.title}>
      <h2 className={styles.title}>{texts.title}</h2>

      {(!comments || comments.length === 0) && <p className={styles.none}>{texts.none}</p>}

      {comments?.length > 0 && (
        <ul className={styles.list}>
          {comments.map((review, index) => (
            <li key={`${review.createdAt}-${index}`} className={styles.review}>
              <div className={styles.head}>
                <dl className={styles.scores}>
                  {CATEGORIES.map((category) => (
                    <div key={category}>
                      <dt>{texts.categories[category]}</dt>
                      <dd>
                        <RatingStars value={review[category]} />
                        <span className={styles.srOnly}>{review[category]} / 5</span>
                      </dd>
                    </div>
                  ))}
                </dl>
                {review.createdAt && (
                  <time className={styles.date} dateTime={review.createdAt}>
                    {formatDate(review.createdAt, language)}
                  </time>
                )}
              </div>
              <p className={styles.comment}>{review.comment}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
