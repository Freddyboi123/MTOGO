import ui from '../../../styles/shared.module.css';
import styles from '../DriverApplication.module.css';
import useTexts from '../../../language/useTexts';

const timeOfDayTexts = {
  da: { legend: 'Tid på døgnet *' },
  en: { legend: 'Time of day *' }
};

export default function TimeOfDayPicker({ labels, selected, onToggle }) {
  const texts = useTexts(timeOfDayTexts);

  return (
    <fieldset className={styles.times}>
      <legend>{texts.legend}</legend>
      <div className={styles.timeOptions}>
        {Object.entries(labels).map(([value, label]) => (
          <label key={value} className={ui.checkbox}>
            <input
              type="checkbox"
              checked={selected.includes(value)}
              onChange={() => onToggle(value)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
