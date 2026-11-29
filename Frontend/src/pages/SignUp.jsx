import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { register } from '../utils/api';
import cx from '../utils/cx';
import useTexts from '../language/useTexts';
import ui from '../styles/shared.module.css';
import styles from './Auth.module.css';

const authTexts = {
  da: {
    email: 'E-mail',
    emailPlaceholder: 'din@email.dk',
    password: 'Adgangskode',
    repeatPassword: 'Gentag adgangskode',
    show: 'Vis',
    hide: 'Skjul',
    passwordRules: 'Brug 8-30 tegn med store og små bogstaver samt mindst ét specialtegn.',
    signUp: {
      eyebrow: 'En verden af lokale favoritter',
      title: 'Din næste livret venter.',
      lead: 'Opret en konto, og få god smag tættere på.',
      name: 'Fulde navn',
      namePlaceholder: 'Dit for- og efternavn',
      nameError: 'Indtast både for- og efternavn.',
      passwordPlaceholder: 'Vælg en sikker adgangskode',
      repeatPlaceholder: 'Gentag adgangskoden',
      terms: 'Jeg accepterer handelsbetingelserne og har læst privatlivspolitikken.',
      submit: 'Opret konto',
      haveAccount: 'Har du allerede en konto?',
      login: 'Log ind'
    }
  },
  en: {
    email: 'Email',
    emailPlaceholder: 'you@email.com',
    password: 'Password',
    repeatPassword: 'Repeat password',
    show: 'Show',
    hide: 'Hide',
    passwordRules: 'Use 8-30 characters with upper and lower case letters and at least one special character.',
    signUp: {
      eyebrow: 'A world of local favourites',
      title: 'Your next favourite dish is waiting.',
      lead: 'Create an account, and bring good taste closer.',
      name: 'Full name',
      namePlaceholder: 'Your first and last name',
      nameError: 'Enter both your first and last name.',
      passwordPlaceholder: 'Choose a secure password',
      repeatPlaceholder: 'Repeat the password',
      terms: 'I accept the terms of sale and have read the privacy policy.',
      submit: 'Create account',
      haveAccount: 'Already have an account?',
      login: 'Log in'
    }
  }
};

export default function SignUp() {
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const all = useTexts(authTexts);
  const texts = all.signUp;

  async function handleSubmit(event) {
    event.preventDefault();
    //navigate('/login');
    setError('');
    const parts = name.trim().split(/\s+/);
    if (parts.length < 2) {
      setError(texts.nameError);
      return;
    }
    setLoading(true);
    try {
      const res = await register({
        first_name: parts.slice(0, -1).join(' '),
        last_name: parts[parts.length - 1],
        email,
        password,
        repeat_password: repeatPassword
      });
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
      <p className={cx(ui.lead, styles.lead)}>{texts.lead}</p>

      <form onSubmit={handleSubmit} className={styles.fields}>
        <div className={ui.field}>
          <label htmlFor="signup-name">{texts.name}</label>
          <input
            id="signup-name"
            placeholder={texts.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className={ui.field}>
          <label htmlFor="signup-email">{all.email}</label>
          <input
            id="signup-email"
            type="email"
            placeholder={all.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className={ui.field}>
          <label htmlFor="signup-password">{all.password}</label>
          <div className={styles.affix}>
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              placeholder={texts.passwordPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? all.hide : all.show}
            </button>
          </div>
          <span className={ui.fieldHint}>
            {all.passwordRules}
          </span>
        </div>

        <div className={ui.field}>
          <label htmlFor="signup-repeat">{all.repeatPassword}</label>
          <input
            id="signup-repeat"
            type={showPassword ? 'text' : 'password'}
            placeholder={texts.repeatPlaceholder}
            value={repeatPassword}
            onChange={(e) => setRepeatPassword(e.target.value)}
            required
          />
        </div>

        <label className={ui.checkbox}>
          <input type="checkbox" />
          {texts.terms}
        </label>

        {error && <p className={ui.fieldHint}>{error}</p>}
        {success && <p className={ui.fieldHint}>{success}</p>}

        <button
          type="submit"
          className={cx(ui.btn, ui.btnPrimary, ui.btnBlock)}
          disabled={loading || Boolean(success)}
        >
          {texts.submit}
        </button>
      </form>

      <p className={styles.switch}>
        {texts.haveAccount}{' '}
        <Link to="/login" className={ui.linkAccent}>
          {texts.login}
        </Link>
      </p>
    </AuthLayout>
  );
}
