import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../AdminPanel.module.css';
import useTexts from '../../../language/useTexts';

const applicationListTexts = {
  da: {
    title: 'Restaurantansøgninger',
    name: 'Navn / ansøger',
    received: 'Modtaget',
    status: 'Status',
    showing: 'Viser',
    showingEnd: 'ansøgninger  ·  Nyeste først'
  },
  en: {
    title: 'Restaurant applications',
    name: 'Name / applicant',
    received: 'Received',
    status: 'Status',
    showing: 'Showing',
    showingEnd: 'applications  ·  Newest first'
  }
};

export default function ApplicationList({ applications, selectedId, statusLabels, statusTagClasses, onSelect }) {
  const texts = useTexts(applicationListTexts);

  return (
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
          className={application.id === selectedId ? styles.listRowActive : styles.listRow}
          onClick={() => onSelect(application.id)}
        >
          <div>
            <strong>{application.restaurantName}</strong>
            <span>{application.applicantName}</span>
          </div>
          <span>{new Date(application.createdAt).toLocaleDateString('da-DK')}</span>
          <span className={statusTagClasses[application.status]}>
            {statusLabels[application.status]}
          </span>
        </div>
      ))}
      <p className={cx(ui.fieldHint, styles.listFoot)}>
        {texts.showing} {applications.length} {texts.showingEnd}
      </p>
    </div>
  );
}
