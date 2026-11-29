import styles from '../AdminPanel.module.css';
import useTexts from '../../../language/useTexts';

const statusClasses = {
  ACTIVE: styles.statusApproved,
  PAUSED: styles.statusPending,
  FROZEN: styles.statusRejected,
  AVAILABLE: styles.statusApproved,
  EN_ROUTE_TO_ORDER: styles.statusInfo,
  DELIVERING: styles.statusInfo,
  OFFLINE: styles.statusPending,
  COMPLETED: styles.statusApproved,
  CANCELLED: styles.statusRejected,
  PROCESSING: styles.statusInfo,
  REFUNDED: styles.statusPending,
  REQUEST: styles.statusPending,
  PENDING: styles.statusPending,
  APPROVED: styles.statusApproved,
  REJECTED: styles.statusRejected,
  MORE_INFORMATION_NEEDED: styles.statusInfo
};

const statusTexts = {
  da: {
    ACTIVE: 'Aktiv',
    PAUSED: 'Pause',
    FROZEN: 'Frosset',
    AVAILABLE: 'Tilgængelig',
    EN_ROUTE_TO_ORDER: 'På vej til ordre',
    DELIVERING: 'Levering i gang',
    OFFLINE: 'Offline',
    COMPLETED: 'Afsluttet',
    CANCELLED: 'Annulleret',
    PROCESSING: 'Under behandling',
    REFUNDED: 'Refunderet',
    REQUEST: 'Anmodning',
    PENDING: 'Ny',
    APPROVED: 'Godkendt',
    REJECTED: 'Afvist',
    MORE_INFORMATION_NEEDED: 'Mangler oplysninger'
  },
  en: {
    ACTIVE: 'Active',
    PAUSED: 'Paused',
    FROZEN: 'Frozen',
    AVAILABLE: 'Available',
    EN_ROUTE_TO_ORDER: 'On the way to order',
    DELIVERING: 'Delivering',
    OFFLINE: 'Offline',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
    PROCESSING: 'Processing',
    REFUNDED: 'Refunded',
    REQUEST: 'Request',
    PENDING: 'New',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    MORE_INFORMATION_NEEDED: 'Missing information'
  }
};

export default function StatusTag({ status }) {
  const texts = useTexts(statusTexts);
  const label = texts[status] ?? status;
  const className = statusClasses[status] ?? styles.statusPending;
  return <span className={className}>{label}</span>;
}
