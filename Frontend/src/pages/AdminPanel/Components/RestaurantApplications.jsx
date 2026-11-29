import { useEffect, useState } from 'react';
import { decideRestaurantApplication, getRestaurantApplications } from '../../../utils/api';
import styles from '../AdminPanel.module.css';
import ApplicationList from './ApplicationList';
import ApplicationDetail from './ApplicationDetail';
import DecisionFeedback from './DecisionFeedback';
import useTexts from '../../../language/useTexts';

const restaurantApplicationsTexts = {
  da: {
    statuses: {
      PENDING: 'Ny',
      APPROVED: 'Godkendt',
      REJECTED: 'Afvist',
      MORE_INFORMATION_NEEDED: 'Mangler oplysninger'
    },
    decisions: {
      APPROVED: 'er godkendt og oprettet som restaurant',
      REJECTED: 'er afvist',
      MORE_INFORMATION_NEEDED: 'er sendt tilbage til ansøgeren for flere oplysninger'
    },
    mailSent: 'Ansøgeren er blevet notificeret på mail.',
    mailFailed: 'Status er gemt, men mailen til ansøgeren kunne ikke sendes.'
  },
  en: {
    statuses: {
      PENDING: 'New',
      APPROVED: 'Approved',
      REJECTED: 'Rejected',
      MORE_INFORMATION_NEEDED: 'Missing information'
    },
    decisions: {
      APPROVED: 'is approved and created as a restaurant',
      REJECTED: 'is rejected',
      MORE_INFORMATION_NEEDED: 'is sent back to the applicant for more information'
    },
    mailSent: 'The applicant has been notified by email.',
    mailFailed: 'The status is saved, but the email to the applicant could not be sent.'
  }
};

const statusTagClasses = {
  PENDING: styles.statusPending,
  APPROVED: styles.statusApproved,
  REJECTED: styles.statusRejected,
  MORE_INFORMATION_NEEDED: styles.statusInfo
};

export default function RestaurantApplications({ onDecided }) {
  const [applications, setApplications] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const texts = useTexts(restaurantApplicationsTexts);

  useEffect(() => {
    getRestaurantApplications()
      .then((res) => setApplications(res.data.data))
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

    // Show the new status straight away, and undo it if the server refuses.
    const previous = applications;
    setSelectedId(id);
    setApplications((current) =>
      current.map((application) =>
        application.id === id ? { ...application, status, adminMessage } : application
      )
    );

    try {
      const res = await decideRestaurantApplication(id, { status, adminMessage });
      const decided = res.data;

      setApplications((current) =>
        current.map((application) =>
          application.id === id ? { ...application, ...decided } : application
        )
      );

      setFeedback({
        id: Date.now(),
        status,
        title: `${decided.restaurantName} ${texts.decisions[status]}`,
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

  return (
    <>
      {error && <p className={styles.errorText}>{error}</p>}
      {feedback && <DecisionFeedback key={feedback.id} feedback={feedback} onClose={() => setFeedback(null)} />}

      <div className={styles.split}>
        <div>
          <ApplicationList
            applications={applications}
            selectedId={selected?.id}
            statusLabels={texts.statuses}
            statusTagClasses={statusTagClasses}
            onSelect={setSelectedId}
          />
        </div>

        {selected && (
          <ApplicationDetail
            key={selected.id}
            application={selected}
            statusLabels={texts.statuses}
            statusTagClasses={statusTagClasses}
            submitting={submitting}
            onDecide={handleDecide}
          />
        )}
      </div>
    </>
  );
}
