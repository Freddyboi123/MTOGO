import React, { useEffect, useState } from 'react';
import Panel from '../../../components/Panel';
import DataTable from '../../../components/DataTable';
import StatCard from '../../../components/StatCard';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import dash from '../../../components/DashboardLayout.module.css';
import styles from '../CourierPanel.module.css';
import { getMyBonuses } from '../../../utils/api';

const money = new Intl.NumberFormat('da-DK', { style: 'currency', currency: 'DKK' });

const reasons = {
  ORDER_SHARE: '1 % af ordrens værdi uden moms',
  COMMISSION_CAP: 'Loft: halvdelen af kommissionen'
};

const columns = [
  { key: 'deliveredAt', label: 'Dato', render: (row) => formatDate(row.deliveredAt) },
  { key: 'orderNumber', label: 'Ordrenummer', render: (row) => <strong>#{row.orderNumber}</strong> },
  { key: 'amount', label: 'Beløb', render: (row) => money.format(row.amount ?? 0) },
  { key: 'reason', label: 'Årsag', render: (row) => reasons[row.reason] ?? row.reason }
];

function monthOf(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(month, by) {
  const [year, number] = month.split('-').map(Number);
  return monthOf(new Date(year, number - 1 + by, 1));
}

function monthLabel(month) {
  const [year, number] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('da-DK', { month: 'long', year: 'numeric' }).format(new Date(year, number - 1, 1));
}

function formatDate(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return 'Ikke angivet';
  return new Intl.DateTimeFormat('da-DK', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

// US-13: the delivery agent sees each bonus of a month and the total for that month.
export default function BonusOverview({ enabled }) {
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
  const label = monthLabel(month);

  return (
    <>
      <div className={dash.head}>
        <div>
          <p className={ui.eyebrow}>Chaufføroversigt</p>
          <h1 className={dash.title}>Mine bonusser</h1>
          <p className={dash.subtitle}>Bonusser for dine gennemførte leverancer og den samlede bonus for måneden.</p>
        </div>
        {enabled && (
          <div className={dash.actions}>
            <button
              type="button"
              className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
              disabled={loading}
              onClick={() => setMonth((current) => shiftMonth(current, -1))}
            >
              ← Forrige måned
            </button>
            <button
              type="button"
              className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
              disabled={loading || month >= thisMonth}
              onClick={() => setMonth((current) => shiftMonth(current, 1))}
            >
              Næste måned →
            </button>
          </div>
        )}
      </div>

      {!enabled && <p className={styles.message} role="status">Bonusser er ikke slået til endnu.</p>}

      {enabled && (
        <>
          <div className={dash.statGrid}>
            <StatCard
              label={`Bonus i alt for ${label}`}
              value={loading || error ? '–' : money.format(overview?.total ?? 0)}
              note={`${bonuses.length} ${bonuses.length === 1 ? 'leverance' : 'leverancer'} med bonus`}
            />
          </div>

          <div className={styles.bonusList}>
            <Panel title={`Bonusser i ${label}`}>
              {loading && <p className={styles.message} role="status">Henter bonusser...</p>}
              {!loading && error && <p className={styles.message} role="alert">Kunne ikke hente bonusser: {error}</p>}
              {!loading && !error && bonuses.length === 0 && (
                <p className={styles.message} role="status">Du har ingen bonusser i {label}.</p>
              )}
              {!loading && !error && bonuses.length > 0 && (
                <DataTable columns={columns} rows={bonuses} rowKey="orderId" />
              )}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
