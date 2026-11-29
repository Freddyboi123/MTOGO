import styles from '../AdminPanel.module.css';
import useTexts from '../../../language/useTexts';

const closeTexts = {
  da: { close: 'Luk besked' },
  en: { close: 'Close message' }
};

const feedbackIcons = {
  APPROVED: '✓',
  REJECTED: '✕',
  MORE_INFORMATION_NEEDED: '?'
};

const feedbackClasses = {
  APPROVED: styles.feedbackApproved,
  REJECTED: styles.feedbackRejected,
  MORE_INFORMATION_NEEDED: styles.feedbackInfo
};

export default function DecisionFeedback({ feedback, onClose }) {
  const texts = useTexts(closeTexts);

  return (
    <div role="status" className={feedbackClasses[feedback.status]}>
      <span className={styles.feedbackIcon}>{feedbackIcons[feedback.status]}</span>
      <div>
        <strong>{feedback.title}</strong>
        <p>{feedback.mail}</p>
      </div>
      <button className={styles.feedbackClose} onClick={onClose} aria-label={texts.close}>
        ×
      </button>
    </div>
  );
}
