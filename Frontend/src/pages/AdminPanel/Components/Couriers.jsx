import { useCallback, useEffect, useMemo, useState } from 'react';
import Panel from '../../../components/Panel';
import DataTable from '../../../components/DataTable';
import styles from '../AdminPanel.module.css';
import {
  banAdminCourier,
  deleteAdminCourier,
  getAdminCouriers,
  lockAdminCourier,
  unlockAdminCourier,
  updateAdminCourier
} from '../../../utils/api';
import PageHead from './PageHead';
import StatusTag from './StatusTag';
import Notice, { makeNotice } from './Notice';
import EditModal from './EditModal';
import ConfirmModal from './ConfirmModal';
import RowActions from './RowActions';
import useLanguage from '../../../language/useLanguage';
import { pickTexts } from '../../../language/languages';

const couriersTexts = {
  da: {
    statuses: {
      '': 'Alle statusser',
      EN_ROUTE_TO_ORDER: 'På vej til ordre',
      DELIVERING: 'Levering i gang',
      OFFLINE: 'Offline',
      AVAILABLE: 'Tilgængelig',
      FROZEN: 'Frosset'
    },
    fields: { name: 'Fornavn', lastName: 'Efternavn', email: 'E-mail', phoneNumber: 'Telefon' },
    loadFailed: 'Chauffører kunne ikke hentes',
    mailSent: 'Chaufføren er blevet notificeret på mail.',
    mailFailed: 'Ændringen er gemt, men mailen til chaufføren kunne ikke sendes.',
    updated: 'er opdateret',
    locked: 'er låst',
    unlocked: 'er låst op',
    deleted: 'er slettet',
    banned: 'er banlyst',
    bannedText: 'E-mailen er spærret, så personen ikke kan oprette sig som chauffør igen.',
    columns: { name: 'Chauffør', email: 'E-mail', phoneNumber: 'Telefon', status: 'Status', actions: 'Handling' },
    edit: 'Rediger',
    unlock: 'Lås op',
    lock: 'Lås',
    ban: 'Banlys',
    delete: 'Slet',
    title: 'Chauffører',
    subtitle: 'Ret oplysninger, lås, slet eller banlys chauffører. Chauffører oprettes ikke her, de administreres kun.',
    searchPlaceholder: 'Søg på navn, e-mail eller telefon…',
    search: 'Søg',
    status: 'Status',
    of: 'af',
    count: 'chauffører',
    loading: 'Henter chauffører…',
    empty: 'Ingen chauffører matcher din søgning.',
    lockMessage: 'Chaufføren sættes offline og kan ikke tage ordrer, før du låser op igen. Begrundelsen sendes på mail.',
    lockReason: 'Hvorfor låses chaufføren, og hvad skal ændres?',
    lockPlaceholder: 'Fx: Dit kørekort er udløbet. Send nyt kørekort og svar på denne mail.',
    lockConfirm: 'Lås og send mail',
    unlockTitleEnd: 'op?',
    unlockMessage: 'Chaufføren kan komme online igen og får besked på mail.',
    banMessage: 'E-mailen spærres permanent, så personen ikke kan oprette sig som chauffør igen. Chaufføren mister adgangen med det samme.',
    banReason: 'Begrundelse (valgfri)',
    banConfirm: 'Banlys chauffør',
    deleteMessage: 'Chaufføren slettes permanent. Chauffører med leveringer kan ikke slettes, og skal i stedet låses eller banlyses. Sletning forhindrer ikke, at personen kan oprette sig igen.',
    deleteConfirm: 'Slet chauffør'
  },
  en: {
    statuses: {
      '': 'All statuses',
      EN_ROUTE_TO_ORDER: 'On the way to order',
      DELIVERING: 'Delivering',
      OFFLINE: 'Offline',
      AVAILABLE: 'Available',
      FROZEN: 'Frozen'
    },
    fields: { name: 'First name', lastName: 'Last name', email: 'Email', phoneNumber: 'Phone' },
    loadFailed: 'The couriers could not be loaded',
    mailSent: 'The courier has been notified by email.',
    mailFailed: 'The change is saved, but the email to the courier could not be sent.',
    updated: 'is updated',
    locked: 'is locked',
    unlocked: 'is unlocked',
    deleted: 'is deleted',
    banned: 'is banned',
    bannedText: 'The email is blocked, so the person cannot sign up as a courier again.',
    columns: { name: 'Courier', email: 'Email', phoneNumber: 'Phone', status: 'Status', actions: 'Action' },
    edit: 'Edit',
    unlock: 'Unlock',
    lock: 'Lock',
    ban: 'Ban',
    delete: 'Delete',
    title: 'Couriers',
    subtitle: 'Edit details, lock, delete or ban couriers. Couriers are not created here, they are only managed.',
    searchPlaceholder: 'Search by name, email or phone…',
    search: 'Search',
    status: 'Status',
    of: 'of',
    count: 'couriers',
    loading: 'Loading couriers…',
    empty: 'No couriers match your search.',
    lockMessage: 'The courier is set offline and cannot take orders until you unlock them. The reason is sent by email.',
    lockReason: 'Why is the courier locked, and what must be changed?',
    lockPlaceholder: "E.g.: Your driver's licence has expired. Send a new licence and reply to this email.",
    lockConfirm: 'Lock and send email',
    unlockTitleEnd: '?',
    unlockMessage: 'The courier can come online again and is told by email.',
    banMessage: 'The email is blocked for good, so the person cannot sign up as a courier again. The courier loses access at once.',
    banReason: 'Reason (optional)',
    banConfirm: 'Ban courier',
    deleteMessage: 'The courier is deleted for good. Couriers with deliveries cannot be deleted, and must be locked or banned instead. Deleting does not stop the person from signing up again.',
    deleteConfirm: 'Delete courier'
  }
};

const statusOptions = ['', 'EN_ROUTE_TO_ORDER', 'DELIVERING', 'OFFLINE', 'AVAILABLE', 'FROZEN'];

function buildFields(texts) {
  return [
    { key: 'name', label: texts.fields.name },
    { key: 'lastName', label: texts.fields.lastName },
    { key: 'email', label: texts.fields.email, type: 'email', wide: true },
    { key: 'phoneNumber', label: texts.fields.phoneNumber, wide: true }
  ];
}

const fullName = (courier) => `${courier.user?.name ?? ''} ${courier.user?.lastName ?? ''}`.trim();

function matchesSearch(courier, text) {
  if (!text) return true;
  return [fullName(courier), courier.user?.email, courier.user?.phoneNumber]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .includes(text);
}

export default function Couriers() {
  const [couriers, setCouriers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState(null);
  const closeNotice = useCallback(() => setNotice(null), []);
  const { language } = useLanguage();
  const texts = pickTexts(couriersTexts, language);
  const fields = buildFields(texts);

  const load = useCallback(() => {
    return getAdminCouriers()
      .then((res) => setCouriers(res.data))
      .catch((err) => setNotice(makeNotice(texts.loadFailed, err.message, true)))
      .finally(() => setLoading(false));
  }, [texts.loadFailed]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const text = search.trim().toLowerCase();
    return couriers.filter(
      (courier) => (!status || courier.status === status) && matchesSearch(courier, text)
    );
  }, [couriers, search, status]);

  function replace(updated) {
    setCouriers((current) => current.map((c) => (c.id === updated.id ? updated : c)));
  }

  function mailText(result) {
    return result.mailSent
      ? texts.mailSent
      : texts.mailFailed;
  }

  async function save(courier, values) {
    const res = await updateAdminCourier(courier.id, values);
    replace(res.data);
    setModal(null);
    setNotice(makeNotice(`${fullName(res.data)} ${texts.updated}`));
  }

  async function lock(courier, reason) {
    const res = await lockAdminCourier(courier.id, reason);
    replace(res.data.item);
    setModal(null);
    setNotice(makeNotice(`${fullName(courier)} ${texts.locked}`, mailText(res.data)));
  }

  async function unlock(courier) {
    const res = await unlockAdminCourier(courier.id);
    replace(res.data.item);
    setModal(null);
    setNotice(makeNotice(`${fullName(courier)} ${texts.unlocked}`, mailText(res.data)));
  }

  async function remove(courier) {
    await deleteAdminCourier(courier.id);
    setCouriers((current) => current.filter((c) => c.id !== courier.id));
    setModal(null);
    setNotice(makeNotice(`${fullName(courier)} ${texts.deleted}`));
  }

  async function ban(courier, reason) {
    await banAdminCourier(courier.id, reason);
    await load();
    setModal(null);
    setNotice(
      makeNotice(
        `${fullName(courier)} ${texts.banned}`,
        texts.bannedText
      )
    );
  }

  const columns = [
    {
      key: 'name',
      label: texts.columns.name,
      render: (row) => (
        <>
          <strong>{fullName(row)}</strong>
          <div className={styles.cellNote}>{row.user?.email}</div>
        </>
      )
    },
    { key: 'email', label: texts.columns.email, render: (row) => row.user?.email },
    { key: 'phoneNumber', label: texts.columns.phoneNumber, render: (row) => row.user?.phoneNumber },
    { key: 'status', label: texts.columns.status, render: (row) => <StatusTag status={row.status} /> },
    {
      key: 'actions',
      label: texts.columns.actions,
      render: (row) => (
        <RowActions
          actions={[
            { label: texts.edit, onClick: () => setModal({ kind: 'edit', row }) },
            row.locked
              ? { label: texts.unlock, onClick: () => setModal({ kind: 'unlock', row }) }
              : { label: texts.lock, onClick: () => setModal({ kind: 'lock', row }) },
            {
              label: texts.ban,
              danger: true,
              onClick: () => setModal({ kind: 'ban', row })
            },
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
        right={`${visible.length} ${texts.of} ${couriers.length} ${texts.count}`}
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
          title={`${texts.edit} ${fullName(row)}`}
          subtitle={row.user?.email}
          fields={fields}
          initial={row.user}
          onSave={(values) => save(row, values)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'lock' && (
        <ConfirmModal
          title={`${texts.lock} ${fullName(row)}`}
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
          title={language === 'en' ? `${texts.unlock} ${fullName(row)}?` : `${texts.lock} ${fullName(row)} ${texts.unlockTitleEnd}`}
          message={texts.unlockMessage}
          confirmLabel={texts.unlock}
          onConfirm={() => unlock(row)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'ban' && (
        <ConfirmModal
          title={`${texts.ban} ${fullName(row)}?`}
          message={texts.banMessage}
          reasonLabel={texts.banReason}
          reasonRequired={false}
          confirmLabel={texts.banConfirm}
          danger
          onConfirm={(reason) => ban(row, reason)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'delete' && (
        <ConfirmModal
          title={`${texts.delete} ${fullName(row)}?`}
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
