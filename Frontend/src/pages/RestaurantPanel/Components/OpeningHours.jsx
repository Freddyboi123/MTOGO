import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../RestaurantPanel.module.css';
import useTexts from '../../../language/useTexts';

const restaurantPanelTranslations = {
  da: {
    hours: {
      title: 'Åbning & levering',
      days: ['Mandag – torsdag', 'Fredag – lørdag', 'Søndag'],
      edit: 'Rediger åbningstider →',
      minimum: 'Min. bestilling',
      radius: 'Leveringsradius'
    }
  },
  en: {
    hours: {
      title: 'Opening & delivery',
      days: ['Monday – Thursday', 'Friday – Saturday', 'Sunday'],
      edit: 'Edit opening hours →',
      minimum: 'Min. order',
      radius: 'Delivery radius'
    }
  }
};

const openingHours = [
  { days: 'Mandag – torsdag', hours: '11.00 – 22.00' },
  { days: 'Fredag – lørdag', hours: '11.00 – 23.00' },
  { days: 'Søndag', hours: '12.00 – 22.00' }
];

const restaurantPanelStats = {
  minimumOrder: '99 kr.',
  deliveryRadius: '4 km'
};

export default function OpeningHours() {
  const texts = useTexts(restaurantPanelTranslations).hours;

  return (
    <div className={cx(ui.block, styles.block)}>
      <h2>{texts.title}</h2>
      <div className={styles.hours}>
        {openingHours.map((row, index) => (
          <div className={styles.hoursRow} key={row.days}>
            <span>{texts.days[index] ?? row.days}</span>
            <span>{row.hours}</span>
          </div>
        ))}
      </div>
      <p className={cx(ui.linkQuiet, styles.editHours)}>{texts.edit}</p>
      <div className={cx(ui.fieldRow, styles.limits)}>
        <div className={ui.field}>
          <label htmlFor="panel-min">{texts.minimum}</label>
          <input id="panel-min" defaultValue={restaurantPanelStats.minimumOrder} />
        </div>
        <div className={ui.field}>
          <label htmlFor="panel-radius">{texts.radius}</label>
          <input id="panel-radius" defaultValue={restaurantPanelStats.deliveryRadius} />
        </div>
      </div>
    </div>
  );
}
