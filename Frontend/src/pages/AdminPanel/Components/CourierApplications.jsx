import { useEffect, useState } from 'react';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../AdminPanel.module.css';
import { decideDriverApplication, getDriverApplications } from '../../../utils/api';
import { regionLabels, vehicleLabels } from '../../DriverApplication/DriverApplication';
import StatusTag from './StatusTag';
import CourierApplicationDetail from './CourierApplicationDetail';
import DecisionFeedback from './DecisionFeedback';
import useTexts from '../../../language/useTexts';

const courierApplicationsTexts = {
  da: {
    decisions: {
      APPROVED: 'er godkendt og oprettet som chauffør',
      REJECTED: 'er afvist',
      MORE_INFORMATION_NEEDED: 'er sendt tilbage til ansøgeren for flere oplysninger'
    },
    mailSent: 'Ansøgeren er blevet notificeret på mail.',
    mailFailed: 'Status er gemt, men mailen til ansøgeren kunne ikke sendes.',
    title: 'Chaufføransøgninger',
    name: 'Navn / ansøger',
    received: 'Modtaget',
    status: 'Status',
    empty: 'Der er ingen chaufføransøgninger endnu',
    showing: 'Viser',
    showingEnd: 'ansøgninger  ·  Nyeste først'
  },
  en: {
    decisions: {
      APPROVED: 'is approved and created as a courier',
      REJECTED: 'is rejected',
      MORE_INFORMATION_NEEDED: 'is sent back to the applicant for more information'
    },
    mailSent: 'The applicant has been notified by email.',
    mailFailed: 'The status is saved, but the email to the applicant could not be sent.',
    title: 'Courier applications',
    name: 'Name / applicant',
    received: 'Received',
    status: 'Status',
    empty: 'There are no courier applications yet',
    showing: 'Showing',
    showingEnd: 'applications  ·  Newest first'
  }
};

export default function CourierApplications({ onDecided }) {
  const [applications, setApplications] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const texts = useTexts(courierApplicationsTexts);
  const vehicles = useTexts(vehicleLabels);
  const regions = useTexts(regionLabels);

  useEffect(() => {
    getDriverApplications()
      .then((res) => setApplications(res.data?.data ?? []))
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => setFeedback(null), 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function handleDecide(id, status, adminMessage) {
    setError('');
    setFeedback(null);
    setSubmitting(true);

    const previous = applications;
    setSelectedId(id);
    setApplications((current) =>
      current.map((application) =>
        application.id === id ? { ...application, status, adminMessage } : application
      )
    );

    try {
      const res = await decideDriverApplication(id, { status, adminMessage });
      const decided = res.data;

      setApplications((current) =>
        current.map((application) =>
          application.id === id ? { ...application, ...decided } : application
        )
      );

      setFeedback({
        id: Date.now(),
        status,
        title: `${decided.firstname} ${decided.lastname} ${texts.decisions[status]}`,
        mail: decided.mailSent
          ? texts.mailSent
          : texts.mailFailed
      });

      onDecided();
    } catch (err) {
      setApplications(previous);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const selected = applications.find((application) => application.id === selectedId) ?? applications[0];
  const fullName = (application) => `${application.firstname} ${application.lastname}`;

  return (
    <>
      {error && <p className={styles.errorText}>{error}</p>}
      {feedback && (
        <DecisionFeedback key={feedback.id} feedback={feedback} onClose={() => setFeedback(null)} />
      )}

      <div className={styles.split}>
        <div className={styles.listPanel}>
          <h2 className={styles.listTitle}>{texts.title}</h2>
          <div className={styles.listHead}>
            <span>{texts.name}</span>
            <span>{texts.received}</span>
            <span>{texts.status}</span>
          </div>
          {applications.map((application) => (
            <div
              key={application.id}
              className={application.id === selected?.id ? styles.listRowActive : styles.listRow}
              onClick={() => setSelectedId(application.id)}
            >
              <div>
                <strong>{fullName(application)}</strong>
                <span>
                  {[vehicles[application.vehicle], regions[application.region]]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <span>{new Date(application.createdAt).toLocaleDateString('da-DK')}</span>
              <StatusTag status={application.status} />
            </div>
          ))}
          <p className={cx(ui.fieldHint, styles.listFoot)}>
            {applications.length === 0
              ? texts.empty
              : `${texts.showing} ${applications.length} ${texts.showingEnd}`}
          </p>
        </div>

        {selected && (
          <CourierApplicationDetail
            key={selected.id}
            application={selected}
            submitting={submitting}
            onDecide={handleDecide}
          />
        )}
      </div>
    </>
  );
}
