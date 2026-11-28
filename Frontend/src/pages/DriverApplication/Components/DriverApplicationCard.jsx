import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../DriverApplication.module.css';
import useTexts from '../../../language/useTexts';

const driverCardTexts = {
  da: {
    partner: 'Chaufførpartner',
    hours: 'timer om ugen',
    sent: 'Indsendt',
    fix: 'Ret og send igen →'
  },
  en: {
    partner: 'Courier partner',
    hours: 'hours per week',
    sent: 'Sent',
    fix: 'Fix and send again →'
  }
};

export default function DriverApplicationCard({ application, labels, onEdit }) {
  const texts = useTexts(driverCardTexts);
  const times = (application.timesOfDay ?? []).map((value) => labels.timeOfDay[value]).join(', ');

  return (
    <article className={styles.card}>
      <div className={ui.sectionLabel}>{texts.partner}</div>
      <h3>
        {labels.vehicle[application.vehicle]} · {labels.region[application.region]}
      </h3>
      <div>
        <span className={cx(ui.tagWarn, styles.statusTag)}>
          {labels.status[application.status]}
        </span>
      </div>
      <p className={styles.meta}>
        {application.weeklyHours} {texts.hours} · {times}
      </p>
      <p className={styles.meta}>
        {texts.sent} {new Date(application.createdAt).toLocaleDateString('da-DK')}
      </p>
      {application.adminMessage && <p className={styles.body}>{application.adminMessage}</p>}
      {application.status === 'MORE_INFORMATION_NEEDED' && (
        <button
          className={cx(ui.btn, ui.btnOutline, ui.btnSmall, ui.btnBlock, styles.action)}
          onClick={() => onEdit(application)}
        >
          {texts.fix}
        </button>
      )}
    </article>
  );
}
