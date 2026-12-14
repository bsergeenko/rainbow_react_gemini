import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CloseIcon } from '../components/Icons';
import { useApp } from '../context/AppContext';
import { isValidEmail } from '../utils/mappings';

export default function LoginPage() {
  const { user, isAdmin, authChecked, login } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const fromCart = Boolean(location.state?.fromCart);
  const [registeredBanner, setRegisteredBanner] = useState(
    location.state?.registeredMessage || ''
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!registeredBanner) return;
    const timer = setTimeout(() => setRegisteredBanner(''), 5500);
    return () => clearTimeout(timer);
  }, [registeredBanner]);

  if (authChecked && user) {
    if (isAdmin) return <Navigate to="/admin" replace />;
    if (fromCart) return <Navigate to="/warenkorb" replace />;
    return <Navigate to="/konto" replace />;
  }

  const emailError = !email.trim()
    ? 'Bitte gib deine E-Mail-Adresse ein.'
    : !isValidEmail(email)
      ? 'Bitte gib eine gültige E-Mail-Adresse ein.'
      : '';

  const passwordError = !password ? 'Bitte gib dein Passwort ein.' : '';

  const showEmailError = (submitted || touched.email) && emailError;
  const showPasswordError = (submitted || touched.password) && passwordError;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setApiError('');

    if (emailError || passwordError) return;

    setSubmitting(true);
    try {
      const loggedInUser = await login(email.trim(), password);
      if (loggedInUser && (loggedInUser.role === 'admin' || loggedInUser.role === 'main_admin')) {
        navigate('/admin', { replace: true });
      } else if (fromCart) {
        navigate('/warenkorb', { replace: true });
      } else {
        navigate('/konto', { replace: true });
      }
    } catch (err) {
      if (err.status === 401 || err.status === 400) {
        setApiError('E-Mail-Adresse oder Passwort ist falsch.');
      } else {
        setApiError(err.message || 'Anmeldung fehlgeschlagen. Bitte versuche es erneut.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="form-card">
          <h1 className="page-title" style={{ marginBottom: '8px' }}>
            Anmelden
          </h1>
          <p className="page-subtitle" style={{ marginBottom: '24px' }}>
            Melde dich mit deiner E-Mail-Adresse und deinem Passwort an.
          </p>

          {registeredBanner && (
            <div className="alert alert-success" role="status">
              <span>{registeredBanner}</span>
              <button
                type="button"
                className="toast-close"
                onClick={() => setRegisteredBanner('')}
                aria-label="Meldung schließen"
              >
                <CloseIcon size={16} />
              </button>
            </div>
          )}

          {apiError && (
            <div className="alert alert-error" role="alert">
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="login-email" className="form-label">
                E-Mail-Adresse<span className="required-mark">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                className={`form-input${showEmailError ? ' invalid' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                autoComplete="email"
              />
              {showEmailError && <span className="field-error">{emailError}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="login-password" className="form-label">
                Passwort<span className="required-mark">*</span>
              </label>
              <input
                id="login-password"
                type="password"
                className={`form-input${showPasswordError ? ' invalid' : ''}`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                autoComplete="current-password"
              />
              {showPasswordError && <span className="field-error">{passwordError}</span>}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={submitting}
              style={{ marginTop: '8px' }}
            >
              {submitting ? 'Wird angemeldet…' : 'Anmelden'}
            </button>
          </form>

          <p style={{ marginTop: '20px', marginBottom: 0, textAlign: 'center', color: 'var(--text-muted)' }}>
            Noch kein Konto?{' '}
            <Link
              to="/registrieren"
              state={fromCart ? { fromCart: true } : undefined}
              style={{ color: 'var(--accent)', fontWeight: 600 }}
            >
              Registrieren
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
