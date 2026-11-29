import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import ui from '../../../styles/shared.module.css';
import DriverApplication from '../../DriverApplication/DriverApplication';
import ApplicationSwitch from './ApplicationSwitch';
import RestaurantApplications from './RestaurantApplications';
import useTexts from '../../../language/useTexts';
import useFeatureFlag from '../../../featureFlags/useFeatureFlag';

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

export default function MyApplications() {
  const location = useLocation();
  const [type, setType] = useState(location.state?.applicationType ?? 'restaurant');
  const driverApplication = useFeatureFlag('driverApplication');
  const texts = useTexts(profileTexts).applications;
  const applicationTypes = [
    { value: 'restaurant', label: texts.restaurantType },
    { value: 'driver', label: texts.driverType }
  ];

  return (
    <>
      <div className={ui.block}>
        <h2>{texts.title}</h2>
        {driverApplication && <ApplicationSwitch options={applicationTypes} selected={type} onSelect={setType} />}
      </div>

      {type === 'restaurant' && <RestaurantApplications />}
      {driverApplication && type === 'driver' && <DriverApplication />}
    </>
  );
}
