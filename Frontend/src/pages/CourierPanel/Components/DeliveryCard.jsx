import React from 'react';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../CourierPanel.module.css';
import useTexts from '../../../language/useTexts';

const deliveryCardTexts = {
  da: {
    order: 'ORDRE',
    expectedPickup: 'Forventet afhentning:',
    hide: 'Skjul detaljer',
    show: 'Se detaljer'
  },
  en: {
    order: 'ORDER',
    expectedPickup: 'Expected pickup:',
    hide: 'Hide details',
    show: 'See details'
  }
};

export default function DeliveryCard({ delivery, label, pickupTime, expanded, onToggle }) {
  const texts = useTexts(deliveryCardTexts);

  return (
    <article className={styles.delivery}>
      <div>
        <div className={styles.deliveryLabel}>
          {label} · {texts.order} {delivery.orderId}
        </div>
        <h3 className={styles.deliveryName}>{delivery.restaurantName}</h3>
        <p className={styles.deliveryRoute}>{texts.expectedPickup} {pickupTime}</p>
      </div>
      <button
        type="button"
        className={cx(ui.btn, ui.btnDark, ui.btnSmall)}
        aria-expanded={expanded}
        onClick={onToggle}
      >
        {expanded ? texts.hide : texts.show}
      </button>
    </article>
  );
}
