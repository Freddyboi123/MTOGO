import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { forgotPassword } from '../utils/api';
import cx from '../utils/cx';
import useTexts from '../language/useTexts';
import ui from '../styles/shared.module.css';
import styles from './Auth.module.css';

const authTexts = {
  da: {
    email: 'E-mail',
    emailPlaceholder: 'din@email.dk',
    backToLogin: '← Tilbage til login',
    forgot: {
      eyebrow: 'Vi hjælper dig ind igen',
      title: 'Glemt adgangskoden?',
      leadTop: 'Indtast din e-mail, så sender vi dig et link til',
      leadBottom: 'at vælge en ny adgangskode.',
      submit: 'Send nulstillingslink',
      spam: 'Tjek også din spam-mappe, hvis mailen ikke dukker op.'
    }
  },
  en: {
    email: 'Email',
    emailPlaceholder: 'you@email.com',
    backToLogin: '← Back to login',
    forgot: {
      eyebrow: 'We will help you back in',
      title: 'Forgot your password?',
      leadTop: 'Enter your email, and we will send you a link to',
      leadBottom: 'choose a new password.',
      submit: 'Send reset link',
      spam: 'Also check your spam folder if the email does not show up.'
    }
  }
};

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const all = useTexts(authTexts);
  const texts = all.forgot;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await forgotPassword(email);
      setSuccess(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>

      <div>

        <p className={ui.eyebrow}>{texts.eyebrow}</p>
        <h1 className={styles.title}>{texts.title}</h1>

      </div>

      <p className={cx(ui.lead, styles.lead)}>

        {texts.leadTop}
        <br />
        {texts.leadBottom}

      </p>

      <form onSubmit={handleSubmit} className={styles.fields}>
        <div className={ui.field}>

          <label htmlFor="reset-email">{all.email}</label>

          <input
            id="reset-email"
            type="email"
            placeholder={all.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

        </div>

        {error && <p className={ui.fieldHint} role="alert">{error}</p>}
        {success && <p className={ui.fieldHint}>{success}</p>}

        <button type="submit" className={cx(ui.btn, ui.btnPrimary, ui.btnBlock)} disabled={loading}>{texts.submit}</button>

      </form>

      <p className={ui.fieldHint}>{texts.spam}</p>

      <p className={styles.switch}>
        <Link to="/login" className={ui.linkQuiet}>{all.backToLogin}</Link>
      </p>
    </AuthLayout>
  );
}
