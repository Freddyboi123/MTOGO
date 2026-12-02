import { useEffect, useState } from 'react';
import { getProfile, saveSession, updateProfile } from '../../../utils/api';
import AddressSearch from '../../../components/AddressSearch';
import cx from '../../../utils/cx';
import useTexts from '../../../language/useTexts';
import ui from '../../../styles/shared.module.css';
import styles from '../Profile.module.css';

const profileTexts = {
  da: {
    noChanges: 'Der er ingen ændringer at gemme.',
    postalCode: 'Postnummer',
    city: 'By',
    address: {
      title: 'Din standardadresse',
      hint: 'Søg efter din adresse, og vælg et af forslagene.',
      address: 'Adresse',
      floor: 'Etage / dør',
      saved: 'Din leveringsadresse er gemt.',
      save: 'Gem leveringsadresse'
    }
  },
  en: {
    noChanges: 'There are no changes to save.',
    postalCode: 'Postcode',
    city: 'City',
    address: {
      title: 'Your default address',
      hint: 'Search for your address, and pick one of the suggestions.',
      address: 'Address',
      floor: 'Floor / door',
      saved: 'Your delivery address is saved.',
      save: 'Save delivery address'
    }
  }
};

const emptyAddress = { street: '', postalCode: '', city: '', floorDoor: '' };

export default function DeliveryAddress({ onSaved }) {
  const [saved, setSaved] = useState(emptyAddress);
  const [address, setAddress] = useState(emptyAddress);
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const all = useTexts(profileTexts);
  const texts = all.address;

  useEffect(() => {
    getProfile()
      .then((res) => applyUser(res.data))
      .catch((err) => setFeedback({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  function applyUser(user) {
    const values = {
      street: user.street ?? '',
      postalCode: user.postalCode ?? '',
      city: user.city ?? '',
      floorDoor: user.floorDoor ?? ''
    };
    setSaved(values);
    setAddress(values);
    setQuery(values.street ? `${values.street}, ${values.postalCode} ${values.city}` : '');
  }

  function handleTextChange(value) {
    setQuery(value);
    setAddress({ ...address, street: '', postalCode: '', city: '' });
  }

  function handleSelect(suggestion) {
    setAddress({ ...address, street: suggestion.street, postalCode: suggestion.postalCode, city: suggestion.city });
  }

  function changedFields() {
    const body = {};
    if (address.street !== saved.street) body.street = address.street;
    if (address.postalCode !== saved.postalCode) body.postal_code = address.postalCode;
    if (address.city !== saved.city) body.city = address.city;
    if (address.floorDoor !== saved.floorDoor) body.floor_door = address.floorDoor;
    return body;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!address.street) {
      setFeedback({ type: 'error', text: texts.hint });
      return;
    }

    const body = changedFields();
    if (Object.keys(body).length === 0) {
      setFeedback({ type: 'info', text: all.noChanges });
      return;
    }

    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await updateProfile(body);
      saveSession(res);
      applyUser(res.data);
      setFeedback({ type: 'success', text: texts.saved });
      onSaved?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={ui.block} onSubmit={handleSubmit}>
      <h2>{texts.title}</h2>
      <p className={styles.sectionHint}>{texts.hint}</p>
      <div className={ui.stack}>
        <AddressSearch
          id="profile-address-search"
          label={texts.address}
          text={query}
          onTextChange={handleTextChange}
          onSelect={handleSelect}
          disabled={loading}
        />
        <div className={ui.fieldRowThree}>
          <div className={ui.field}>
            <label htmlFor="profile-zip">{all.postalCode}</label>
            <input id="profile-zip" value={address.postalCode} readOnly />
          </div>
          <div className={ui.field}>
            <label htmlFor="profile-city">{all.city}</label>
            <input id="profile-city" value={address.city} readOnly />
          </div>
          <div className={ui.field}>
            <label htmlFor="profile-floor">{texts.floor}</label>
            <input
              id="profile-floor"
              value={address.floorDoor}
              onChange={(event) => setAddress({ ...address, floorDoor: event.target.value })}
              disabled={loading}
            />
          </div>
        </div>
      </div>

      {feedback.text && (
        <p className={ui.fieldHint} role={feedback.type === 'error' ? 'alert' : 'status'}>
          {feedback.text}
        </p>
      )}

      <button
        type="submit"
        className={cx(ui.btn, ui.btnDark, ui.btnBlock, styles.save)}
        disabled={loading || saving}
      >
        {texts.save}
      </button>
    </form>
  );
}
