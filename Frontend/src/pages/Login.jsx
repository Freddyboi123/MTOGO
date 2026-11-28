import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { login, resendVerify, saveSession } from '../utils/api';
import cx from '../utils/cx';
import useTexts from '../language/useTexts';
import ui from '../styles/shared.module.css';
import styles from './Auth.module.css';

const authTexts = {
  da: {
    email: 'E-mail',
    emailPlaceholder: 'din@email.dk',
    password: 'Adgangskode',
    show: 'Vis',
    hide: 'Skjul',
    login: {
      eyebrow: 'Velkommen tilbage',
      title: 'Godt at se dig igen.',
      lead: 'Log ind, og find noget, du har lyst til.',
      passwordPlaceholder: 'Indtast din adgangskode',
      remember: 'Husk mig',
      forgot: 'Glemt adgangskode?',
      resend: 'Send bekræftelsesmail igen',
      submit: 'Log ind',
      newHere: 'Ny hos MTOGO?',
      signUp: 'Opret en konto'
    }
  },
  en: {
    email: 'Email',
    emailPlaceholder: 'you@email.com',
    password: 'Password',
    show: 'Show',
    hide: 'Hide',
    login: {
      eyebrow: 'Welcome back',
      title: 'Good to see you again.',
      lead: 'Log in, and find something you feel like.',
      passwordPlaceholder: 'Enter your password',
      remember: 'Remember me',
      forgot: 'Forgot password?',
      resend: 'Send the verification email again',
      submit: 'Log in',
      newHere: 'New to MTOGO?',
      signUp: 'Create an account'
    }
  }
};

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [notVerified, setNotVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const all = useTexts(authTexts);
  const texts = all.login;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setInfo('');
    setNotVerified(false);
    setLoading(true);
    try {
      saveSession(await login({ email, password }));
      navigate('/');
    } catch (err) {
      setError(err.message);
      setNotVerified(err.status === 403);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    try {
      const res = await resendVerify(email);
      setError('');
      setInfo(res.message);
      setNotVerified(false);
    } catch (err) {
      setError(err.message);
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
          <label htmlFor="login-email">{all.email}</label>
          <input
            id="login-email"
            type="email"
            placeholder={all.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className={ui.field}>
          <label htmlFor="login-password">{all.password}</label>
          <div className={styles.affix}>
            <input
              id="login-password"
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
        </div>

        <div className={styles.row}>
          <label className={ui.checkbox}>
            <input type="checkbox" />
            {texts.remember}
          </label>
          <Link to="/glemt-adgangskode" className={cx(ui.linkAccent, styles.forgot)}>
            {texts.forgot}
          </Link>
        </div>

        {error && <p className={ui.fieldHint}>{error}</p>}
        {info && <p className={ui.fieldHint}>{info}</p>}
        {notVerified && (
          <button type="button" className={ui.linkAccent} onClick={handleResend}>
            {texts.resend}
          </button>
        )}

        <button
          type="submit"
          className={cx(ui.btn, ui.btnPrimary, ui.btnBlock)}
          disabled={loading}
        >
          {texts.submit}
        </button>
      </form>

      <p className={styles.switch}>
        {texts.newHere}{' '}
        <Link to="/opret-konto" className={ui.linkAccent}>
          {texts.signUp}
        </Link>
      </p>
    </AuthLayout>
  );
}
