import { useEffect } from 'react';
import ui from '../../../styles/shared.module.css';
import styles from '../Profile.module.css';
import useTexts from '../../../language/useTexts';
import useFeatureFlag from '../../../featureFlags/useFeatureFlag';
import OrderRating from './OrderRating';

const profileTexts = {
  da: {
    order: {
      close: 'Luk',
      date: 'Dato',
      status: 'Status',
      total: 'Total',
      expected: 'Forventet levering',
      around: 'ca. kl.'
    }
  },
  en: {
    order: {
      close: 'Close',
      date: 'Date',
      status: 'Status',
      total: 'Total',
      expected: 'Expected delivery',
      around: 'around'
    }
  }
};

export default function OrderDetailsModal({ order, formatPrice, statusText, onClose, onRated }) {
  const texts = useTexts(profileTexts).order;
  const ratings = useFeatureFlag('ratings');

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const date = order.createdAt
    ? new Date(order.createdAt).toLocaleString('da-DK', { dateStyle: 'medium', timeStyle: 'short' })
    : '';

  const active = order.status !== 'DELIVERED' && order.status !== 'CANCELLED';
  const expectedDelivery = order.expectedDeliveryAt && active
    ? new Date(order.expectedDeliveryAt).toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label={order.restaurantName}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.modalHead}>
          <h2>{order.restaurantName}</h2>
          <button type="button" className={styles.modalClose} aria-label={texts.close} onClick={onClose}>
            ×
          </button>
        </div>

        <dl className={styles.orderMeta}>
          <div>
            <dt>{texts.date}</dt>
            <dd>{date}</dd>
          </div>
          <div>
            <dt>{texts.status}</dt>
            <dd>{statusText(order.status)}</dd>
          </div>
          {expectedDelivery && (
            <div>
              <dt>{texts.expected}</dt>
              <dd>{texts.around} {expectedDelivery}</dd>
            </div>
          )}
        </dl>

        <ul className={styles.orderLines}>
          {(order.lines ?? []).map((line, index) => (
            <li key={line.menuItemId ?? `${line.itemName}-${index}`}>
              <span>
                {line.quantity} × {line.itemName}
              </span>
              <span>{formatPrice(line.unitPrice * line.quantity)}</span>
            </li>
          ))}
        </ul>

        <hr className={ui.divider} />

        <div className={ui.sumTotal}>
          <span>{texts.total}</span>
          <span>{formatPrice(order.total)}</span>
        </div>

        {ratings && order.status === 'DELIVERED' && <OrderRating order={order} onRated={onRated} />}
      </div>
    </div>
  );
}
