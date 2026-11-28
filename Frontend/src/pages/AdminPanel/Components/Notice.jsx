import { useEffect } from 'react';
import styles from '../AdminPanel.module.css';
import useTexts from '../../../language/useTexts';

const closeTexts = {
  da: { close: 'Luk besked' },
  en: { close: 'Close message' }
};

export default function Notice({ notice, onClose }) {
  const texts = useTexts(closeTexts);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(onClose, 7000);
    return () => clearTimeout(timer);
  }, [notice, onClose]);

  if (!notice) return null;

  return (
    <div
      key={notice.id}
      role="status"
      className={notice.error ? styles.feedbackRejected : styles.feedbackApproved}
    >
      <span className={styles.feedbackIcon}>{notice.error ? '✕' : '✓'}</span>
      <div>
        <strong>{notice.title}</strong>
        {notice.text && <p>{notice.text}</p>}
      </div>
      <button className={styles.feedbackClose} onClick={onClose} aria-label={texts.close}>
        ×
      </button>
    </div>
  );
}

export function makeNotice(title, text, error = false) {
  return { id: Date.now(), title, text, error };
}
