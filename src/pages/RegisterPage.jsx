import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { isValidEmail } from '../utils/mappings';

export default function RegisterPage() {
  const { user, isAdmin, authChecked } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const fromCart = Boolean(location.state?.fromCart);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    street: '',
    postalCode: '',
    city: '',
    country: '',
  });

  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => {
    const errs = {};
    if (!form.firstName.trim()) errs.firstName = 'Bitte gib deinen Vornamen ein.';
    if (!form.lastName.trim()) errs.lastName = 'Bitte gib deinen Nachnamen ein.';
    if (!form.email.trim()) {
      errs.email = 'Bitte gib deine E-Mail-Adresse ein.';
    } else if (!isValidEmail(form.email)) {
      errs.email = 'Bitte gib eine gültige E-Mail-Adresse ein.';
    }
    if (!form.password) {
      errs.password = 'Bitte gib ein Passwort ein.';
    }
    if (!form.confirmPassword) {
      errs.confirmPassword = 'Bitte bestätige dein Passwort.';
    } else if (form.password !== form.confirmPassword) {
      errs.confirmPassword = 'Die beiden Passwörter stimmen nicht überein.';
    }
    return errs;
  }, [form]);

  if (authChecked && user) {
    return <Navigate to={isAdmin ? '/admin' : '/konto'} replace />;
  }

  const showError = (field) => (submitted || touched[field]) && errors[field];

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setApiError('');

    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await api.register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
        street: form.street.trim(),
        postalCode: form.postalCode.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
      });
      navigate('/login', {
        replace: true,
        state: {
          fromCart,
          registeredMessage: 'Registrierung erfolgreich! Du kannst dich jetzt anmelden.',
        },
      });
    } catch (err) {
      setApiError(err.message || 'Registrierung fehlgeschlagen. Bitte versuche es erneut.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="form-card" style={{ maxWidth: '660px' }}>
          <h1 className="page-title" style={{ marginBottom: '8px' }}>
            Registrieren
          </h1>
          <p className="page-subtitle" style={{ marginBottom: '22px' }}>
            Erstelle dein Benutzerkonto. Felder mit <span className="required-mark">*</span> sind
            Pflichtfelder. Die Adressangaben sind optional.
          </p>

          {apiError && (
            <div className="alert alert-error" role="alert">
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid" style={{ marginBottom: '20px' }}>
              <div className="form-field">
                <label htmlFor="reg-firstName" className="form-label">
                  Vorname<span className="required-mark">*</span>
                </label>
                <input
                  id="reg-firstName"
                  type="text"
                  className={`form-input${showError('firstName') ? ' invalid' : ''}`}
                  value={form.firstName}
                  onChange={(e) => handleChange('firstName', e.target.value)}
                  onBlur={() => handleBlur('firstName')}
                  autoComplete="given-name"
                />
                {showError('firstName') && (
                  <span className="field-error">{errors.firstName}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="reg-lastName" className="form-label">
                  Nachname<span className="required-mark">*</span>
                </label>
                <input
                  id="reg-lastName"
                  type="text"
                  className={`form-input${showError('lastName') ? ' invalid' : ''}`}
                  value={form.lastName}
                  onChange={(e) => handleChange('lastName', e.target.value)}
                  onBlur={() => handleBlur('lastName')}
                  autoComplete="family-name"
                />
                {showError('lastName') && (
                  <span className="field-error">{errors.lastName}</span>
                )}
              </div>

              <div className="form-field form-field-full">
                <label htmlFor="reg-email" className="form-label">
                  E-Mail-Adresse<span className="required-mark">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  className={`form-input${showError('email') ? ' invalid' : ''}`}
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  onBlur={() => handleBlur('email')}
                  autoComplete="email"
                />
                {showError('email') && <span className="field-error">{errors.email}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="reg-password" className="form-label">
                  Passwort<span className="required-mark">*</span>
                </label>
                <input
                  id="reg-password"
                  type="password"
                  className={`form-input${showError('password') ? ' invalid' : ''}`}
                  value={form.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  onBlur={() => handleBlur('password')}
                  autoComplete="new-password"
                />
                {showError('password') && <span className="field-error">{errors.password}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="reg-confirmPassword" className="form-label">
                  Passwortbestätigung<span className="required-mark">*</span>
                </label>
                <input
                  id="reg-confirmPassword"
                  type="password"
                  className={`form-input${showError('confirmPassword') ? ' invalid' : ''}`}
                  value={form.confirmPassword}
                  onChange={(e) => handleChange('confirmPassword', e.target.value)}
                  onBlur={() => handleBlur('confirmPassword')}
                  autoComplete="new-password"
                />
                {showError('confirmPassword') && (
                  <span className="field-error">{errors.confirmPassword}</span>
                )}
              </div>
            </div>

            <h2 style={{ fontSize: '1.05rem', margin: '0 0 12px' }}>Adresse (optional)</h2>
            <div className="form-grid" style={{ marginBottom: '22px' }}>
              <div className="form-field form-field-full">
                <label htmlFor="reg-street" className="form-label">
                  Straße und Hausnummer
                </label>
                <input
                  id="reg-street"
                  type="text"
                  className="form-input"
                  value={form.street}
                  onChange={(e) => handleChange('street', e.target.value)}
                  autoComplete="street-address"
                />
              </div>

              <div className="form-field">
                <label htmlFor="reg-postalCode" className="form-label">
                  Postleitzahl
                </label>
                <input
                  id="reg-postalCode"
                  type="text"
                  className="form-input"
                  value={form.postalCode}
                  onChange={(e) => handleChange('postalCode', e.target.value)}
                  autoComplete="postal-code"
                />
              </div>

              <div className="form-field">
                <label htmlFor="reg-city" className="form-label">
                  Ort
                </label>
                <input
                  id="reg-city"
                  type="text"
                  className="form-input"
                  value={form.city}
                  onChange={(e) => handleChange('city', e.target.value)}
                  autoComplete="address-level2"
                />
              </div>

              <div className="form-field form-field-full">
                <label htmlFor="reg-country" className="form-label">
                  Land
                </label>
                <input
                  id="reg-country"
                  type="text"
                  className="form-input"
                  value={form.country}
                  onChange={(e) => handleChange('country', e.target.value)}
                  autoComplete="country-name"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={submitting}
            >
              {submitting ? 'Konto wird erstellt…' : 'Registrieren'}
            </button>
          </form>

          <p style={{ marginTop: '20px', marginBottom: 0, textAlign: 'center', color: 'var(--text-muted)' }}>
            Bereits registriert?{' '}
            <Link
              to="/login"
              state={fromCart ? { fromCart: true } : undefined}
              style={{ color: 'var(--accent)', fontWeight: 600 }}
            >
              Anmelden
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
