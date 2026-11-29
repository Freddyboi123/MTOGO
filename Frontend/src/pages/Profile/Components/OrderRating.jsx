import { useState } from 'react';
import { rateOrder } from '../../../utils/api';
import ui from '../../../styles/shared.module.css';
import styles from '../Profile.module.css';
import useTexts from '../../../language/useTexts';
import cx from '../../../utils/cx';

const ratingTexts = {
  da: {
    title: 'Bedøm din ordre',
    given: 'Din bedømmelse',
    hint: 'Giv maden, den samlede oplevelse og buddet 1 til 5 stjerner. Du kan kun bedømme ordren én gang.',
    categories: {
      foodRating: 'Maden',
      overallRating: 'Samlet oplevelse',
      agentRating: 'Buddet'
    },
    stars: 'stjerner',
    outOf: 'af 5',
    comment: 'Kommentar (valgfri)',
    submit: 'Send bedømmelse',
    sending: 'Sender…',
    error: 'Din bedømmelse kunne ikke sendes.'
  },
  en: {
    title: 'Rate your order',
    given: 'Your rating',
    hint: 'Give the food, the overall experience and the courier 1 to 5 stars. You can only rate the order once.',
    categories: {
      foodRating: 'Food',
      overallRating: 'Overall experience',
      agentRating: 'Courier'
    },
    stars: 'stars',
    outOf: 'of 5',
    comment: 'Comment (optional)',
    submit: 'Send rating',
    sending: 'Sending…',
    error: 'Your rating could not be sent.'
  }
};

const CATEGORIES = ['foodRating', 'overallRating', 'agentRating'];
const SCORES = [1, 2, 3, 4, 5];
const MAX_COMMENT_LENGTH = 255;

function Stars({ value }) {
  return (
    <span className={styles.ratingStars} aria-hidden="true">
      {SCORES.map((score) => (score <= value ? '★' : '☆')).join('')}
    </span>
  );
}

export default function OrderRating({ order, onRated }) {
  const texts = useTexts(ratingTexts);
  const [ratings, setRatings] = useState({});
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  if (order.feedback) {
    return (
      <section className={styles.rating} aria-label={texts.given}>
        <h3>{texts.given}</h3>
        <dl className={styles.ratingSummary}>
          {CATEGORIES.map((category) => (
            <div key={category}>
              <dt>{texts.categories[category]}</dt>
              <dd>
                <Stars value={order.feedback[category]} /> {order.feedback[category]} {texts.outOf}
              </dd>
            </div>
          ))}
        </dl>
        {order.feedback.comment && <p className={styles.ratingComment}>{order.feedback.comment}</p>}
      </section>
    );
  }

  const complete = CATEGORIES.every((category) => ratings[category]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      const res = await rateOrder(order.id, { ...ratings, comment: comment.trim() || undefined });
      onRated(res.data);
    } catch (err) {
      setError(err.message || texts.error);
      setSending(false);
    }
  }

  return (
    <form className={styles.rating} aria-label={texts.title} onSubmit={handleSubmit}>
      <h3>{texts.title}</h3>
      <p className={ui.fieldHint}>{texts.hint}</p>

      {CATEGORIES.map((category) => (
        <fieldset key={category} className={styles.ratingRow}>
          <legend>{texts.categories[category]}</legend>
          <div className={styles.ratingButtons}>
            {SCORES.map((score) => (
              <button
                key={score}
                type="button"
                className={cx(styles.ratingStar, score <= (ratings[category] ?? 0) && styles.ratingStarOn)}
                aria-label={`${texts.categories[category]}: ${score} ${texts.stars}`}
                aria-pressed={ratings[category] === score}
                onClick={() => setRatings((current) => ({ ...current, [category]: score }))}
              >
                ★
              </button>
            ))}
          </div>
        </fieldset>
      ))}

      <div className={ui.field}>
        <label htmlFor="rating-comment">{texts.comment}</label>
        <textarea
          id="rating-comment"
          maxLength={MAX_COMMENT_LENGTH}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
      </div>

      {error && <p className={styles.ratingError} role="alert">{error}</p>}

      <button type="submit" className={cx(ui.btn, ui.btnPrimary, ui.btnBlock)} disabled={!complete || sending}>
        {sending ? texts.sending : texts.submit}
      </button>
    </form>
  );
}
