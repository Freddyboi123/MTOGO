import { useEffect, useState } from 'react';
import { getProfile, saveSession, updateProfile } from '../../../utils/api';
import cx from '../../../utils/cx';
import useTexts from '../../../language/useTexts';
import ui from '../../../styles/shared.module.css';
import styles from '../Profile.module.css';

const profileTexts = {
  da: {
    save: 'Gem ændringer',
    noChanges: 'Der er ingen ændringer at gemme.',
    personal: {
      title: 'Personlige oplysninger',
      hint: 'Hold dine kontaktoplysninger opdateret.',
      firstName: 'Fornavn',
      lastName: 'Efternavn',
      email: 'E-mail',
      pending: 'Afventer bekræftelse:',
      phone: 'Telefonnummer (valgfrit)',
      passwordTitle: 'Skift adgangskode',
      passwordHint: 'Lad felterne stå tomme, hvis du ikke vil skifte adgangskode.',
      currentPassword: 'Nuværende adgangskode',
      newPassword: 'Ny adgangskode',
      repeatPassword: 'Gentag ny adgangskode',
      saved: 'Dine oplysninger er gemt.',
      emailSentStart: 'Dine oplysninger er gemt. Vi har sendt en bekræftelsesmail til',
      emailSentEnd: 'Din e-mail skifter, når du har bekræftet den nye adresse.'
    }
  },
  en: {
    save: 'Save changes',
    noChanges: 'There are no changes to save.',
    personal: {
      title: 'Personal details',
      hint: 'Keep your contact details up to date.',
      firstName: 'First name',
      lastName: 'Last name',
      email: 'Email',
      pending: 'Waiting for confirmation:',
      phone: 'Phone number (optional)',
      passwordTitle: 'Change password',
      passwordHint: 'Leave the fields empty if you do not want to change your password.',
      currentPassword: 'Current password',
      newPassword: 'New password',
      repeatPassword: 'Repeat new password',
      saved: 'Your details are saved.',
      emailSentStart: 'Your details are saved. We have sent a confirmation email to',
      emailSentEnd: 'Your email changes when you have confirmed the new address.'
    }
  }
};

const emptyPasswords = { currentPassword: '', newPassword: '', repeatPassword: '' };

export default function PersonalInfo({ onSaved }) {
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phoneNumber: '' });
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const all = useTexts(profileTexts);
  const texts = all.personal;
  const [pendingEmail, setPendingEmail] = useState(null);

  useEffect(() => {
    getProfile()
      .then((res) => applyUser(res.data))
      .catch((err) => setFeedback({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  function applyUser(user) {
    const values = {
      firstName: user.name ?? '',
      lastName: user.lastName ?? '',
      email: user.email ?? '',
      phoneNumber: user.phoneNumber ?? ''
    };
    setSaved(values);
    setForm(values);
    setPendingEmail(user.pendingEmail ?? null);
  }

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function handlePasswordChange(event) {
    setPasswords({ ...passwords, [event.target.name]: event.target.value });
  }

  function changedFields() {
    const body = {};
    if (form.firstName !== saved.firstName) body.first_name = form.firstName;
    if (form.lastName !== saved.lastName) body.last_name = form.lastName;
    if (form.email !== saved.email) body.email = form.email;
    if (form.phoneNumber !== saved.phoneNumber) body.phone_number = form.phoneNumber;
    if (passwords.newPassword || passwords.currentPassword || passwords.repeatPassword) {
      body.current_password = passwords.currentPassword;
      body.new_password = passwords.newPassword;
      body.repeat_password = passwords.repeatPassword;
    }
    return body;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!saved) return;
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
      setPasswords(emptyPasswords);
      // A new email address does not replace the current one before it has been confirmed.
      setFeedback({
        type: 'success',
        text: res.data.pendingEmail
          ? `${texts.emailSentStart} ${res.data.pendingEmail}. ${texts.emailSentEnd}`
          : texts.saved
      });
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
        <div className={ui.fieldRow}>
          <div className={ui.field}>
            <label htmlFor="profile-first">{texts.firstName}</label>
            <input
              id="profile-first"
              name="firstName"
              value={form.firstName}
              onChange={handleChange}
              disabled={loading}
            />
          </div>
          <div className={ui.field}>
            <label htmlFor="profile-last">{texts.lastName}</label>
            <input
              id="profile-last"
              name="lastName"
              value={form.lastName}
              onChange={handleChange}
              disabled={loading}
            />
          </div>
        </div>
        <div className={ui.fieldRow}>
          <div className={ui.field}>
            <label htmlFor="profile-email">{texts.email}</label>
            <input
              id="profile-email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              disabled={loading}
            />
            {pendingEmail && (
              <span className={ui.fieldHint}>{texts.pending} {pendingEmail}</span>
            )}
          </div>
          <div className={ui.field}>
            <label htmlFor="profile-phone">{texts.phone}</label>
            <input
              id="profile-phone"
              name="phoneNumber"
              value={form.phoneNumber}
              onChange={handleChange}
              disabled={loading}
            />
          </div>
        </div>

        <h3>{texts.passwordTitle}</h3>
        <p className={styles.sectionHint}>
          {texts.passwordHint}
        </p>
        <div className={ui.field}>
          <label htmlFor="profile-current-password">{texts.currentPassword}</label>
          <input
            id="profile-current-password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            value={passwords.currentPassword}
            onChange={handlePasswordChange}
          />
        </div>
        <div className={ui.fieldRow}>
          <div className={ui.field}>
            <label htmlFor="profile-new-password">{texts.newPassword}</label>
            <input
              id="profile-new-password"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              value={passwords.newPassword}
              onChange={handlePasswordChange}
            />
          </div>
          <div className={ui.field}>
            <label htmlFor="profile-repeat-password">{texts.repeatPassword}</label>
            <input
              id="profile-repeat-password"
              name="repeatPassword"
              type="password"
              autoComplete="new-password"
              value={passwords.repeatPassword}
              onChange={handlePasswordChange}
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
        {all.save}
      </button>
    </form>
  );
}
