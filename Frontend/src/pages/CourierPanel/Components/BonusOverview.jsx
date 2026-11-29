import React, { useEffect, useState } from 'react';
import Panel from '../../../components/Panel';
import DataTable from '../../../components/DataTable';
import StatCard from '../../../components/StatCard';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import dash from '../../../components/DashboardLayout.module.css';
import styles from '../CourierPanel.module.css';
import { getMyBonuses } from '../../../utils/api';
import useTexts from '../../../language/useTexts';

const bonusTexts = {
  da: {
    locale: 'da-DK',
    eyebrow: 'Chaufføroversigt',
    title: 'Mine bonusser',
    subtitle: 'Bonusser for dine gennemførte leverancer og den samlede bonus for måneden.',
    previousMonth: '← Forrige måned',
    nextMonth: 'Næste måned →',
    disabled: 'Bonusser er ikke slået til endnu.',
    total: (month) => `Bonus i alt for ${month}`,
    count: (count) => `${count} ${count === 1 ? 'leverance' : 'leverancer'} med bonus`,
    listTitle: (month) => `Bonusser i ${month}`,
    loading: 'Henter bonusser...',
    error: (message) => `Kunne ikke hente bonusser: ${message}`,
    empty: (month) => `Du har ingen bonusser i ${month}.`,
    notGiven: 'Ikke angivet',
    columns: { deliveredAt: 'Dato', orderNumber: 'Ordrenummer', amount: 'Beløb', reason: 'Årsag' },
    reasons: {
      ORDER_SHARE: '1 % af ordrens værdi uden moms',
      COMMISSION_CAP: 'Loft: halvdelen af kommissionen',
      TIME_OF_DAY: '10 kr for levering før 08:00 eller efter 22:00',
      TOP_RATING: '5 kr for 5 stjerner fra kunden'
    }
  },
  en: {
    locale: 'en-GB',
    eyebrow: 'Courier overview',
    title: 'My bonuses',
    subtitle: 'Bonuses for your completed deliveries and the total bonus for the month.',
    previousMonth: '← Previous month',
    nextMonth: 'Next month →',
    disabled: 'Bonuses are not turned on yet.',
    total: (month) => `Total bonus for ${month}`,
    count: (count) => `${count} ${count === 1 ? 'delivery' : 'deliveries'} with a bonus`,
    listTitle: (month) => `Bonuses in ${month}`,
    loading: 'Loading bonuses...',
    error: (message) => `Could not load bonuses: ${message}`,
    empty: (month) => `You have no bonuses in ${month}.`,
    notGiven: 'Not given',
    columns: { deliveredAt: 'Date', orderNumber: 'Order number', amount: 'Amount', reason: 'Reason' },
    reasons: {
      ORDER_SHARE: '1% of the order value excluding VAT',
      COMMISSION_CAP: 'Cap: half of the commission',
      TIME_OF_DAY: 'DKK 10 for delivering before 08:00 or after 22:00',
      TOP_RATING: 'DKK 5 for a 5-star rating from the customer'
    }
  }
};

function monthOf(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(month, by) {
  const [year, number] = month.split('-').map(Number);
  return monthOf(new Date(year, number - 1 + by, 1));
}

function monthLabel(month, locale) {
  const [year, number] = month.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(year, number - 1, 1));
}

function formatDate(value, texts) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return texts.notGiven;
  return new Intl.DateTimeFormat(texts.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

// The base reason plus any extra bonuses, so the reason explains the whole amount.
function reasonText(row, texts) {
  return [row.reason, ...(row.extras ?? [])]
    .filter(Boolean)
    .map((reason) => texts.reasons[reason] ?? reason)
    .join(' + ');
}

function columnsFor(texts, money) {
  return [
    { key: 'deliveredAt', label: texts.columns.deliveredAt, render: (row) => formatDate(row.deliveredAt, texts) },
    { key: 'orderNumber', label: texts.columns.orderNumber, render: (row) => <strong>#{row.orderNumber}</strong> },
    { key: 'amount', label: texts.columns.amount, render: (row) => money.format(row.amount ?? 0) },
    { key: 'reason', label: texts.columns.reason, render: (row) => reasonText(row, texts) }
  ];
}

// US-13: the delivery agent sees each bonus of a month and the total for that month.
export default function BonusOverview({ enabled }) {
  const texts = useTexts(bonusTexts);
  const money = new Intl.NumberFormat(texts.locale, { style: 'currency', currency: 'DKK' });
  const thisMonth = monthOf(new Date());
  const [month, setMonth] = useState(thisMonth);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    getMyBonuses(month)
      .then((response) => {
        if (active) setOverview(response.data ?? null);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [enabled, month]);

  const bonuses = overview?.bonuses ?? [];
  const label = monthLabel(month, texts.locale);

  return (
    <>
      <div className={dash.head}>
        <div>
          <p className={ui.eyebrow}>{texts.eyebrow}</p>
          <h1 className={dash.title}>{texts.title}</h1>
          <p className={dash.subtitle}>{texts.subtitle}</p>
        </div>
        {enabled && (
          <div className={dash.actions}>
            <button
              type="button"
              className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
              disabled={loading}
              onClick={() => setMonth((current) => shiftMonth(current, -1))}
            >
              {texts.previousMonth}
            </button>
            <button
              type="button"
              className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
              disabled={loading || month >= thisMonth}
              onClick={() => setMonth((current) => shiftMonth(current, 1))}
            >
              {texts.nextMonth}
            </button>
          </div>
        )}
      </div>

      {!enabled && <p className={styles.message} role="status">{texts.disabled}</p>}

      {enabled && (
        <>
          <div className={dash.statGrid}>
            <StatCard
              label={texts.total(label)}
              value={loading || error ? '–' : money.format(overview?.total ?? 0)}
              note={texts.count(bonuses.length)}
            />
          </div>

          <div className={styles.bonusList}>
            <Panel title={texts.listTitle(label)}>
              {loading && <p className={styles.message} role="status">{texts.loading}</p>}
              {!loading && error && <p className={styles.message} role="alert">{texts.error(error)}</p>}
              {!loading && !error && bonuses.length === 0 && (
                <p className={styles.message} role="status">{texts.empty(label)}</p>
              )}
              {!loading && !error && bonuses.length > 0 && (
                <DataTable columns={columnsFor(texts, money)} rows={bonuses} rowKey="orderId" />
              )}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
