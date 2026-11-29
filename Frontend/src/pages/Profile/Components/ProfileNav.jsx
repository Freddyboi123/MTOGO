import { getUser } from '../../../utils/api';
import styles from '../Profile.module.css';
import useTexts from '../../../language/useTexts';

const profileTexts = {
  da: {
    sections: {
      'Personlige oplysninger': 'Personlige oplysninger',
      Leveringsadresse: 'Leveringsadresse',
      'Mine ansøgninger': 'Mine ansøgninger',
      'Mine restauranter': 'Mine restauranter',
      'Delivery page': 'Delivery page',
      Ordrehistorik: 'Ordrehistorik'
    },
    logout: 'Log ud',
    roles: {
      CUSTOMER: 'Kunde',
      RESTAURANT_OWNER: 'Restaurantejer',
      DELIVERY_AGENT: 'Bud',
      ADMIN: 'Administrator',
      OWNER: 'Ejer'
    }
  },
  en: {
    sections: {
      'Personlige oplysninger': 'Personal details',
      Leveringsadresse: 'Delivery address',
      'Mine ansøgninger': 'My applications',
      'Mine restauranter': 'My restaurants',
      'Delivery page': 'Delivery page',
      Ordrehistorik: 'Order history'
    },
    logout: 'Log out',
    roles: {
      CUSTOMER: 'Customer',
      RESTAURANT_OWNER: 'Restaurant owner',
      DELIVERY_AGENT: 'Courier',
      ADMIN: 'Administrator',
      OWNER: 'Owner'
    }
  }
};

export default function ProfileNav({ sections, section, onSelect, onLogout }) {
  const user = getUser();
  const texts = useTexts(profileTexts);
  const role = (user.roles ?? []).map((name) => texts.roles[name]).find(Boolean);

  return (
    <nav className={styles.nav}>
      <div className={styles.who}>
        <strong>
          {user.name} {user.lastName}
        </strong>
        {role && <span>{role}</span>}
      </div>
      {sections.map((name) => (
        <button
          key={name}
          className={name === section ? styles.navButtonActive : styles.navButton}
          onClick={() => onSelect(name)}
        >
          {texts.sections[name] ?? name}
        </button>
      ))}
      <button className={styles.logout} onClick={onLogout}>
        {texts.logout}
      </button>
    </nav>
  );
}
