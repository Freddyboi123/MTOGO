import { useEffect, useRef, useState } from 'react';
import { getMyOrders } from '../../../utils/api';
import useFeatureFlag from '../../../featureFlags/useFeatureFlag';
import findStatusChanges from '../../../utils/statusChanges';
import DataTable from '../../../components/DataTable';
import OrderDetailsModal from './OrderDetailsModal';
import ui from '../../../styles/shared.module.css';
import styles from '../Profile.module.css';
import useTexts from '../../../language/useTexts';

const orderHistoryTranslations = {
  da: {
    title: 'Ordrehistorik',
    hint: 'Her kan du se dine tidligere ordrer.',
    loading: 'Henter dine ordrer…',
    error: 'Dine ordrer kunne ikke hentes.',
    empty: 'Du har ikke bestilt noget endnu.',
    statusChangedPrefix: 'Din ordre fra',
    statusChangedMiddle: 'er nu:',
    columns: {
      date: 'Dato',
      restaurant: 'Restaurant',
      total: 'Beløb',
      status: 'Status'
    }
  },
  en: {
    title: 'Order history',
    hint: 'Here you can see your earlier orders.',
    loading: 'Loading your orders…',
    error: 'Your orders could not be loaded.',
    empty: 'You have not ordered anything yet.',
    statusChangedPrefix: 'Your order from',
    statusChangedMiddle: 'is now:',
    columns: {
      date: 'Date',
      restaurant: 'Restaurant',
      total: 'Amount',
      status: 'Status'
    }
  }
};

const orderStatusTexts = {
  da: {
    RECEIVED: 'Ny ordre',
    PENDING: 'Afventer',
    ACCEPTED: 'Accepteret',
    PREPARING: 'Tilberedes',
    READY_FOR_PICKUP: 'Klar til afhentning',
    OUT_FOR_DELIVERY: 'På vej',
    DELIVERED: 'Leveret',
    CANCELLED: 'Annulleret'
  },
  en: {
    RECEIVED: 'New order',
    PENDING: 'Pending',
    ACCEPTED: 'Accepted',
    PREPARING: 'Being prepared',
    READY_FOR_PICKUP: 'Ready for pickup',
    OUT_FOR_DELIVERY: 'On the way',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled'
  }
};

const REFRESH_MS = 30000;

function formatPrice(price) {
  return `${Number(price).toLocaleString('da-DK', { maximumFractionDigits: 2 })} kr.`;
}

function orderColumns(texts, statusText) {
  return [
    {
      key: 'createdAt',
      label: texts.columns.date,
      render: (order) =>
        order.createdAt ? new Date(order.createdAt).toLocaleDateString('da-DK', { dateStyle: 'medium' }) : ''
    },
    { key: 'restaurantName', label: texts.columns.restaurant },
    { key: 'total', label: texts.columns.total, render: (order) => formatPrice(order.total) },
    { key: 'status', label: texts.columns.status, render: (order) => statusText(order.status) }
  ];
}

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading');
  const [notices, setNotices] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const previousOrders = useRef([]);
  const orderStatus = useFeatureFlag('orderStatus');
  const texts = useTexts(orderHistoryTranslations);
  const statuses = useTexts(orderStatusTexts);
  const statusText = (value) => statuses[value] ?? value;
  const columns = orderColumns(texts, statusText);

  useEffect(() => {
    function loadOrders() {
      getMyOrders()
        .then((res) => {
          const current = res.data ?? [];
          const changed = findStatusChanges(previousOrders.current, current);
          if (changed.length > 0) {
            setNotices((existing) => [...changed.map((order) => ({ id: `${order.id}-${order.status}`, order })), ...existing]);
          }
          previousOrders.current = current;
          setOrders(current);
          setStatus('ready');
        })
        .catch(() => setStatus('error'));
    }

    loadOrders();
    if (!orderStatus) {
      return undefined;
    }
    const timer = setInterval(loadOrders, REFRESH_MS);
    return () => clearInterval(timer);
  }, [orderStatus]);

  // Looked up in the list, so the modal shows the newest status when the list refreshes.
  const selectedOrder = orders.find((order) => order.id === selectedId);

  return (
    <div className={ui.block}>
      <h2>{texts.title}</h2>
      <p className={styles.sectionHint}>{texts.hint}</p>
      {notices.length > 0 && (
        <ul className={styles.notices}>
          {notices.map(({ id, order }) => (
            <li key={id} className={styles.notice}>
              {texts.statusChangedPrefix} {order.restaurantName} {texts.statusChangedMiddle} {statusText(order.status)}
            </li>
          ))}
        </ul>
      )}
      {status === 'loading' && <p className={ui.fieldHint}>{texts.loading}</p>}
      {status === 'error' && <p className={ui.fieldHint}>{texts.error}</p>}
      {status === 'ready' && orders.length === 0 && <p className={ui.fieldHint}>{texts.empty}</p>}
      {status === 'ready' && orders.length > 0 && (
        <DataTable
          columns={columns}
          rows={orders}
          rowKey="id"
          selectedKey={selectedId}
          onSelect={(order) => setSelectedId(order.id)}
        />
      )}
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          formatPrice={formatPrice}
          statusText={statusText}
          onClose={() => setSelectedId(null)}
          onRated={(feedback) =>
            setOrders((current) => current.map((order) => (order.id === feedback.orderId ? { ...order, feedback } : order)))
          }
        />
      )}
    </div>
  );
}
