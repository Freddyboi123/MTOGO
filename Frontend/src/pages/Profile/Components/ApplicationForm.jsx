import { useState } from 'react';
import AddressSearch from '../../../components/AddressSearch';
import { cuisineLabel, cuisines } from '../../../components/RestaurantFilters';
import useLanguage from '../../../language/useLanguage';
import { pickTexts } from '../../../language/languages';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../Profile.module.css';

const profileTexts = {
  da: {
    postalCode: 'Postnummer',
    city: 'By',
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
    postalCode: 'Postcode',
    city: 'City',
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

export default function ApplicationForm({ form, editing, onChange, onAddressSelect, onSubmit }) {
  const { language } = useLanguage();
  const all = pickTexts(profileTexts, language);
  const texts = all.applications;
  const [addressText, setAddressText] = useState(
    form.street ? `${form.street}, ${form.postalCode} ${form.city}` : ''
  );

  return (
    <form className={ui.block} onSubmit={onSubmit}>
      <h2>{editing ? texts.formEdit : texts.formNew}</h2>
      <div className={ui.stack}>
        <div className={ui.field}>
          <label htmlFor="app-name">{texts.name}</label>
          <input
            id="app-name"
            name="restaurantName"
            value={form.restaurantName}
            onChange={onChange}
          />
        </div>
        <div className={ui.field}>
          <label htmlFor="app-cuisine">{texts.cuisine}</label>
          <select id="app-cuisine" name="cuisine" value={form.cuisine ?? ''} onChange={onChange}>
            <option value="">{texts.chooseCuisine}</option>
            {cuisines.map((cuisine) => (
              <option key={cuisine.value} value={cuisine.value}>
                {cuisineLabel(cuisine.value, language)}
              </option>
            ))}
          </select>
        </div>
        <div className={ui.field}>
          <label htmlFor="app-cvr">{texts.cvr}</label>
          <input id="app-cvr" name="cvr" value={form.cvr} onChange={onChange} />
        </div>
        <AddressSearch
          id="app-address"
          label={texts.address}
          text={addressText}
          onTextChange={setAddressText}
          onSelect={onAddressSelect}
        />
        <div className={ui.fieldRow}>
          <div className={ui.field}>
            <label htmlFor="app-zip">{all.postalCode}</label>
            <input id="app-zip" value={form.postalCode} readOnly />
          </div>
          <div className={ui.field}>
            <label htmlFor="app-city">{all.city}</label>
            <input id="app-city" value={form.city} readOnly />
          </div>
        </div>
        <div className={ui.fieldRow}>
          <div className={ui.field}>
            <label htmlFor="app-email">{texts.email}</label>
            <input id="app-email" name="email" value={form.email} onChange={onChange} />
          </div>
          <div className={ui.field}>
            <label htmlFor="app-phone">{texts.phone}</label>
            <input id="app-phone" name="phoneNumber" value={form.phoneNumber} onChange={onChange} />
          </div>
        </div>
        <div className={ui.field}>
          <label htmlFor="app-description">{texts.description}</label>
          <textarea
            id="app-description"
            name="description"
            value={form.description}
            onChange={onChange}
          />
        </div>
      </div>
      <button type="submit" className={cx(ui.btn, ui.btnPrimary, ui.btnBlock, styles.save)}>
        {texts.submit}
      </button>
    </form>
  );
}
