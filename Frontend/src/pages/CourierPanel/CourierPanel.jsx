import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import {
  acceptDelivery,
  completeDelivery,
  getAvailableDeliveries,
  getMyDeliveries,
  isLoggedIn,
  pickUpDelivery,
  refreshUser,
  setDeliveryEstimate,
  startPickupDelivery
} from '../../utils/api';
import cx from '../../utils/cx';
import ui from '../../styles/shared.module.css';
import dash from '../../components/DashboardLayout.module.css';
import styles from './CourierPanel.module.css';
import DeliveryCard from './Components/DeliveryCard';
import DeliveryDetails from './Components/DeliveryDetails';
import useTexts from '../../language/useTexts';
import BonusOverview from './Components/BonusOverview';
import useFeatureFlag from '../../featureFlags/useFeatureFlag';

const courierPanelTexts = {
  da: {
    labels: {
      ASSIGNED: 'Tildelt',
      EN_ROUTE_TO_PICKUP: 'På vej til afhentning',
      PICKED_UP: 'På vej til kunden',
      DELIVERED: 'Leveret'
    },
    estimateSaved: 'Estimatet er gemt.',
    startPickup: 'Markér som på vej til afhentning',
    startedPickup: 'Du er markeret som på vej til afhentning.',
    pickUp: 'Markér som afhentet',
    deliver: 'Markér som leveret',
    updating: 'Opdaterer...',
    pickedUp: 'Ordren er markeret som på vej.',
    completed: 'Leveringen er gennemført.',
    nav: {
      deliveries: 'Leverancer',
      trips: 'Mine ture',
      earnings: 'Indtjening',
      documents: 'Dokumenter',
      settings: 'Indstillinger'
    },
    noAddress: 'Adresse ikke angivet',
    noTime: 'Ikke angivet',
    accepted: 'Ordren er nu tildelt dig og findes under Mine ture.',
    taken: 'Ordren er allerede taget af en anden chauffør eller er ikke længere ledig.',
    acceptFailed: 'Kunne ikke acceptere ordren:',
    noAccess: 'Kun chaufførpartnere har adgang til leveringsoversigten.',
    role: 'Chaufførpartner',
    breadcrumbTrips: 'Chauffør / Mine ture',
    breadcrumbAvailable: 'Chauffør / Ledige leverancer',
    breadcrumbEarnings: 'Chauffør / Indtjening',
    eyebrow: 'Chaufføroversigt',
    tripsTitle: 'Mine ture',
    availableTitle: 'Ledige leverancer',
    tripsSubtitle: 'Dine accepterede leverancer og deres status.',
    availableSubtitle: 'Ordrer klar til afhentning, som endnu ikke har en chauffør.',
    refresh: 'Opdater listen',
    tripsList: 'Mine aktive leverancer',
    availableList: 'Tilgængelige ordrer',
    tripsCount: 'aktive ture',
    availableCount: 'ledige leverancer',
    loading: 'Henter leverancer...',
    loadFailed: 'Kunne ikke hente leverancer:',
    noTrips: 'Du har ingen aktive ture lige nu.',
    noAvailable: 'Der er ingen ledige leverancer lige nu.',
    status: 'STATUS',
    free: 'LEDIG'
  },
  en: {
    labels: {
      ASSIGNED: 'Assigned',
      EN_ROUTE_TO_PICKUP: 'On the way to pickup',
      PICKED_UP: 'On the way to the customer',
      DELIVERED: 'Delivered'
    },
    estimateSaved: 'The estimate is saved.',
    startPickup: 'Mark as on the way to pickup',
    startedPickup: 'You are marked as on the way to pickup.',
    pickUp: 'Mark as picked up',
    deliver: 'Mark as delivered',
    updating: 'Updating...',
    pickedUp: 'The order is marked as on its way.',
    completed: 'The delivery is completed.',
    nav: {
      deliveries: 'Deliveries',
      trips: 'My trips',
      earnings: 'Earnings',
      documents: 'Documents',
      settings: 'Settings'
    },
    noAddress: 'No address given',
    noTime: 'Not given',
    accepted: 'The order is now assigned to you and can be found under My trips.',
    taken: 'The order has already been taken by another courier or is no longer available.',
    acceptFailed: 'Could not accept the order:',
    noAccess: 'Only courier partners have access to the delivery overview.',
    role: 'Courier partner',
    breadcrumbTrips: 'Courier / My trips',
    breadcrumbAvailable: 'Courier / Available deliveries',
    breadcrumbEarnings: 'Courier / Earnings',
    eyebrow: 'Courier overview',
    tripsTitle: 'My trips',
    availableTitle: 'Available deliveries',
    tripsSubtitle: 'Your accepted deliveries and their status.',
    availableSubtitle: 'Orders ready for pickup that do not have a courier yet.',
    refresh: 'Refresh the list',
    tripsList: 'My active deliveries',
    availableList: 'Available orders',
    tripsCount: 'active trips',
    availableCount: 'available deliveries',
    loading: 'Loading deliveries...',
    loadFailed: 'Could not load deliveries:',
    noTrips: 'You have no active trips right now.',
    noAvailable: 'There are no available deliveries right now.',
    status: 'STATUS',
    free: 'AVAILABLE'
  }
};

function getSessionUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}

function isDeliveryAgent(user) {
  return Boolean(isLoggedIn() && user?.roles?.includes('DELIVERY_AGENT'));
}

function formatAddress(street, postalCode, city, texts) {
  return [street, [postalCode, city].filter(Boolean).join(' ')].filter(Boolean).join(', ') || texts.noAddress;
}

function formatPickupTime(value, texts) {
  if (!value) return texts.noTime;
  const time = new Date(value);
  if (Number.isNaN(time.getTime())) return texts.noTime;
  return new Intl.DateTimeFormat('da-DK', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(time);
}

function pickupTimeOf(delivery, texts) {
  return formatPickupTime(delivery.expectedPickupAt ?? delivery.expectedPickupTime, texts);
}

function buildStatusSteps(texts) {
  return {
    ASSIGNED: {
      orderStatus: 'READY_FOR_PICKUP',
      action: (orderId) => startPickupDelivery(orderId),
      label: texts.startPickup,
      notice: texts.startedPickup,
      completes: false
    },
    EN_ROUTE_TO_PICKUP: {
      orderStatus: 'READY_FOR_PICKUP',
      action: (orderId) => pickUpDelivery(orderId),
      label: texts.pickUp,
      notice: texts.pickedUp,
      completes: false
    },
    PICKED_UP: {
      orderStatus: 'OUT_FOR_DELIVERY',
      action: (orderId) => completeDelivery(orderId),
      label: texts.deliver,
      notice: texts.completed,
      completes: true
    }
  };
}

function stepOf(delivery, statusSteps) {
  const step = statusSteps[delivery.deliveryStatus];
  return step && step.orderStatus === delivery.orderStatus ? step : null;
}

export default function CourierPanel() {
  const { pathname } = useLocation();
  const myDeliveries = pathname === '/chauffoerpanel/ture';
  const earnings = pathname === '/chauffoerpanel/indtjening';
  const deliveryBonus = useFeatureFlag('deliveryBonus');
  const courierDocuments = useFeatureFlag('courierDocuments');
  const courierSettings = useFeatureFlag('courierSettings');
  const [user, setUser] = useState(getSessionUser);
  const [checkingAccess, setCheckingAccess] = useState(() => isLoggedIn() && !isDeliveryAgent(getSessionUser()));
  const authorized = isDeliveryAgent(user);
  const [deliveries, setDeliveries] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [accepting, setAccepting] = useState(null);
  const [notice, setNotice] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [savingEstimate, setSavingEstimate] = useState(null);
  const texts = useTexts(courierPanelTexts);
  const statusSteps = buildStatusSteps(texts);
  const items = [
    { to: '/chauffoerpanel', label: texts.nav.deliveries },
    { to: '/chauffoerpanel/ture', label: texts.nav.trips },
    { to: '/chauffoerpanel/indtjening', label: texts.nav.earnings },
    courierDocuments && { to: '/chauffoerpanel/dokumenter', label: texts.nav.documents },
    courierSettings && { to: '/chauffoerpanel/indstillinger', label: texts.nav.settings }
  ].filter(Boolean);

  useEffect(() => {
    if (!checkingAccess) return undefined;
    let active = true;
    refreshUser()
      .then((fresh) => {
        if (active) setUser(fresh);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingAccess(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authorized || earnings) return;
    let active = true;
    setLoading(true);
    setSelectedOrderId(null);
    setNotice('');
    setStatusError('');
    (myDeliveries ? getMyDeliveries() : getAvailableDeliveries())
      .then((response) => {
        if (!active) return;
        setDeliveries(response.data ?? []);
        setError('');
        setSelectedOrderId((current) =>
          response.data?.some((delivery) => delivery.orderId === current) ? current : null
        );
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [authorized, reload, myDeliveries, earnings]);

  async function handleAccept(orderId) {
    setAccepting(orderId);
    setNotice('');
    try {
      await acceptDelivery(orderId);
      setNotice(texts.accepted);
      setDeliveries((current) => current.filter((delivery) => delivery.orderId !== orderId));
      setSelectedOrderId(null);
    } catch (err) {
      if (err.status === 409) {
        setNotice(texts.taken);
        setDeliveries((current) => current.filter((delivery) => delivery.orderId !== orderId));
        setSelectedOrderId(null);
      } else {
        setNotice(`${texts.acceptFailed} ${err.message}`);
      }
    } finally {
      setAccepting(null);
    }
  }

  async function handleStatusUpdate(delivery) {
    const step = stepOf(delivery, statusSteps);
    if (!step) return;
    setUpdatingStatus(delivery.orderId);
    setStatusError('');
    setNotice('');
    try {
      const response = await step.action(delivery.orderId);
      setDeliveries((current) => step.completes
        ? current.filter((item) => item.orderId !== delivery.orderId)
        : current.map((item) => item.orderId === delivery.orderId ? response.data : item));
      if (step.completes) setSelectedOrderId((current) => current === delivery.orderId ? null : current);
      setNotice(step.notice);
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setUpdatingStatus(null);
    }
  }

  async function handleEstimate(orderId, estimate) {
    setSavingEstimate(orderId);
    setStatusError('');
    setNotice('');
    try {
      const response = await setDeliveryEstimate(orderId, estimate);
      setDeliveries((current) => current.map((item) => item.orderId === orderId ? response.data : item));
      setNotice(texts.estimateSaved);
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setSavingEstimate(null);
    }
  }

  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  if (checkingAccess) return null;
  if (!authorized) {
    return <p className={cx(ui.page, styles.message)}>{texts.noAccess}</p>;
  }

  const selected = !loading && !error
    ? deliveries.find((delivery) => delivery.orderId === selectedOrderId)
    : null;
  const displayName = [user.name, user.lastName].filter(Boolean).join(' ');

  function actionLabelOf(delivery) {
    const step = delivery && stepOf(delivery, statusSteps);
    if (!step) return null;
    return updatingStatus === delivery.orderId ? texts.updating : step.label;
  }

  if (earnings) {
    return (
      <DashboardLayout role={texts.role} items={items} breadcrumb={texts.breadcrumbEarnings} user={displayName}>
        <BonusOverview enabled={deliveryBonus} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role={texts.role}
      items={items}
      breadcrumb={myDeliveries ? texts.breadcrumbTrips : texts.breadcrumbAvailable}
      user={displayName}
    >
      <div className={dash.head}>
        <div>
          <p className={ui.eyebrow}>{texts.eyebrow}</p>
          <h1 className={dash.title}>{myDeliveries ? texts.tripsTitle : texts.availableTitle}</h1>
          <p className={dash.subtitle}>{myDeliveries ? texts.tripsSubtitle : texts.availableSubtitle}</p>
        </div>
        <div className={dash.actions}>
          <button
            type="button"
            className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
            disabled={loading || updatingStatus !== null}
            onClick={() => { setLoading(true); setReload((value) => value + 1); }}
          >
            {texts.refresh}
          </button>
        </div>
      </div>

      {statusError && <p className={styles.message} role="alert">{statusError}</p>}
      {notice && <p className={styles.message} role="status">{notice}</p>}
      <div className={styles.split}>
        <section aria-label={myDeliveries ? texts.tripsTitle : texts.availableTitle}>
          <div className={styles.listHead}>
            <h2 className={styles.listTitle}>{myDeliveries ? texts.tripsList : texts.availableList}</h2>
            {!loading && !error && <p className={styles.listNote}>{deliveries.length} {myDeliveries ? texts.tripsCount : texts.availableCount}</p>}
          </div>

          {loading && <p className={styles.message} role="status">{texts.loading}</p>}
          {!loading && error && (
            <p className={styles.message} role="alert">{texts.loadFailed} {error}</p>
          )}
          {!loading && !error && deliveries.length === 0 && (
            <p className={styles.message} role="status">{myDeliveries ? texts.noTrips : texts.noAvailable}</p>
          )}

          {!loading && !error && deliveries.map((delivery) => (
            <DeliveryCard
              key={delivery.orderId}
              delivery={delivery}
              label={myDeliveries ? `${texts.status}: ${texts.labels[delivery.deliveryStatus] ?? delivery.orderStatus}` : texts.free}
              pickupTime={pickupTimeOf(delivery, texts)}
              expanded={selectedOrderId === delivery.orderId}
              onToggle={() => setSelectedOrderId((current) =>
                current === delivery.orderId ? null : delivery.orderId
              )}
            />
          ))}
        </section>

        <DeliveryDetails
          selected={selected}
          myDeliveries={myDeliveries}
          pickupAddress={selected && (selected.pickupAddress || formatAddress(selected.pickupStreet, selected.pickupPostalCode, selected.pickupCity, texts))}
          deliveryAddress={selected && (selected.deliveryAddress || formatAddress(selected.deliveryStreet, selected.deliveryPostalCode, selected.deliveryCity, texts))}
          pickupTime={selected && pickupTimeOf(selected, texts)}
          statusLabel={selected && (texts.labels[selected.deliveryStatus] ?? selected.orderStatus)}
          actionLabel={actionLabelOf(selected)}
          updating={updatingStatus}
          accepting={accepting}
          savingEstimate={savingEstimate}
          onSaveEstimate={handleEstimate}
          onStatusUpdate={handleStatusUpdate}
          onAccept={handleAccept}
        />
      </div>
    </DashboardLayout>
  );
}
