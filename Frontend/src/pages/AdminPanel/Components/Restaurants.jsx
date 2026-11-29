import { useCallback, useEffect, useMemo, useState } from 'react';
import Panel from '../../../components/Panel';
import DataTable from '../../../components/DataTable';
import { cuisineLabel, cuisines } from '../../../components/RestaurantFilters';
import useLanguage from '../../../language/useLanguage';
import { pickTexts } from '../../../language/languages';
import styles from '../AdminPanel.module.css';
import {deleteAdminRestaurant,getAdminRestaurants,lockAdminRestaurant,setAdminRestaurantVisibility,unlockAdminRestaurant,updateAdminRestaurant} from '../../../utils/api';
import PageHead from './PageHead';
import StatusTag from './StatusTag';
import Notice, { makeNotice } from './Notice';
import EditModal from './EditModal';
import ConfirmModal from './ConfirmModal';
import RowActions from './RowActions';

const restaurantsTexts = {
  da: {
    statuses: { '': 'Alle statusser', ACTIVE: 'Aktiv', PAUSED: 'Pause', FROZEN: 'Frosset' },
    fields: {
      name: 'Restaurantnavn',
      phoneNumber: 'Telefon',
      cuisine: 'Køkken',
      street: 'Vej og husnummer',
      postalCode: 'Postnummer',
      city: 'By',
      description: 'Beskrivelse'
    },
    noCuisine: 'Intet valgt',
    loadFailed: 'Restauranter kunne ikke hentes',
    mailSent: 'Restaurantens ejer er blevet notificeret på mail.',
    mailFailed: 'Ændringen er gemt, men mailen til ejeren kunne ikke sendes.',
    updated: 'er opdateret',
    nowVisible: 'er nu synlig',
    nowHidden: 'er nu skjult',
    locked: 'er låst',
    unlocked: 'er låst op',
    deleted: 'er slettet',
    columns: {
      name: 'Restaurant',
      contactPerson: 'Kontaktperson',
      address: 'Adresse',
      status: 'Status',
      actions: 'Handling'
    },
    edit: 'Rediger',
    hide: 'Skjul',
    show: 'Vis',
    unlock: 'Lås op',
    lock: 'Lås',
    delete: 'Slet',
    title: 'Restauranter',
    subtitle: 'Ret oplysninger, skjul, lås eller slet restauranter. Låste restauranter kan først ændres igen, når du låser op.',
    searchPlaceholder: 'Søg på navn, kontaktperson eller adresse…',
    search: 'Søg',
    status: 'Status',
    of: 'af',
    count: 'restauranter',
    loading: 'Henter restauranter…',
    empty: 'Ingen restauranter matcher din søgning.',
    contact: 'Kontaktperson:',
    hideMessage: 'Restauranten forsvinder fra oversigten og kan ikke modtage nye ordrer, indtil den vises igen.',
    showMessage: 'Restauranten bliver synlig for kunderne igen.',
    hideConfirm: 'Skjul restaurant',
    showConfirm: 'Vis restaurant',
    lockMessage: 'Restauranten skjules og kan ikke ændre noget, før du låser op igen. Begrundelsen sendes til ejeren på mail.',
    lockReason: 'Hvorfor låses restauranten, og hvad skal ændres?',
    lockPlaceholder: 'Fx: Åbningstiderne mangler. Opdater dem og svar på denne mail.',
    lockConfirm: 'Lås og send mail',
    unlockTitleEnd: 'op?',
    unlockMessage: 'Restauranten bliver synlig igen, og ejeren kan ændre i den. Ejeren får besked på mail.',
    deleteMessage: 'Restauranten og dens menu slettes permanent og kan ikke gendannes. Restauranter med ordrer kan ikke slettes, og skal i stedet låses.',
    deleteConfirm: 'Slet restaurant'
  },
  en: {
    statuses: { '': 'All statuses', ACTIVE: 'Active', PAUSED: 'Paused', FROZEN: 'Frozen' },
    fields: {
      name: 'Restaurant name',
      phoneNumber: 'Phone',
      cuisine: 'Cuisine',
      street: 'Street and number',
      postalCode: 'Postcode',
      city: 'City',
      description: 'Description'
    },
    noCuisine: 'None chosen',
    loadFailed: 'The restaurants could not be loaded',
    mailSent: 'The owner of the restaurant has been notified by email.',
    mailFailed: 'The change is saved, but the email to the owner could not be sent.',
    updated: 'is updated',
    nowVisible: 'is now visible',
    nowHidden: 'is now hidden',
    locked: 'is locked',
    unlocked: 'is unlocked',
    deleted: 'is deleted',
    columns: {
      name: 'Restaurant',
      contactPerson: 'Contact person',
      address: 'Address',
      status: 'Status',
      actions: 'Action'
    },
    edit: 'Edit',
    hide: 'Hide',
    show: 'Show',
    unlock: 'Unlock',
    lock: 'Lock',
    delete: 'Delete',
    title: 'Restaurants',
    subtitle: 'Edit details, hide, lock or delete restaurants. Locked restaurants can only be changed again when you unlock them.',
    searchPlaceholder: 'Search by name, contact person or address…',
    search: 'Search',
    status: 'Status',
    of: 'of',
    count: 'restaurants',
    loading: 'Loading restaurants…',
    empty: 'No restaurants match your search.',
    contact: 'Contact person:',
    hideMessage: 'The restaurant disappears from the overview and cannot get new orders until it is shown again.',
    showMessage: 'The restaurant becomes visible to customers again.',
    hideConfirm: 'Hide restaurant',
    showConfirm: 'Show restaurant',
    lockMessage: 'The restaurant is hidden and cannot change anything until you unlock it. The reason is sent to the owner by email.',
    lockReason: 'Why is the restaurant locked, and what must be changed?',
    lockPlaceholder: 'E.g.: The opening hours are missing. Update them and reply to this email.',
    lockConfirm: 'Lock and send email',
    unlockTitleEnd: '?',
    unlockMessage: 'The restaurant becomes visible again, and the owner can change it. The owner is told by email.',
    deleteMessage: 'The restaurant and its menu are deleted for good and cannot be restored. Restaurants with orders cannot be deleted, and must be locked instead.',
    deleteConfirm: 'Delete restaurant'
  }
};

const statusOptions = ['', 'ACTIVE', 'PAUSED', 'FROZEN'];

function buildFields(texts, language) {
  return [
    { key: 'name', label: texts.fields.name, wide: true },
    { key: 'phoneNumber', label: texts.fields.phoneNumber },
    {
      key: 'cuisine',
      label: texts.fields.cuisine,
      type: 'select',
      options: [
        { value: '', label: texts.noCuisine },
        ...cuisines.map((cuisine) => ({ value: cuisine.value, label: cuisineLabel(cuisine.value, language) }))
      ]
    },
    { key: 'street', label: texts.fields.street, wide: true },
    { key: 'postalCode', label: texts.fields.postalCode },
    { key: 'city', label: texts.fields.city },
    { key: 'description', label: texts.fields.description, type: 'textarea', wide: true }
  ];
}

const contactPerson = (restaurant) =>
  `${restaurant.owner?.name ?? ''} ${restaurant.owner?.lastName ?? ''}`.trim();

function matchesSearch(restaurant, text) {
  if (!text) return true;
  const haystack = [
    restaurant.name,
    contactPerson(restaurant),
    restaurant.street,
    restaurant.postalCode,
    restaurant.city
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(text);
}

export default function Restaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState(null);
  const closeNotice = useCallback(() => setNotice(null), []);
  const { language } = useLanguage();
  const texts = pickTexts(restaurantsTexts, language);
  const fields = buildFields(texts, language);

  useEffect(() => {
    getAdminRestaurants()
      .then((res) => setRestaurants(res.data))
      .catch((err) => setNotice(makeNotice(texts.loadFailed, err.message, true)))
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const text = search.trim().toLowerCase();
    return restaurants.filter(
      (restaurant) => (!status || restaurant.status === status) && matchesSearch(restaurant, text)
    );
  }, [restaurants, search, status]);

  function replace(updated) {
    setRestaurants((current) => current.map((r) => (r.id === updated.id ? updated : r)));
  }

  function mailText(result) {
    return result.mailSent
      ? texts.mailSent
      : texts.mailFailed;
  }

  async function save(restaurant, values) {
    const res = await updateAdminRestaurant(restaurant.id, values);
    replace(res.data);
    setModal(null);
    setNotice(makeNotice(`${res.data.name} ${texts.updated}`));
  }

  async function toggleVisibility(restaurant) {
    const res = await setAdminRestaurantVisibility(restaurant.id, !restaurant.active);
    replace(res.data);
    setModal(null);
    setNotice(makeNotice(`${res.data.name} ${res.data.active ? texts.nowVisible : texts.nowHidden}`));
  }

  async function lock(restaurant, reason) {
    const res = await lockAdminRestaurant(restaurant.id, reason);
    replace(res.data.item);
    setModal(null);
    setNotice(makeNotice(`${restaurant.name} ${texts.locked}`, mailText(res.data)));
  }

  async function unlock(restaurant) {
    const res = await unlockAdminRestaurant(restaurant.id);
    replace(res.data.item);
    setModal(null);
    setNotice(makeNotice(`${restaurant.name} ${texts.unlocked}`, mailText(res.data)));
  }

  async function remove(restaurant) {
    await deleteAdminRestaurant(restaurant.id);
    setRestaurants((current) => current.filter((r) => r.id !== restaurant.id));
    setModal(null);
    setNotice(makeNotice(`${restaurant.name} ${texts.deleted}`));
  }

  const columns = [
    {
      key: 'name',
      label: texts.columns.name,
      render: (row) => (
        <>
          <strong>{row.name}</strong>
          <div className={styles.cellNote}>{row.owner?.email}</div>
        </>
      )
    },
    { key: 'contactPerson', label: texts.columns.contactPerson, render: (row) => contactPerson(row) },
    {
      key: 'address',
      label: texts.columns.address,
      render: (row) => [row.street, [row.postalCode, row.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')
    },
    { key: 'status', label: texts.columns.status, render: (row) => <StatusTag status={row.status} /> },
    {
      key: 'actions',
      label: texts.columns.actions,
      render: (row) => (
        <RowActions
          actions={[
            { label: texts.edit, onClick: () => setModal({ kind: 'edit', row }) },
            {
              label: row.active ? texts.hide : texts.show,
              disabled: row.locked,
              onClick: () => setModal({ kind: 'visibility', row })
            },
            row.locked
              ? { label: texts.unlock, onClick: () => setModal({ kind: 'unlock', row }) }
              : { label: texts.lock, onClick: () => setModal({ kind: 'lock', row }) },
            { label: texts.delete, danger: true, onClick: () => setModal({ kind: 'delete', row }) }
          ]}
        />
      )
    }
  ];

  const row = modal?.row;

  return (
    <>
      <PageHead
        title={texts.title}
        subtitle={texts.subtitle}
      />
      <Notice notice={notice} onClose={closeNotice} />

      <Panel
        controls={
          <>
            <input
              className={styles.searchInput}
              placeholder={texts.searchPlaceholder}
              aria-label={texts.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className={styles.selectInput}
              aria-label={texts.status}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {statusOptions.map((value) => (
                <option key={value} value={value}>
                  {texts.statuses[value]}
                </option>
              ))}
            </select>
          </>
        }
        right={`${visible.length} ${texts.of} ${restaurants.length} ${texts.count}`}
      >
        {loading ? (
          <p className={styles.emptyText}>{texts.loading}</p>
        ) : visible.length === 0 ? (
          <p className={styles.emptyText}>{texts.empty}</p>
        ) : (
          <DataTable columns={columns} rows={visible} rowKey="id" />
        )}
      </Panel>

      {modal?.kind === 'edit' && (
        <EditModal
          title={`${texts.edit} ${row.name}`}
          subtitle={`${texts.contact} ${contactPerson(row)} · ${row.owner?.email}`}
          fields={fields}
          initial={row}
          onSave={(values) => save(row, values)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'visibility' && (
        <ConfirmModal
          title={row.active ? `${texts.hide} ${row.name}?` : `${texts.show} ${row.name}?`}
          message={
            row.active
              ? texts.hideMessage
              : texts.showMessage
          }
          confirmLabel={row.active ? texts.hideConfirm : texts.showConfirm}
          onConfirm={() => toggleVisibility(row)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'lock' && (
        <ConfirmModal
          title={`${texts.lock} ${row.name}`}
          message={texts.lockMessage}
          reasonLabel={texts.lockReason}
          reasonPlaceholder={texts.lockPlaceholder}
          confirmLabel={texts.lockConfirm}
          danger
          onConfirm={(reason) => lock(row, reason)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'unlock' && (
        <ConfirmModal
          title={language === 'en' ? `${texts.unlock} ${row.name}?` : `${texts.lock} ${row.name} ${texts.unlockTitleEnd}`}
          message={texts.unlockMessage}
          confirmLabel={texts.unlock}
          onConfirm={() => unlock(row)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'delete' && (
        <ConfirmModal
          title={`${texts.delete} ${row.name}?`}
          message={texts.deleteMessage}
          confirmLabel={texts.deleteConfirm}
          danger
          onConfirm={() => remove(row)}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}
