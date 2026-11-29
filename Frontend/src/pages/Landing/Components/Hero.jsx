import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AddressSearch from '../../../components/AddressSearch';
import useFeatureFlag from '../../../featureFlags/useFeatureFlag';
import cx from '../../../utils/cx';
import useTexts from '../../../language/useTexts';
import ui from '../../../styles/shared.module.css';
import styles from '../Landing.module.css';

const landingTexts = {
  da: {
    hero: {
      eyebrow: 'God mad. Lige om hjørnet.',
      titleLines: ['Din næste favorit', 'er tættere på,', 'end du tror.'],
      leadTop: 'Byens bedste køkkener. Friske favoritter.',
      leadBottom: 'Leveret til din dør eller klar til afhentning.',
      addressPlaceholder: 'Indtast din leveringsadresse',
      submit: 'Find mad i nærheden',
      pickAddress: 'Søg efter din adresse, og vælg et af forslagene.',
      note: 'Fra lokale favoritter til din nye livret.',
      badgeTitle: 'Lavet lokalt. Nydt hjemme.',
      badgeBody: 'Smag på dit nabolag'
    }
  },
  en: {
    hero: {
      eyebrow: 'Good food. Just around the corner.',
      titleLines: ['Your next favourite', 'is closer', 'than you think.'],
      leadTop: 'The best kitchens in town. Fresh favourites.',
      leadBottom: 'Delivered to your door or ready for pickup.',
      addressPlaceholder: 'Enter your delivery address',
      submit: 'Find food nearby',
      pickAddress: 'Search for your address, and pick one of the suggestions.',
      note: 'From local favourites to your new favourite dish.',
      badgeTitle: 'Made locally. Enjoyed at home.',
      badgeBody: 'Taste your neighbourhood'
    }
  }
};

export default function Hero() {
  const navigate = useNavigate();
  const restaurantOverview = useFeatureFlag('restaurantOverview');
  const [text, setText] = useState('');
  const [address, setAddress] = useState(null);
  const [message, setMessage] = useState('');
  const texts = useTexts(landingTexts).hero;

  function handleTextChange(value) {
    setText(value);
    setAddress(null);
    setMessage('');
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!address || typeof address.latitude !== 'number' || typeof address.longitude !== 'number') {
      setMessage(texts.pickAddress);
      return;
    }
    if (!restaurantOverview) return;

    navigate('/restauranter', {
      state: {
        near: { label: address.label, latitude: address.latitude, longitude: address.longitude }
      }
    });
  }

  return (
    <section className={cx(ui.page, styles.hero)}>
      <div>
        <p className={ui.eyebrow}>{texts.eyebrow}</p>
        <h1 className={cx(ui.display, styles.heroTitle)}>
          {texts.titleLines[0]}
          <br />
          {texts.titleLines[1]}
          <br />
          {texts.titleLines[2]}
        </h1>
        <p className={cx(ui.lead, styles.heroLead)}>
          {texts.leadTop}
          <br />
          {texts.leadBottom}
        </p>

        <form className={styles.searchbar} onSubmit={handleSubmit}>
          <AddressSearch
            id="hero-address"
            placeholder={texts.addressPlaceholder}
            text={text}
            onTextChange={handleTextChange}
            onSelect={setAddress}
            className={styles.heroAddress}
          />
          <button type="submit" className={cx(ui.btn, ui.btnPrimary)}>
            {texts.submit}
          </button>
        </form>
        {message && <p className={styles.heroNote}>{message}</p>}

        <p className={styles.heroNote}>{texts.note}</p>
      </div>

      <div className={styles.heroMedia}>
        <div className={styles.heroPhoto} />
        <div className={styles.heroBadge}>
          <strong>{texts.badgeTitle}</strong>
          <span>{texts.badgeBody}</span>
        </div>
      </div>
    </section>
  );
}
