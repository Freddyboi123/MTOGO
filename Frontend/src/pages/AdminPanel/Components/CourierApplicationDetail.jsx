import ui from '../../../styles/shared.module.css';
import styles from '../AdminPanel.module.css';
import {
  regionLabels,
  timeOfDayLabels,
  vehicleLabels
} from '../../DriverApplication/DriverApplication';
import StatusTag from './StatusTag';
import ApplicationDecision from './ApplicationDecision';
import useTexts from '../../../language/useTexts';

const courierDetailTexts = {
  da: {
    courier: 'Chauffør',
    applicant: 'ANSØGER',
    details: 'LEVERINGSOPLYSNINGER',
    noVehicle: 'Intet køretøj angivet',
    noRegion: 'Intet område angivet',
    hours: 'timer om ugen',
    approve: 'Godkend chauffør'
  },
  en: {
    courier: 'Courier',
    applicant: 'APPLICANT',
    details: 'DELIVERY DETAILS',
    noVehicle: 'No vehicle given',
    noRegion: 'No region given',
    hours: 'hours per week',
    approve: 'Approve courier'
  }
};

export default function CourierApplicationDetail({ application, submitting, onDecide }) {
  const texts = useTexts(courierDetailTexts);
  const vehicles = useTexts(vehicleLabels);
  const regions = useTexts(regionLabels);
  const timesOfDay = useTexts(timeOfDayLabels);
  const times = (application.timesOfDay ?? []).map((value) => timesOfDay[value]).join(', ');

  return (
    <div className={ui.block}>
      <h2 className={styles.caseTitle}>
        {application.firstname} {application.lastname}
      </h2>
      <p className={styles.caseId}>{texts.courier} · {application.id}</p>
      <div>
        <StatusTag status={application.status} />
      </div>

      <div className={styles.caseSection}>
        <div className={ui.sectionLabel}>{texts.applicant}</div>
        <p className={styles.caseValue}>
          {application.firstname} {application.lastname} · {application.email}
        </p>
        {application.phoneNumber && <p className={styles.caseNote}>{application.phoneNumber}</p>}
      </div>

      <div className={styles.caseSection}>
        <div className={ui.sectionLabel}>{texts.details}</div>
        <p className={styles.caseValue}>
          {vehicles[application.vehicle] || texts.noVehicle}
        </p>
        <p className={styles.caseNote}>{regions[application.region] || texts.noRegion}</p>
        <p className={styles.caseNote}>{application.weeklyHours} {texts.hours}</p>
        <p className={styles.caseNote}>{times}</p>
      </div>

      <ApplicationDecision
        application={application}
        approveLabel={texts.approve}
        submitting={submitting}
        onDecide={onDecide}
      />
    </div>
  );
}
