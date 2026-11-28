import cx from '../../../utils/cx';
import useTexts from '../../../language/useTexts';
import ui from '../../../styles/shared.module.css';
import styles from '../Profile.module.css';

const profileTexts = {
  da: {
    partner: 'Restaurantpartner',
    applications: {
      title: 'Mine ansøgninger',
      hint: 'Ansøg om at blive restaurantpartner, og følg status her.',
      add: '+ Ny restaurantansøgning',
      restaurantType: 'Restaurant ansøgninger',
      driverType: 'Driver ansøgninger',
      statuses: {
        PENDING: 'Under behandling',
        APPROVED: 'Godkendt',
        REJECTED: 'Afvist',
        MORE_INFORMATION_NEEDED: 'Mangler oplysninger'
      },
      sent: 'Indsendt',
      fix: 'Ret og send igen →',
      formEdit: 'Ret ansøgning',
      formNew: 'Ny restaurantansøgning',
      name: 'Restaurantnavn *',
      cuisine: 'Kategori *',
      chooseCuisine: 'Vælg kategori',
      cvr: 'CVR-nummer *',
      address: 'Adresse *',
      email: 'E-mail *',
      phone: 'Telefonnummer *',
      description: 'Beskrivelse af konceptet',
      submit: 'Indsend ansøgning'
    }
  },
  en: {
    partner: 'Restaurant partner',
    applications: {
      title: 'My applications',
      hint: 'Apply to become a restaurant partner, and follow the status here.',
      add: '+ New restaurant application',
      restaurantType: 'Restaurant applications',
      driverType: 'Driver applications',
      statuses: {
        PENDING: 'In review',
        APPROVED: 'Approved',
        REJECTED: 'Rejected',
        MORE_INFORMATION_NEEDED: 'Missing information'
      },
      sent: 'Sent',
      fix: 'Fix and send again →',
      formEdit: 'Edit application',
      formNew: 'New restaurant application',
      name: 'Restaurant name *',
      cuisine: 'Category *',
      chooseCuisine: 'Choose a category',
      cvr: 'CVR number *',
      address: 'Address *',
      email: 'Email *',
      phone: 'Phone number *',
      description: 'Description of the concept',
      submit: 'Send application'
    }
  }
};

export default function ApplicationCard({ application, statusLabels, onEdit }) {
  const texts = useTexts(profileTexts);

  return (
    <article className={styles.statusCard}>
      <div className={ui.sectionLabel}>{texts.partner}</div>
      <h3>{application.restaurantName}</h3>
      <div>
        <span className={cx(ui.tagWarn, styles.statusTag)}>
          {statusLabels[application.status]}
        </span>
      </div>
      <p className={styles.statusMeta}>
        {texts.applications.sent} {new Date(application.createdAt).toLocaleDateString('da-DK')}
      </p>
      {application.adminMessage && <p className={styles.statusBody}>{application.adminMessage}</p>}
      {application.status === 'MORE_INFORMATION_NEEDED' && (
        <button
          className={cx(ui.btn, ui.btnOutline, ui.btnSmall, ui.btnBlock, styles.statusAction)}
          onClick={() => onEdit(application)}
        >
          {texts.applications.fix}
        </button>
      )}
    </article>
  );
}
