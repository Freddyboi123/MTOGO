import React from 'react';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../CourierPanel.module.css';
import DeliveryEstimate from './DeliveryEstimate';
import useTexts from '../../../language/useTexts';

const deliveryDetailsTexts = {
  da: {
    title: 'Ordredetaljer',
    choose: 'Vælg en levering for at se afhentnings- og leveringsadresse.',
    orderNumber: 'Ordrenummer:',
    pickup: 'RESTAURANT / AFHENTNING',
    delivery: 'KUNDE / LEVERING',
    expectedPickup: 'FORVENTET AFHENTNING',
    status: 'LEVERINGSSTATUS',
    accepting: 'Accepterer...',
    accept: 'Accepter levering'
  },
  en: {
    title: 'Order details',
    choose: 'Choose a delivery to see the pickup and delivery address.',
    orderNumber: 'Order number:',
    pickup: 'RESTAURANT / PICKUP',
    delivery: 'CUSTOMER / DELIVERY',
    expectedPickup: 'EXPECTED PICKUP',
    status: 'DELIVERY STATUS',
    accepting: 'Accepting...',
    accept: 'Accept delivery'
  }
};

export default function DeliveryDetails({
  selected,
  myDeliveries,
  pickupAddress,
  deliveryAddress,
  pickupTime,
  statusLabel,
  actionLabel,
  updating,
  accepting,
  savingEstimate,
  onSaveEstimate,
  onStatusUpdate,
  onAccept
}) {
  const texts = useTexts(deliveryDetailsTexts);

  return (
    <section aria-label={texts.title} className={ui.block}>
      <h2 className={styles.detailsTitle}>{texts.title}</h2>
      {!selected ? (
        <p className={styles.message}>{texts.choose}</p>
      ) : (
        <>
          <p className={styles.orderNumber}>{texts.orderNumber} {selected.orderId}</p>
          <div className={styles.detail}>
            <span className={ui.sectionLabel}>{texts.pickup}</span>
            <strong>{selected.restaurantName}</strong>
            <p>{pickupAddress}</p>
          </div>
          <div className={styles.detail}>
            <span className={ui.sectionLabel}>{texts.delivery}</span>
            <p>{deliveryAddress}</p>
          </div>
          <div className={styles.detail}>
            <span className={ui.sectionLabel}>{texts.expectedPickup}</span>
            <p>{pickupTime}</p>
          </div>
          {myDeliveries && selected.orderStatus !== 'CANCELLED' && (
            <DeliveryEstimate
              key={selected.orderId}
              delivery={selected}
              saving={savingEstimate === selected.orderId}
              onSave={onSaveEstimate}
            />
          )}
          {myDeliveries ? (
            <div className={styles.detail}>
              <span className={ui.sectionLabel}>{texts.status}</span>
              <p>{statusLabel}</p>
              {actionLabel && (
                <button
                  type="button"
                  className={cx(ui.btn, ui.btnDark)}
                  disabled={updating !== null}
                  onClick={() => onStatusUpdate(selected)}
                >
                  {actionLabel}
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              className={cx(ui.btn, ui.btnDark)}
              disabled={accepting !== null}
              onClick={() => onAccept(selected.orderId)}
            >
              {accepting === selected.orderId ? texts.accepting : texts.accept}
            </button>
          )}
        </>
      )}
    </section>
  );
}
