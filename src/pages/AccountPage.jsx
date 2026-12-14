import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import {
  ConfirmModal,
  ErrorAlert,
  LoadingState,
  OrderDetailsBlock,
} from '../components/Common';
import { useApp } from '../context/AppContext';
import { useNotification } from '../context/NotificationContext';
import {
  formatAddressLines,
  formatDate,
  formatPrice,
  getOrderStatusLabel,
  isValidEmail,
  normalizeOrder,
} from '../utils/mappings';

export default function AccountPage() {
  const {
    user,
    isAdmin,
    authChecked,
    products,
    designs,
    refreshUser,
    logout,
    deleteAccount,
  } = useApp();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('profile');

  // Profile edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    street: '',
    postalCode: '',
    city: '',
    country: '',
  });
  const [profileTouched, setProfileTouched] = useState({});
  const [profileSubmitted, setProfileSubmitted] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Password state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [pwTouched, setPwTouched] = useState({});
  const [pwSubmitted, setPwSubmitted] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');

  // Orders state
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [cancelTargetOrder, setCancelTargetOrder] = useState(null);
  const [cancellingOrder, setCancellingOrder] = useState(false);

  // Account deletion modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const data = await api.getOrders();
      const list = Array.isArray(data) ? data.map(normalizeOrder) : [];
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setOrders(list);
    } catch (err) {
      setOrdersError(err.message || 'Bestellungen konnten nicht geladen werden.');
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const userId = user?.id;

  useEffect(() => {
    if (authChecked && userId && !isAdmin) {
      refreshUser();
      loadOrders();
    }
  }, [authChecked, isAdmin, loadOrders, refreshUser, userId]);

  const startEditProfile = () => {
    if (!user) return;
    setProfileForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      street: user.address?.street || '',
      postalCode: user.address?.postalCode || '',
      city: user.address?.city || '',
      country: user.address?.country || '',
    });
    setProfileTouched({});
    setProfileSubmitted(false);
    setProfileError('');
    setEditingProfile(true);
  };

  const profileErrors = useMemo(() => {
    const errs = {};
    if (!profileForm.firstName.trim()) errs.firstName = 'Bitte gib deinen Vornamen ein.';
    if (!profileForm.lastName.trim()) errs.lastName = 'Bitte gib deinen Nachnamen ein.';
    if (!profileForm.email.trim()) {
      errs.email = 'Bitte gib deine E-Mail-Adresse ein.';
    } else if (!isValidEmail(profileForm.email)) {
      errs.email = 'Bitte gib eine gültige E-Mail-Adresse ein.';
    }
    return errs;
  }, [profileForm]);

  const pwErrors = useMemo(() => {
    const errs = {};
    if (!pwForm.currentPassword) errs.currentPassword = 'Bitte gib dein aktuelles Passwort ein.';
    if (!pwForm.newPassword) errs.newPassword = 'Bitte gib ein neues Passwort ein.';
    if (!pwForm.confirmNewPassword) {
      errs.confirmNewPassword = 'Bitte bestätige dein neues Passwort.';
    } else if (pwForm.newPassword !== pwForm.confirmNewPassword) {
      errs.confirmNewPassword = 'Die beiden neuen Passwörter stimmen nicht überein.';
    }
    return errs;
  }, [pwForm]);

  if (!authChecked) {
    return (
      <section className="page-section">
        <div className="container">
          <LoadingState message="Benutzerkonto wird geladen…" />
        </div>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const savedAddressLines = formatAddressLines(user.address);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSubmitted(true);
    setProfileError('');
    if (Object.keys(profileErrors).length > 0) return;

    setProfileSaving(true);
    try {
      await api.updateMe({
        firstName: profileForm.firstName.trim(),
        lastName: profileForm.lastName.trim(),
        email: profileForm.email.trim(),
        street: profileForm.street.trim(),
        postalCode: profileForm.postalCode.trim(),
        city: profileForm.city.trim(),
        country: profileForm.country.trim(),
      });
      await refreshUser();
      setEditingProfile(false);
      notify('Persönliche Daten wurden gespeichert.', 'success');
    } catch (err) {
      setProfileError(err.message || 'Daten konnten nicht gespeichert werden.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwSubmitted(true);
    setPwError('');
    if (Object.keys(pwErrors).length > 0) return;

    setPwSaving(true);
    try {
      await api.updatePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      setPwTouched({});
      setPwSubmitted(false);
      notify('Dein Passwort wurde erfolgreich geändert.', 'success');
    } catch (err) {
      setPwError(err.message || 'Passwort konnte nicht geändert werden.');
    } finally {
      setPwSaving(false);
    }
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancelTargetOrder) return;
    setCancellingOrder(true);
    try {
      await api.cancelOrder(cancelTargetOrder.id);
      await loadOrders();
      setExpandedOrderId(cancelTargetOrder.id);
      notify(
        `Bestellung ${cancelTargetOrder.orderNumber} wurde storniert. Der Gesamtbetrag von ${formatPrice(cancelTargetOrder.total)} wird auf die ursprünglich verwendete Zahlungsmethode zurückerstattet.`,
        'info',
        7000
      );
      setCancelTargetOrder(null);
    } catch (err) {
      notify(err.message || 'Bestellung konnte nicht storniert werden.', 'error');
    } finally {
      setCancellingOrder(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await deleteAccount();
      setDeleteModalOpen(false);
      navigate('/', { replace: true });
    } catch (err) {
      notify(err.message || 'Konto konnte nicht gelöscht werden.', 'error');
      setDeletingAccount(false);
    }
  };

  const showProfileErr = (f) => (profileSubmitted || profileTouched[f]) && profileErrors[f];
  const showPwErr = (f) => (pwSubmitted || pwTouched[f]) && pwErrors[f];

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">Benutzerkonto</h1>
          <p className="page-subtitle">
            Willkommen, {user.firstName} {user.lastName}
          </p>
        </div>

        <div className="account-layout">
          <nav className="side-menu" aria-label="Benutzerkonto-Navigation">
            <button
              type="button"
              className={`side-menu-btn${activeTab === 'profile' ? ' active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              Persönliche Daten
            </button>
            <button
              type="button"
              className={`side-menu-btn${activeTab === 'orders' ? ' active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              Meine Bestellungen
            </button>
            <button
              type="button"
              className="side-menu-btn"
              onClick={() => navigate('/wunschliste', { state: { fromAccount: true } })}
            >
              Meine Wunschliste
            </button>
            <button
              type="button"
              className={`side-menu-btn${activeTab === 'password' ? ' active' : ''}`}
              onClick={() => setActiveTab('password')}
            >
              Passwort ändern
            </button>

            <div className="side-menu-divider" />

            <button type="button" className="side-menu-btn" onClick={handleLogout}>
              Abmelden
            </button>
            <button
              type="button"
              className="side-menu-btn danger"
              onClick={() => setDeleteModalOpen(true)}
            >
              Konto löschen
            </button>
          </nav>

          <div>
            {activeTab === 'profile' && (
              <div className="panel-card">
                <div className="panel-header">
                  <h2 className="panel-title">Persönliche Daten</h2>
                  {!editingProfile && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={startEditProfile}
                    >
                      Bearbeiten
                    </button>
                  )}
                </div>

                {!editingProfile ? (
                  <div className="data-grid">
                    <div>
                      <span className="data-item-label">Vorname</span>
                      <span className="data-item-value">{user.firstName}</span>
                    </div>
                    <div>
                      <span className="data-item-label">Nachname</span>
                      <span className="data-item-value">{user.lastName}</span>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <span className="data-item-label">E-Mail-Adresse</span>
                      <span className="data-item-value">{user.email}</span>
                    </div>
                    {savedAddressLines.length > 0 && (
                      <div style={{ gridColumn: '1 / -1' }}>
                        <span className="data-item-label">Gespeicherte Adresse</span>
                        <div className="data-item-value">
                          {savedAddressLines.map((line, i) => (
                            <div key={i}>{line}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleSaveProfile} noValidate>
                    {profileError && <ErrorAlert message={profileError} />}
                    <div className="form-grid" style={{ marginBottom: '20px' }}>
                      <div className="form-field">
                        <label htmlFor="acc-firstName" className="form-label">
                          Vorname<span className="required-mark">*</span>
                        </label>
                        <input
                          id="acc-firstName"
                          type="text"
                          className={`form-input${showProfileErr('firstName') ? ' invalid' : ''}`}
                          value={profileForm.firstName}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, firstName: e.target.value }))
                          }
                          onBlur={() => setProfileTouched((t) => ({ ...t, firstName: true }))}
                        />
                        {showProfileErr('firstName') && (
                          <span className="field-error">{profileErrors.firstName}</span>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="acc-lastName" className="form-label">
                          Nachname<span className="required-mark">*</span>
                        </label>
                        <input
                          id="acc-lastName"
                          type="text"
                          className={`form-input${showProfileErr('lastName') ? ' invalid' : ''}`}
                          value={profileForm.lastName}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, lastName: e.target.value }))
                          }
                          onBlur={() => setProfileTouched((t) => ({ ...t, lastName: true }))}
                        />
                        {showProfileErr('lastName') && (
                          <span className="field-error">{profileErrors.lastName}</span>
                        )}
                      </div>

                      <div className="form-field form-field-full">
                        <label htmlFor="acc-email" className="form-label">
                          E-Mail-Adresse<span className="required-mark">*</span>
                        </label>
                        <input
                          id="acc-email"
                          type="email"
                          className={`form-input${showProfileErr('email') ? ' invalid' : ''}`}
                          value={profileForm.email}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, email: e.target.value }))
                          }
                          onBlur={() => setProfileTouched((t) => ({ ...t, email: true }))}
                        />
                        {showProfileErr('email') && (
                          <span className="field-error">{profileErrors.email}</span>
                        )}
                      </div>

                      <div className="form-field form-field-full">
                        <label htmlFor="acc-street" className="form-label">
                          Straße und Hausnummer
                        </label>
                        <input
                          id="acc-street"
                          type="text"
                          className="form-input"
                          value={profileForm.street}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, street: e.target.value }))
                          }
                        />
                      </div>

                      <div className="form-field">
                        <label htmlFor="acc-postalCode" className="form-label">
                          Postleitzahl
                        </label>
                        <input
                          id="acc-postalCode"
                          type="text"
                          className="form-input"
                          value={profileForm.postalCode}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, postalCode: e.target.value }))
                          }
                        />
                      </div>

                      <div className="form-field">
                        <label htmlFor="acc-city" className="form-label">
                          Ort
                        </label>
                        <input
                          id="acc-city"
                          type="text"
                          className="form-input"
                          value={profileForm.city}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, city: e.target.value }))
                          }
                        />
                      </div>

                      <div className="form-field form-field-full">
                        <label htmlFor="acc-country" className="form-label">
                          Land
                        </label>
                        <input
                          id="acc-country"
                          type="text"
                          className="form-input"
                          value={profileForm.country}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, country: e.target.value }))
                          }
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={profileSaving}
                      >
                        {profileSaving ? 'Wird gespeichert…' : 'Änderungen speichern'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setEditingProfile(false)}
                        disabled={profileSaving}
                      >
                        Abbrechen
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="panel-card">
                <div className="panel-header">
                  <h2 className="panel-title">Meine Bestellungen</h2>
                </div>

                {ordersLoading ? (
                  <LoadingState message="Bestellungen werden geladen…" />
                ) : ordersError ? (
                  <ErrorAlert message={ordersError} onRetry={loadOrders} />
                ) : orders.length === 0 ? (
                  <div className="empty-state">
                    <p>Du hast noch keine Bestellungen.</p>
                  </div>
                ) : (
                  <div>
                    {orders.map((order) => {
                      const isExpanded = expandedOrderId === order.id;
                      const canCancel =
                        order.status === 'new' || order.status === 'processing';
                      return (
                        <article key={order.id} className="order-card">
                          <div className="order-card-summary">
                            <div className="order-meta-group">
                              <div>
                                <span className="data-item-label">Bestellnummer</span>
                                <span className="data-item-value">{order.orderNumber}</span>
                              </div>
                              <div>
                                <span className="data-item-label">Bestelldatum</span>
                                <span className="data-item-value">
                                  {formatDate(order.createdAt)}
                                </span>
                              </div>
                              <div>
                                <span className="data-item-label">Gesamtpreis</span>
                                <span className="data-item-value">
                                  {formatPrice(order.total)}
                                </span>
                              </div>
                              <div>
                                <span className={`status-badge status-${order.status}`}>
                                  {getOrderStatusLabel(order.status)}
                                </span>
                              </div>
                            </div>

                            <div className="order-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  setExpandedOrderId(isExpanded ? null : order.id)
                                }
                              >
                                {isExpanded ? 'Details ausblenden' : 'Bestelldetails'}
                              </button>
                              {canCancel && (
                                <button
                                  type="button"
                                  className="btn btn-danger-outline btn-sm"
                                  onClick={() => setCancelTargetOrder(order)}
                                >
                                  Bestellung stornieren
                                </button>
                              )}
                            </div>
                          </div>

                          {order.status === 'cancelled' && !isExpanded && (
                            <p
                              className="field-hint"
                              style={{ marginTop: '10px', marginBottom: 0 }}
                            >
                              Der Gesamtbetrag von {formatPrice(order.total)} (einschließlich
                              Versandkosten) wird auf die ursprünglich verwendete Zahlungsmethode
                              zurückerstattet.
                            </p>
                          )}

                          {isExpanded && (
                            <OrderDetailsBlock
                              order={order}
                              products={products}
                              designs={designs}
                              isAdminView={false}
                            />
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'password' && (
              <div className="panel-card">
                <div className="panel-header">
                  <h2 className="panel-title">Passwort ändern</h2>
                </div>

                {pwError && <ErrorAlert message={pwError} />}

                <form
                  onSubmit={handlePasswordSubmit}
                  noValidate
                  style={{ maxWidth: '460px' }}
                >
                  <div className="form-field">
                    <label htmlFor="pw-current" className="form-label">
                      Aktuelles Passwort<span className="required-mark">*</span>
                    </label>
                    <input
                      id="pw-current"
                      type="password"
                      className={`form-input${showPwErr('currentPassword') ? ' invalid' : ''}`}
                      value={pwForm.currentPassword}
                      onChange={(e) =>
                        setPwForm((p) => ({ ...p, currentPassword: e.target.value }))
                      }
                      onBlur={() => setPwTouched((t) => ({ ...t, currentPassword: true }))}
                      autoComplete="current-password"
                    />
                    {showPwErr('currentPassword') && (
                      <span className="field-error">{pwErrors.currentPassword}</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="pw-new" className="form-label">
                      Neues Passwort<span className="required-mark">*</span>
                    </label>
                    <input
                      id="pw-new"
                      type="password"
                      className={`form-input${showPwErr('newPassword') ? ' invalid' : ''}`}
                      value={pwForm.newPassword}
                      onChange={(e) =>
                        setPwForm((p) => ({ ...p, newPassword: e.target.value }))
                      }
                      onBlur={() => setPwTouched((t) => ({ ...t, newPassword: true }))}
                      autoComplete="new-password"
                    />
                    {showPwErr('newPassword') && (
                      <span className="field-error">{pwErrors.newPassword}</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="pw-confirm" className="form-label">
                      Neues Passwort bestätigen<span className="required-mark">*</span>
                    </label>
                    <input
                      id="pw-confirm"
                      type="password"
                      className={`form-input${showPwErr('confirmNewPassword') ? ' invalid' : ''}`}
                      value={pwForm.confirmNewPassword}
                      onChange={(e) =>
                        setPwForm((p) => ({ ...p, confirmNewPassword: e.target.value }))
                      }
                      onBlur={() => setPwTouched((t) => ({ ...t, confirmNewPassword: true }))}
                      autoComplete="new-password"
                    />
                    {showPwErr('confirmNewPassword') && (
                      <span className="field-error">{pwErrors.confirmNewPassword}</span>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={pwSaving}
                  >
                    {pwSaving ? 'Wird gespeichert…' : 'Passwort ändern'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(cancelTargetOrder)}
        title="Bestellung stornieren"
        message={
          cancelTargetOrder
            ? `Möchtest du die Bestellung ${cancelTargetOrder.orderNumber} über ${formatPrice(cancelTargetOrder.total)} wirklich stornieren?`
            : ''
        }
        confirmLabel="Ja, stornieren"
        cancelLabel="Abbrechen"
        loading={cancellingOrder}
        onConfirm={handleConfirmCancelOrder}
        onCancel={() => setCancelTargetOrder(null)}
      />

      <ConfirmModal
        open={deleteModalOpen}
        title="Konto löschen"
        message="Möchtest du dein Benutzerkonto wirklich dauerhaft löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        confirmLabel="Konto dauerhaft löschen"
        cancelLabel="Abbrechen"
        loading={deletingAccount}
        onConfirm={handleConfirmDeleteAccount}
        onCancel={() => setDeleteModalOpen(false)}
      />
    </section>
  );
}
