import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { resetPassword } from '../utils/api';
import cx from '../utils/cx';
import useTexts from '../language/useTexts';
import ui from '../styles/shared.module.css';
import styles from './Auth.module.css';

const authTexts = {
  da: {
    repeatPassword: 'Gentag adgangskode',
    passwordRules: 'Brug 8-30 tegn med store og små bogstaver samt mindst ét specialtegn.',
    backToLogin: '← Tilbage til login',
    reset: {
      eyebrow: 'Næsten færdig',
      title: 'Vælg ny adgangskode.',
      password: 'Ny adgangskode',
      submit: 'Gem adgangskode'
    }
  },
  en: {
    repeatPassword: 'Repeat password',
    passwordRules: 'Use 8-30 characters with upper and lower case letters and at least one special character.',
    backToLogin: '← Back to login',
    reset: {
      eyebrow: 'Almost done',
      title: 'Choose a new password.',
      password: 'New password',
      submit: 'Save password'
    }
  }
};

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const all = useTexts(authTexts);
  const texts = all.reset;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword({ token, password, repeat_password: repeatPassword });
      navigate('/login');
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

      <form onSubmit={handleSubmit} className={styles.fields}>
        <div className={ui.field}>
          <label htmlFor="new-password">{texts.password}</label>
          <input
            id="new-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <span className={ui.fieldHint}>
            {all.passwordRules}
          </span>
        </div>

        <div className={ui.field}>
          <label htmlFor="new-password-repeat">{all.repeatPassword}</label>
          <input
            id="new-password-repeat"
            type="password"
            value={repeatPassword}
            onChange={(e) => setRepeatPassword(e.target.value)}
            required
          />
        </div>

        {error && <p className={ui.fieldHint}>{error}</p>}

        <button
          type="submit"
          className={cx(ui.btn, ui.btnPrimary, ui.btnBlock)}
          disabled={loading}
        >
          {texts.submit}
        </button>
      </form>

      <p className={styles.switch}>
        <Link to="/login" className={ui.linkQuiet}>
          {all.backToLogin}
        </Link>
      </p>
    </AuthLayout>
  );
}
