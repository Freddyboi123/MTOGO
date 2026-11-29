import { useEffect, useState } from 'react';
import Panel from '../../../components/Panel';
import DataTable from '../../../components/DataTable';
import styles from '../AdminPanel.module.css';
import { getAdminOrders } from '../../../utils/api';
import PageHead from './PageHead';
import StatusTag from './StatusTag';
import useTexts from '../../../language/useTexts';

const ordersTexts = {
  da: {
    filters: {
      '': 'Alle',
      COMPLETED: 'Afsluttet',
      CANCELLED: 'Annulleret',
      PROCESSING: 'Under behandling',
      REFUNDED: 'Refunderet',
      REQUEST: 'Anmodning'
    },
    columns: {
      id: 'Ordre',
      restaurantName: 'Restaurant',
      customer: 'Kunde',
      address: 'Leveringsadresse',
      total: 'Total',
      createdAt: 'Oprettet',
      adminStatus: 'Status'
    },
    title: 'Ordrer',
    subtitle: 'Alle ordrer på tværs af restauranter. Sortér efter status.',
    count: 'ordrer',
    loading: 'Henter ordrer…',
    empty: 'Ingen ordrer med den status.'
  },
  en: {
    filters: {
      '': 'All',
      COMPLETED: 'Completed',
      CANCELLED: 'Cancelled',
      PROCESSING: 'Processing',
      REFUNDED: 'Refunded',
      REQUEST: 'Request'
    },
    columns: {
      id: 'Order',
      restaurantName: 'Restaurant',
      customer: 'Customer',
      address: 'Delivery address',
      total: 'Total',
      createdAt: 'Created',
      adminStatus: 'Status'
    },
    title: 'Orders',
    subtitle: 'All orders across restaurants. Sort by status.',
    count: 'orders',
    loading: 'Loading orders…',
    empty: 'No orders with that status.'
  }
};

const filters = ['', 'COMPLETED', 'CANCELLED', 'PROCESSING', 'REFUNDED', 'REQUEST'];

const money = new Intl.NumberFormat('da-DK', { style: 'currency', currency: 'DKK' });

const columns = [
  {
    key: 'id',
    render: (row) => <strong>#{row.id.slice(0, 8).toUpperCase()}</strong>
  },
  { key: 'restaurantName' },
  {
    key: 'customer',
    render: (row) => `${row.customer?.name ?? ''} ${row.customer?.lastName ?? ''}`.trim()
  },
  {
    key: 'address',
    render: (row) => [row.street, [row.postalCode, row.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  },
  { key: 'total', render: (row) => (row.total == null ? '–' : money.format(row.total)) },
  {
    key: 'createdAt',
    render: (row) => new Date(row.createdAt).toLocaleString('da-DK', { dateStyle: 'short', timeStyle: 'short' })
  },
  { key: 'adminStatus', render: (row) => <StatusTag status={row.adminStatus} /> }
];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const texts = useTexts(ordersTexts);
  const labelledColumns = columns.map((column) => ({ ...column, label: texts.columns[column.key] }));

  useEffect(() => {
    let current = true;
    setLoading(true);
    getAdminOrders(filter)
      .then((res) => {
        if (!current) return;
        setOrders(res.data);
        setError('');
      })
      .catch((err) => current && setError(err.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [filter]);

  return (
    <>
      <PageHead title={texts.title} subtitle={texts.subtitle} />
      {error && <p className={styles.errorText}>{error}</p>}

      <Panel
        controls={
          <div className={styles.chips}>
            {filters.map((value) => (
              <button
                key={value}
                type="button"
                className={filter === value ? styles.chipActive : styles.chip}
                onClick={() => setFilter(value)}
              >
                {texts.filters[value]}
              </button>
            ))}
          </div>
        }
        right={`${orders.length} ${texts.count}`}
      >
        {loading ? (
          <p className={styles.emptyText}>{texts.loading}</p>
        ) : orders.length === 0 ? (
          <p className={styles.emptyText}>{texts.empty}</p>
        ) : (
          <DataTable columns={labelledColumns} rows={orders} rowKey="id" />
        )}
      </Panel>
    </>
  );
}
