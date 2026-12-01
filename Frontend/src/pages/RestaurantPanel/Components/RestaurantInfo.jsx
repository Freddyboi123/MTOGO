import { useEffect, useState } from 'react';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../RestaurantPanel.module.css';
import VisibilityToggle from './VisibilityToggle';
import useTexts from '../../../language/useTexts';
import useLanguage from '../../../language/useLanguage';
import { cuisines, cuisineLabel } from '../../../components/RestaurantFilters';
import { updateMyRestaurant } from '../../../utils/api';
import useFeatureFlag from '../../../featureFlags/useFeatureFlag';

const restaurantPanelTranslations = {
  da: {
    info: {
      title: 'Restaurantoplysninger',
      name: 'Navn',
      cuisine: 'Køkken',
      noCuisine: 'Vælg køkken',
      phone: 'Telefon',
      address: 'Adresse',
      addressHint: 'Kontakt MTOGO for at ændre adressen.',
      description: 'Beskrivelse',
      save: 'Gem ændringer',
      saving: 'Gemmer…',
      reset: 'Fortryd',
      saved: 'Oplysningerne er gemt',
      cover: 'Skift coverfoto',
      visible: 'Synlig for kunder'
    }
  },
  en: {
    info: {
      title: 'Restaurant details',
      name: 'Name',
      cuisine: 'Cuisine',
      noCuisine: 'Choose cuisine',
      phone: 'Phone',
      address: 'Address',
      addressHint: 'Contact MTOGO to change the address.',
      description: 'Description',
      save: 'Save changes',
      saving: 'Saving…',
      reset: 'Undo',
      saved: 'The details are saved',
      cover: 'Change cover photo',
      visible: 'Visible to customers'
    }
  }
};

const coverImage = '/images/restaurant-cover.png';

function formFrom(restaurant) {
  return {
    name: restaurant.name ?? '',
    cuisine: restaurant.cuisine ?? '',
    phoneNumber: restaurant.phoneNumber ?? '',
    description: restaurant.description ?? ''
  };
}

export default function RestaurantInfo({ myRestaurant, onRestaurantChanged }) {
  const texts = useTexts(restaurantPanelTranslations).info;
  const { language } = useLanguage();
  const coverPhoto = useFeatureFlag('restaurantCoverPhoto');
  const [form, setForm] = useState(() => formFrom(myRestaurant));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  // Only reset the form when another restaurant is opened, so a visibility change keeps unsaved edits.
  useEffect(() => {
    setForm(formFrom(myRestaurant));
    setError('');
    setSaved('');
  }, [myRestaurant.id]);

  const changed = JSON.stringify(form) !== JSON.stringify(formFrom(myRestaurant));

  function updateField(event) {
    setSaved('');
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaved('');
    setSaving(true);
    try {
      const res = await updateMyRestaurant(myRestaurant.id, {
        name: form.name,
        description: form.description,
        phoneNumber: form.phoneNumber,
        cuisine: form.cuisine || null
      });
      const updated = { ...myRestaurant, ...res.data.data };
      onRestaurantChanged(updated);
      setForm(formFrom(updated));
      setSaved(texts.saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setForm(formFrom(myRestaurant));
    setError('');
    setSaved('');
  }

  const address = [myRestaurant.street, [myRestaurant.postalCode, myRestaurant.city].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ');

  return (
    <div className={styles.split}>
      <div className={cx(ui.block, styles.block)}>
        <h2>{texts.title}</h2>
        <form className={ui.stack} onSubmit={handleSubmit}>
          <div className={ui.fieldRow}>
            <div className={ui.field}>
              <label htmlFor="panel-name">{texts.name}</label>
              <input id="panel-name" name="name" value={form.name} onChange={updateField} />
            </div>
            <div className={ui.field}>
              <label htmlFor="panel-cuisine">{texts.cuisine}</label>
              <select id="panel-cuisine" name="cuisine" value={form.cuisine} onChange={updateField}>
                {!form.cuisine && <option value="">{texts.noCuisine}</option>}
                {cuisines.map((item) => (
                  <option key={item.value} value={item.value}>
                    {cuisineLabel(item.value, language)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className={ui.fieldRow}>
            <div className={ui.field}>
              <label htmlFor="panel-phone">{texts.phone}</label>
              <input id="panel-phone" name="phoneNumber" type="tel" value={form.phoneNumber} onChange={updateField} />
            </div>
            <div className={ui.field}>
              <label htmlFor="panel-address">{texts.address}</label>
              <input id="panel-address" value={address} readOnly disabled />
              <p className={ui.fieldHint}>{texts.addressHint}</p>
            </div>
          </div>
          <div className={ui.field}>
            <label htmlFor="panel-description">{texts.description}</label>
            <textarea
              id="panel-description"
              name="description"
              value={form.description}
              onChange={updateField}
            />
          </div>
          {error && <p className={ui.fieldHint}>{error}</p>}
          {saved && <p className={styles.infoSaved}>{saved}</p>}
          <div className={styles.formActions}>
            <button type="submit" className={cx(ui.btn, ui.btnDark, ui.btnSmall)} disabled={!changed || saving}>
              {saving ? texts.saving : texts.save}
            </button>
            <button
              type="button"
              className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
              onClick={handleReset}
              disabled={!changed || saving}
            >
              {texts.reset}
            </button>
          </div>
        </form>
      </div>

      <div className={styles.preview}>
        <img className={styles.previewPhoto} src={coverImage} alt="" />
        <div className={styles.previewBody}>
          {coverPhoto && (
            <button type="button" className={cx(ui.btn, ui.btnOutline, ui.btnSmall, styles.changeCover)}>
              {texts.cover}
            </button>
          )}
          <h3 className={styles.previewName}>{form.name || myRestaurant.name}</h3>
          <p className={styles.previewKind}>{cuisineLabel(form.cuisine, language)}</p>
          {form.description && <p className={styles.description}>{form.description}</p>}
          <div className={styles.previewFooter}>
            <VisibilityToggle
              restaurantId={myRestaurant.id}
              visible={myRestaurant.active}
              onChanged={onRestaurantChanged}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
