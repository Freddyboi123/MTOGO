import { useState } from 'react';
import { setRestaurantVisibility } from '../../../utils/api';
import ui from '../../../styles/shared.module.css';
import styles from '../RestaurantPanel.module.css';
import useTexts from '../../../language/useTexts';

const restaurantPanelTranslations = {
  da: {
    info: {
      title: 'Restaurantoplysninger',
      name: 'Navn',
      cuisine: 'Køkken',
      address: 'Adresse',
      description: 'Beskrivelse',
      edit: 'Rediger →',
      cover: 'Skift coverfoto',
      visible: 'Synlig for kunder'
    }
  },
  en: {
    info: {
      title: 'Restaurant details',
      name: 'Name',
      cuisine: 'Cuisine',
      address: 'Address',
      description: 'Description',
      edit: 'Edit →',
      cover: 'Change cover photo',
      visible: 'Visible to customers'
    }
  }
};

export default function VisibilityToggle({ restaurantId, visible, onChanged }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const texts = useTexts(restaurantPanelTranslations).info;

  async function handleChange(event) {
    setError('');
    setSaving(true);
    try {
      const res = await setRestaurantVisibility(restaurantId, event.target.checked);
      onChanged(res.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <label className={styles.visibility}>
        <input type="checkbox" checked={visible} disabled={saving} onChange={handleChange} />
        <span className={styles.switch}/>
        {texts.visible}
      </label>
      {error && <p className={ui.fieldHint}>{error}</p>}
    </div>
  );
}
