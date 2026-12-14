import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { ErrorAlert } from '../components/Common';
import { CloseIcon, FacebookIcon, InstagramIcon } from '../components/Icons';
import { useApp } from '../context/AppContext';
import { SOCIAL_LINKS, isValidEmail } from '../utils/mappings';

export default function ContactPage() {
  const { user } = useApp();

  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [prefilled, setPrefilled] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (user && !prefilled) {
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ');
      setForm((prev) => ({
        ...prev,
        name: fullName,
        email: user.email || '',
      }));
      setPrefilled(true);
    }
  }, [user, prefilled]);

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(''), 5500);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const errors = useMemo(() => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Bitte gib deinen Namen ein.';
    if (!form.email.trim()) {
      errs.email = 'Bitte gib deine E-Mail-Adresse ein.';
    } else if (!isValidEmail(form.email)) {
      errs.email = 'Bitte gib eine gültige E-Mail-Adresse ein.';
    }
    if (!form.subject.trim()) errs.subject = 'Bitte gib einen Betreff ein.';
    if (!form.message.trim()) errs.message = 'Bitte gib deine Nachricht ein.';
    return errs;
  }, [form]);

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
    setSuccessMessage('');

    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await api.sendContact({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSuccessMessage('Vielen Dank für deine Nachricht.');
      setForm({ name: '', email: '', subject: '', message: '' });
      setTouched({});
      setSubmitted(false);
    } catch (err) {
      setApiError(err.message || 'Nachricht konnte nicht gesendet werden.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">Kontakt</h1>
          <p className="page-subtitle">
            Hast du Fragen zu unseren handgefertigten Regenmänteln oder zu deinem Design? Schreib
            uns gerne eine Nachricht.
          </p>
        </div>

        <div className="contact-layout">
          <div className="panel-card">
            <h2 className="panel-title" style={{ marginBottom: '18px' }}>
              Kontaktformular
            </h2>

            {successMessage && (
              <div className="alert alert-success" role="status">
                <span>{successMessage}</span>
                <button
                  type="button"
                  className="toast-close"
                  onClick={() => setSuccessMessage('')}
                  aria-label="Meldung schließen"
                >
                  <CloseIcon size={16} />
                </button>
              </div>
            )}

            {apiError && <ErrorAlert message={apiError} />}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-field">
                <label htmlFor="contact-name" className="form-label">
                  Name<span className="required-mark">*</span>
                </label>
                <input
                  id="contact-name"
                  type="text"
                  className={`form-input${showError('name') ? ' invalid' : ''}`}
                  value={form.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  onBlur={() => handleBlur('name')}
                  autoComplete="name"
                />
                {showError('name') && <span className="field-error">{errors.name}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="contact-email" className="form-label">
                  E-Mail-Adresse<span className="required-mark">*</span>
                </label>
                <input
                  id="contact-email"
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
                <label htmlFor="contact-subject" className="form-label">
                  Betreff<span className="required-mark">*</span>
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  className={`form-input${showError('subject') ? ' invalid' : ''}`}
                  value={form.subject}
                  onChange={(e) => handleChange('subject', e.target.value)}
                  onBlur={() => handleBlur('subject')}
                />
                {showError('subject') && <span className="field-error">{errors.subject}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="contact-message" className="form-label">
                  Nachricht<span className="required-mark">*</span>
                </label>
                <textarea
                  id="contact-message"
                  className={`form-textarea${showError('message') ? ' invalid' : ''}`}
                  value={form.message}
                  onChange={(e) => handleChange('message', e.target.value)}
                  onBlur={() => handleBlur('message')}
                  rows={5}
                />
                {showError('message') && <span className="field-error">{errors.message}</span>}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={submitting}
              >
                {submitting ? 'Wird gesendet…' : 'Nachricht senden'}
              </button>
            </form>
          </div>

          <aside className="panel-card">
            <h2 className="panel-title">Social Media</h2>
            <p className="field-hint" style={{ marginTop: '8px' }}>
              Entdecke aktuelle Regenmäntel, neue Motive und Einblicke in unsere Arbeit auf
              Instagram und Facebook.
            </p>
            <div className="social-links-list">
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link-btn"
              >
                <InstagramIcon size={20} />
                <span>Instagram</span>
              </a>
              <a
                href={SOCIAL_LINKS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link-btn"
              >
                <FacebookIcon size={20} />
                <span>Facebook</span>
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
