import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../DriverApplication.module.css';
import TimeOfDayPicker from './TimeOfDayPicker';
import useTexts from '../../../language/useTexts';

const driverFormTexts = {
  da: {
    edit: 'Ret ansøgning',
    new: 'Ny chaufførsansøgning',
    firstName: 'Fornavn *',
    lastName: 'Efternavn *',
    email: 'E-mail *',
    phone: 'Telefonnummer *',
    vehicle: 'Transportmiddel *',
    chooseVehicle: 'Vælg transportmiddel',
    region: 'Region *',
    chooseRegion: 'Vælg region',
    hours: 'Forventede timer om ugen *',
    profileHint: 'Navn, e-mail og telefonnummer hentes fra dine personlige oplysninger. Mangler der noget, skal du udfylde det her.',
    resend: 'Send igen',
    submit: 'Indsend ansøgning'
  },
  en: {
    edit: 'Edit application',
    new: 'New courier application',
    firstName: 'First name *',
    lastName: 'Last name *',
    email: 'Email *',
    phone: 'Phone number *',
    vehicle: 'Means of transport *',
    chooseVehicle: 'Choose a means of transport',
    region: 'Region *',
    chooseRegion: 'Choose a region',
    hours: 'Expected hours per week *',
    profileHint: 'Name, email and phone number come from your personal details. If something is missing, fill it in here.',
    resend: 'Send again',
    submit: 'Send application'
  }
};

export default function DriverApplicationForm({
  form,
  profile,
  editing,
  vehicleLabels,
  regionLabels,
  timeOfDayLabels,
  onChange,
  onToggleTime,
  onSubmit
}) {
  const locked = (name) => Boolean(profile[name]);
  const texts = useTexts(driverFormTexts);

  return (
    <form className={ui.block} onSubmit={onSubmit}>
      <h2>{editing ? texts.edit : texts.new}</h2>
      <div className={ui.stack}>
        <div className={ui.fieldRow}>
          <div className={ui.field}>
            <label htmlFor="driver-first">{texts.firstName}</label>
            <input
              id="driver-first"
              name="firstname"
              value={form.firstname}
              readOnly={locked('firstname')}
              onChange={onChange}
            />
          </div>
          <div className={ui.field}>
            <label htmlFor="driver-last">{texts.lastName}</label>
            <input
              id="driver-last"
              name="lastname"
              value={form.lastname}
              readOnly={locked('lastname')}
              onChange={onChange}
            />
          </div>
        </div>
        <div className={ui.fieldRow}>
          <div className={ui.field}>
            <label htmlFor="driver-email">{texts.email}</label>
            <input
              id="driver-email"
              name="email"
              value={form.email}
              readOnly={locked('email')}
              onChange={onChange}
            />
          </div>
          <div className={ui.field}>
            <label htmlFor="driver-phone">{texts.phone}</label>
            <input
              id="driver-phone"
              name="phoneNumber"
              value={form.phoneNumber}
              readOnly={locked('phoneNumber')}
              onChange={onChange}
            />
          </div>
        </div>
        <p className={ui.fieldHint}>{texts.profileHint}</p>
        <div className={ui.fieldRow}>
          <div className={ui.field}>
            <label htmlFor="driver-vehicle">{texts.vehicle}</label>
            <select id="driver-vehicle" name="vehicle" value={form.vehicle} onChange={onChange}>
              <option value="">{texts.chooseVehicle}</option>
              {Object.entries(vehicleLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className={ui.field}>
            <label htmlFor="driver-region">{texts.region}</label>
            <select id="driver-region" name="region" value={form.region} onChange={onChange}>
              <option value="">{texts.chooseRegion}</option>
              {Object.entries(regionLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className={ui.field}>
          <label htmlFor="driver-hours">{texts.hours}</label>
          <input
            id="driver-hours"
            name="weeklyHours"
            type="number"
            min="1"
            max="80"
            value={form.weeklyHours}
            onChange={onChange}
          />
        </div>
        <TimeOfDayPicker labels={timeOfDayLabels} selected={form.timesOfDay} onToggle={onToggleTime} />
      </div>
      <button type="submit" className={cx(ui.btn, ui.btnPrimary, ui.btnBlock, styles.save)}>
        {editing ? texts.resend : texts.submit}
      </button>
    </form>
  );
}
