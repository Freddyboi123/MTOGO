import { useEffect, useState } from 'react';
import {
  getMyRestaurantApplications,
  resubmitRestaurantApplication,
  submitRestaurantApplication
} from '../../../utils/api';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../Profile.module.css';
import ApplicationForm from './ApplicationForm';
import ApplicationCard from './ApplicationCard';
import useTexts from '../../../language/useTexts';

const profileTexts = {
  da: {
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

const emptyForm = {
  restaurantName: '',
  cvr: '',
  street: '',
  postalCode: '',
  city: '',
  email: '',
  phoneNumber: '',
  description: '',
  cuisine: '',
  latitude: null,
  longitude: null
};

export default function RestaurantApplications() {
  const [applications, setApplications] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const texts = useTexts(profileTexts).applications;

  async function loadApplications() {
    try {
      const res = await getMyRestaurantApplications();
      setApplications(res.data.data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function handleAddressSelect(suggestion) {
    setForm({
      ...form,
      street: suggestion.street,
      postalCode: suggestion.postalCode,
      city: suggestion.city,
      latitude: suggestion.latitude,
      longitude: suggestion.longitude
    });
  }

  function handleEdit(application) {
    setForm({ ...emptyForm, ...application });
    setEditingId(application.id);
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setInfo('');
    try {
      const body = { ...form, cuisine: form.cuisine || null };
      const res = editingId
        ? await resubmitRestaurantApplication(editingId, body)
        : await submitRestaurantApplication(body);
      setInfo(res.message);
      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      await loadApplications();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className={ui.block}>
        <p className={styles.sectionHint}>
          {texts.hint}
        </p>
        <button
          className={cx(ui.btn, ui.btnDark, ui.btnBlock, styles.save)}
          onClick={() => {
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(!showForm);
          }}
        >
          {texts.add}
        </button>
        {error && <p className={ui.fieldHint}>{error}</p>}
        {info && <p className={ui.fieldHint}>{info}</p>}
      </div>

      {showForm && (
        <ApplicationForm
          key={editingId ?? 'new'}
          form={form}
          editing={Boolean(editingId)}
          onChange={handleChange}
          onAddressSelect={handleAddressSelect}
          onSubmit={handleSubmit}
        />
      )}

      {applications.map((application) => (
        <ApplicationCard
          key={application.id}
          application={application}
          statusLabels={texts.statuses}
          onEdit={handleEdit}
        />
      ))}
    </>
  );
}
