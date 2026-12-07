import styles from './RatingStars.module.css';

const SCORES = [1, 2, 3, 4, 5];

export function formatRating(value, language) {
  return Number(value).toLocaleString(language === 'en' ? 'en-GB' : 'da-DK', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
}

// Read only stars for a rating from 1 to 5. An average such as 4.3 is shown as the nearest whole star.
export default function RatingStars({ value }) {
  const filled = Math.round(value ?? 0);

  return (
    <span className={styles.stars} aria-hidden="true">
      {SCORES.map((score) => (
        <span key={score} className={score <= filled ? styles.on : styles.off}>
          ★
        </span>
      ))}
    </span>
  );
}
