import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import {
  ConfirmModal,
  ErrorAlert,
  LoadingState,
  NotificationStack,
  OrderDetailsBlock,
} from '../components/Common';
import { useApp } from '../context/AppContext';
import { useNotification } from '../context/NotificationContext';
import {
  ADMIN_SETTABLE_STATUSES,
  formatAddressLines,
  formatDate,
  formatDateTime,
  formatPrice,
  formatProductListPrice,
  formatSize,
  getCategoryLabel,
  getOrderStatusLabel,
  getRoleLabel,
  getSubcategoryLabel,
  isValidEmail,
  normalizeOrder,
} from '../utils/mappings';

export default function AdminDashboard() {
  const {
    user,
    isAdmin,
    authChecked,
    designs,
    refreshProducts,
    refreshUser,
    logout,
  } = useApp();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [section, setSection] = useState('products');

  // Products
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState('');
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    pricesBySize: {},
  });
  const [productSubmitted, setProductSubmitted] = useState(false);
  const [productSaving, setProductSaving] = useState(false);
  const [productSaveError, setProductSaveError] = useState('');

  // Users
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');

  // Orders
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [statusDrafts, setStatusDrafts] = useState({});
  const [savingOrderId, setSavingOrderId] = useState(null);

  // Admins
  const [admins, setAdmins] = useState([]);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [adminsError, setAdminsError] = useState('');

  // Create new admin (main_admin only)
  const [newAdminForm, setNewAdminForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
  });
  const [newAdminTouched, setNewAdminTouched] = useState({});
  const [newAdminSubmitted, setNewAdminSubmitted] = useState(false);
  const [newAdminSaving, setNewAdminSaving] = useState(false);
  const [newAdminError, setNewAdminError] = useState('');

  // Edit admin
  const [editingAdminId, setEditingAdminId] = useState(null);
  const [editAdminForm, setEditAdminForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
  });
  const [editAdminSubmitted, setEditAdminSubmitted] = useState(false);
  const [editAdminSaving, setEditAdminSaving] = useState(false);
  const [editAdminError, setEditAdminError] = useState('');

  // Delete admin modal
  const [deleteAdminTarget, setDeleteAdminTarget] = useState(null);
  const [deletingAdmin, setDeletingAdmin] = useState(false);

  // Own password change
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [pwTouched, setPwTouched] = useState({});
  const [pwSubmitted, setPwSubmitted] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');

  const isMainAdmin = user?.role === 'main_admin';

  const loadAdminProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError('');
    try {
      const data = await api.getProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setProductsError(err.message || 'Produkte konnten nicht geladen werden.');
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadAdminUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError('');
    try {
      const data = await api.getUsers();
      const list = Array.isArray(data) ? data.filter((u) => u.role === 'user') : [];
      setUsers(list);
    } catch (err) {
      setUsersError(err.message || 'Benutzer konnten nicht geladen werden.');
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const loadAdminOrders = useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const data = await api.getOrders();
      const list = Array.isArray(data) ? data.map(normalizeOrder) : [];
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setOrders(list);
      const drafts = {};
      for (const ord of list) {
        drafts[ord.id] = ord.status;
      }
      setStatusDrafts(drafts);
    } catch (err) {
      setOrdersError(err.message || 'Bestellungen konnten nicht geladen werden.');
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const loadAdmins = useCallback(async () => {
    setAdminsLoading(true);
    setAdminsError('');
    try {
      const data = await api.getAdmins();
      const list = Array.isArray(data) ? [...data] : [];
      // Main admin always first, followed by regular admins in order of creation
      list.sort((a, b) => {
        if (a.role === 'main_admin' && b.role !== 'main_admin') return -1;
        if (a.role !== 'main_admin' && b.role === 'main_admin') return 1;
        if (a.createdAt && b.createdAt) {
          return new Date(a.createdAt) - new Date(b.createdAt);
        }
        return 0;
      });
      setAdmins(list);
    } catch (err) {
      setAdminsError(err.message || 'Administratoren konnten nicht geladen werden.');
    } finally {
      setAdminsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authChecked && isAdmin) {
      loadAdminProducts();
      loadAdminUsers();
      loadAdminOrders();
      loadAdmins();
    }
  }, [authChecked, isAdmin, loadAdminProducts, loadAdminUsers, loadAdminOrders, loadAdmins]);

  const usersById = useMemo(() => {
    const map = new Map();
    for (const u of users) {
      map.set(u.id, u);
    }
    return map;
  }, [users]);

  const newAdminErrors = useMemo(() => {
    const errs = {};
    if (!newAdminForm.firstName.trim()) errs.firstName = 'Bitte Vorname eingeben.';
    if (!newAdminForm.lastName.trim()) errs.lastName = 'Bitte Nachname eingeben.';
    if (!newAdminForm.email.trim()) {
      errs.email = 'Bitte E-Mail-Adresse eingeben.';
    } else if (!isValidEmail(newAdminForm.email)) {
      errs.email = 'Bitte eine gültige E-Mail-Adresse eingeben.';
    }
    if (!newAdminForm.password) errs.password = 'Bitte Passwort eingeben.';
    return errs;
  }, [newAdminForm]);

  const editAdminErrors = useMemo(() => {
    const errs = {};
    if (!editAdminForm.firstName.trim()) errs.firstName = 'Bitte Vorname eingeben.';
    if (!editAdminForm.lastName.trim()) errs.lastName = 'Bitte Nachname eingeben.';
    if (!editAdminForm.email.trim()) {
      errs.email = 'Bitte E-Mail-Adresse eingeben.';
    } else if (!isValidEmail(editAdminForm.email)) {
      errs.email = 'Bitte eine gültige E-Mail-Adresse eingeben.';
    }
    return errs;
  }, [editAdminForm]);

  const pwErrors = useMemo(() => {
    const errs = {};
    if (!pwForm.currentPassword) errs.currentPassword = 'Bitte aktuelles Passwort eingeben.';
    if (!pwForm.newPassword) errs.newPassword = 'Bitte neues Passwort eingeben.';
    if (!pwForm.confirmNewPassword) {
      errs.confirmNewPassword = 'Bitte neues Passwort bestätigen.';
    } else if (pwForm.newPassword !== pwForm.confirmNewPassword) {
      errs.confirmNewPassword = 'Die beiden neuen Passwörter stimmen nicht überein.';
    }
    return errs;
  }, [pwForm]);

  if (!authChecked) {
    return (
      <div className="admin-shell">
        <LoadingState message="Adminbereich wird geladen…" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  // Product Editing
  const startEditProduct = (product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name || '',
      description: product.description || '',
      price: product.price !== undefined ? String(product.price) : '',
      pricesBySize: product.pricesBySize
        ? Object.fromEntries(
            Object.entries(product.pricesBySize).map(([k, v]) => [k, String(v)])
          )
        : {},
    });
    setProductSubmitted(false);
    setProductSaveError('');
  };

  const handleSaveProduct = async (e, product) => {
    e.preventDefault();
    setProductSubmitted(true);
    setProductSaveError('');

    if (!productForm.name.trim() || !productForm.description.trim()) {
      return;
    }

    const payload = {
      name: productForm.name.trim(),
      description: productForm.description.trim(),
    };

    if (product.pricesBySize) {
      const parsedPrices = {};
      for (const sizeKey of Object.keys(product.pricesBySize)) {
        const num = Number(String(productForm.pricesBySize[sizeKey]).replace(',', '.'));
        if (Number.isNaN(num) || num <= 0) {
          setProductSaveError(
            `Bitte gib einen gültigen Preis größer als 0 für die Größe ${formatSize(sizeKey)} ein.`
          );
          return;
        }
        parsedPrices[sizeKey] = num;
      }
      payload.pricesBySize = parsedPrices;
    } else {
      const num = Number(String(productForm.price).replace(',', '.'));
      if (Number.isNaN(num) || num <= 0) {
        setProductSaveError('Bitte gib einen gültigen Preis größer als 0 ein.');
        return;
      }
      payload.price = num;
    }

    setProductSaving(true);
    try {
      await api.updateProduct(product.id, payload);
      await Promise.all([loadAdminProducts(), refreshProducts()]);
      setEditingProductId(null);
      notify('Produktänderungen wurden gespeichert.', 'success');
    } catch (err) {
      setProductSaveError(err.message || 'Produkt konnte nicht gespeichert werden.');
    } finally {
      setProductSaving(false);
    }
  };

  // Order Status Update
  const handleUpdateOrderStatus = async (orderId) => {
    const nextStatus = statusDrafts[orderId];
    if (!nextStatus) return;
    setSavingOrderId(orderId);
    try {
      await api.updateOrderStatus(orderId, nextStatus);
      await loadAdminOrders();
      notify('Bestellstatus wurde aktualisiert.', 'success');
    } catch (err) {
      notify(err.message || 'Bestellstatus konnte nicht aktualisiert werden.', 'error');
    } finally {
      setSavingOrderId(null);
    }
  };

  const openOrderDetailInOrdersSection = (orderId) => {
    setSection('orders');
    setSelectedOrderId(orderId);
  };

  // Admin Management
  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setNewAdminSubmitted(true);
    setNewAdminError('');
    if (Object.keys(newAdminErrors).length > 0) return;

    setNewAdminSaving(true);
    try {
      await api.createAdmin({
        firstName: newAdminForm.firstName.trim(),
        lastName: newAdminForm.lastName.trim(),
        email: newAdminForm.email.trim(),
        password: newAdminForm.password,
      });
      setNewAdminForm({ firstName: '', lastName: '', email: '', password: '' });
      setNewAdminTouched({});
      setNewAdminSubmitted(false);
      await loadAdmins();
      notify('Neuer Administrator wurde angelegt.', 'success');
    } catch (err) {
      setNewAdminError(err.message || 'Administrator konnte nicht angelegt werden.');
    } finally {
      setNewAdminSaving(false);
    }
  };

  const startEditAdmin = (admin) => {
    setEditingAdminId(admin.id);
    setEditAdminForm({
      firstName: admin.firstName || '',
      lastName: admin.lastName || '',
      email: admin.email || '',
    });
    setEditAdminSubmitted(false);
    setEditAdminError('');
  };

  const handleSaveAdminEdit = async (e, adminId) => {
    e.preventDefault();
    setEditAdminSubmitted(true);
    setEditAdminError('');
    if (Object.keys(editAdminErrors).length > 0) return;

    setEditAdminSaving(true);
    try {
      await api.updateAdmin(adminId, {
        firstName: editAdminForm.firstName.trim(),
        lastName: editAdminForm.lastName.trim(),
        email: editAdminForm.email.trim(),
      });
      setEditingAdminId(null);
      await loadAdmins();
      if (adminId === user.id) {
        await refreshUser();
      }
      notify('Administratordaten wurden gespeichert.', 'success');
    } catch (err) {
      setEditAdminError(err.message || 'Administratordaten konnten nicht gespeichert werden.');
    } finally {
      setEditAdminSaving(false);
    }
  };

  const handleConfirmDeleteAdmin = async () => {
    if (!deleteAdminTarget) return;
    setDeletingAdmin(true);
    try {
      await api.deleteAdmin(deleteAdminTarget.id);
      setDeleteAdminTarget(null);
      await loadAdmins();
      notify('Administrator wurde gelöscht.', 'info');
    } catch (err) {
      notify(err.message || 'Administrator konnte nicht gelöscht werden.', 'error');
    } finally {
      setDeletingAdmin(false);
    }
  };

  const handleAdminPasswordChange = async (e) => {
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
      notify('Passwort wurde erfolgreich geändert.', 'success');
    } catch (err) {
      setPwError(err.message || 'Passwort konnte nicht geändert werden.');
    } finally {
      setPwSaving(false);
    }
  };

  const showNewAdminErr = (f) => (newAdminSubmitted || newAdminTouched[f]) && newAdminErrors[f];
  const showPwErr = (f) => (pwSubmitted || pwTouched[f]) && pwErrors[f];

  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.id === selectedOrderId) || null
    : null;

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="container">
          <div className="admin-header-inner">
            <div className="admin-brand">
              Rainbow.design – Adminbereich ({getRoleLabel(user.role)})
            </div>

            <nav className="admin-nav" aria-label="Admin-Navigation">
              <button
                type="button"
                className={`admin-nav-btn${section === 'products' ? ' active' : ''}`}
                onClick={() => {
                  setSection('products');
                  setSelectedOrderId(null);
                }}
              >
                Produkte
              </button>
              <button
                type="button"
                className={`admin-nav-btn${section === 'users' ? ' active' : ''}`}
                onClick={() => {
                  setSection('users');
                  setSelectedOrderId(null);
                }}
              >
                Benutzer
              </button>
              <button
                type="button"
                className={`admin-nav-btn${section === 'orders' ? ' active' : ''}`}
                onClick={() => {
                  setSection('orders');
                  setSelectedOrderId(null);
                }}
              >
                Bestellungen
              </button>
              <button
                type="button"
                className={`admin-nav-btn${section === 'admins' ? ' active' : ''}`}
                onClick={() => {
                  setSection('admins');
                  setSelectedOrderId(null);
                }}
              >
                Administratoren
              </button>
              <button
                type="button"
                className="admin-nav-btn logout"
                onClick={handleLogout}
              >
                Abmelden
              </button>
            </nav>
          </div>
        </div>
      </header>

      <NotificationStack />

      <main className="admin-main">
        <div className="container">
          {/* PRODUKTE */}
          {section === 'products' && (
            <div>
              <div className="page-header">
                <h1 className="page-title">Produkte</h1>
              </div>

              {productsLoading ? (
                <LoadingState message="Produkte werden geladen…" />
              ) : productsError ? (
                <ErrorAlert message={productsError} onRetry={loadAdminProducts} />
              ) : (
                <div>
                  {products.map((product) => {
                    const isEditing = editingProductId === product.id;
                    return (
                      <article key={product.id} className="admin-card">
                        {!isEditing ? (
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              justifyContent: 'space-between',
                              gap: '16px',
                              alignItems: 'flex-start',
                            }}
                          >
                            <div style={{ flex: '1 1 320px' }}>
                              <h2 style={{ margin: '0 0 6px', fontSize: '1.15rem' }}>
                                {product.name}
                              </h2>
                              <p
                                style={{
                                  margin: '0 0 8px',
                                  fontSize: '0.88rem',
                                  color: 'var(--text-muted)',
                                }}
                              >
                                Kategorie: {getCategoryLabel(product.category)}
                                {product.subcategory
                                  ? ` (${getSubcategoryLabel(product.subcategory)})`
                                  : ''}
                              </p>
                              <p style={{ margin: '0 0 10px', color: 'var(--text-muted)' }}>
                                {product.description}
                              </p>
                              {product.pricesBySize ? (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
                                  {Object.entries(product.pricesBySize).map(([size, price]) => (
                                    <span key={size} style={{ fontSize: '0.92rem' }}>
                                      <strong>{formatSize(size)}:</strong> {formatPrice(price)}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <div style={{ fontWeight: 700 }}>
                                  Preis: {formatProductListPrice(product)}
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => startEditProduct(product)}
                            >
                              Bearbeiten
                            </button>
                          </div>
                        ) : (
                          <form onSubmit={(e) => handleSaveProduct(e, product)} noValidate>
                            <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem' }}>
                              Produkt bearbeiten: {product.name}
                            </h2>
                            {productSaveError && <ErrorAlert message={productSaveError} />}

                            <div className="form-field">
                              <label htmlFor={`prod-name-${product.id}`} className="form-label">
                                Produktname<span className="required-mark">*</span>
                              </label>
                              <input
                                id={`prod-name-${product.id}`}
                                type="text"
                                className={`form-input${
                                  productSubmitted && !productForm.name.trim() ? ' invalid' : ''
                                }`}
                                value={productForm.name}
                                onChange={(e) =>
                                  setProductForm((p) => ({ ...p, name: e.target.value }))
                                }
                              />
                              {productSubmitted && !productForm.name.trim() && (
                                <span className="field-error">Bitte gib einen Produktnamen ein.</span>
                              )}
                            </div>

                            <div className="form-field">
                              <label htmlFor={`prod-desc-${product.id}`} className="form-label">
                                Beschreibung<span className="required-mark">*</span>
                              </label>
                              <textarea
                                id={`prod-desc-${product.id}`}
                                className={`form-textarea${
                                  productSubmitted && !productForm.description.trim()
                                    ? ' invalid'
                                    : ''
                                }`}
                                value={productForm.description}
                                onChange={(e) =>
                                  setProductForm((p) => ({ ...p, description: e.target.value }))
                                }
                                rows={3}
                              />
                              {productSubmitted && !productForm.description.trim() && (
                                <span className="field-error">
                                  Bitte gib eine Beschreibung ein.
                                </span>
                              )}
                            </div>

                            {product.pricesBySize ? (
                              <div className="form-grid" style={{ marginBottom: '18px' }}>
                                {Object.keys(product.pricesBySize).map((sizeKey) => (
                                  <div key={sizeKey} className="form-field">
                                    <label
                                      htmlFor={`prod-price-${product.id}-${sizeKey}`}
                                      className="form-label"
                                    >
                                      Preis ({formatSize(sizeKey)}) in €
                                      <span className="required-mark">*</span>
                                    </label>
                                    <input
                                      id={`prod-price-${product.id}-${sizeKey}`}
                                      type="number"
                                      step="0.01"
                                      min="0.01"
                                      className="form-input"
                                      value={productForm.pricesBySize[sizeKey] ?? ''}
                                      onChange={(e) =>
                                        setProductForm((p) => ({
                                          ...p,
                                          pricesBySize: {
                                            ...p.pricesBySize,
                                            [sizeKey]: e.target.value,
                                          },
                                        }))
                                      }
                                    />
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="form-field" style={{ maxWidth: '240px' }}>
                                <label htmlFor={`prod-price-${product.id}`} className="form-label">
                                  Preis in €<span className="required-mark">*</span>
                                </label>
                                <input
                                  id={`prod-price-${product.id}`}
                                  type="number"
                                  step="0.01"
                                  min="0.01"
                                  className="form-input"
                                  value={productForm.price}
                                  onChange={(e) =>
                                    setProductForm((p) => ({ ...p, price: e.target.value }))
                                  }
                                />
                              </div>
                            )}

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                              <button
                                type="submit"
                                className="btn btn-primary btn-sm"
                                disabled={productSaving}
                              >
                                {productSaving ? 'Wird gespeichert…' : 'Speichern'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setEditingProductId(null)}
                                disabled={productSaving}
                              >
                                Abbrechen
                              </button>
                            </div>
                          </form>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* BENUTZER */}
          {section === 'users' && (
            <div>
              <div className="page-header">
                <h1 className="page-title">Benutzer</h1>
              </div>

              {usersLoading || ordersLoading ? (
                <LoadingState message="Benutzer werden geladen…" />
              ) : usersError ? (
                <ErrorAlert message={usersError} onRetry={loadAdminUsers} />
              ) : users.length === 0 ? (
                <div className="empty-state">
                  <p>Es sind derzeit keine Benutzer registriert.</p>
                </div>
              ) : (
                <div>
                  {users.map((u) => {
                    const addressLines = formatAddressLines(u.address);
                    const userOrders = orders.filter((o) => o.userId === u.id);
                    return (
                      <article key={u.id} className="admin-card">
                        <div className="data-grid" style={{ marginBottom: '16px' }}>
                          <div>
                            <span className="data-item-label">Vorname</span>
                            <span className="data-item-value">{u.firstName}</span>
                          </div>
                          <div>
                            <span className="data-item-label">Nachname</span>
                            <span className="data-item-value">{u.lastName}</span>
                          </div>
                          <div>
                            <span className="data-item-label">E-Mail-Adresse</span>
                            <span className="data-item-value">{u.email}</span>
                          </div>
                          {addressLines.length > 0 && (
                            <div>
                              <span className="data-item-label">Gespeicherte Adresse</span>
                              <div className="data-item-value">
                                {addressLines.map((line, i) => (
                                  <div key={i}>{line}</div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '14px' }}>
                          <h3 style={{ margin: '0 0 10px', fontSize: '0.98rem' }}>
                            Bestellungen ({userOrders.length})
                          </h3>
                          {userOrders.length === 0 ? (
                            <p className="field-hint" style={{ margin: 0 }}>
                              Für diesen Benutzer sind keine Bestellungen vorhanden.
                            </p>
                          ) : (
                            <div style={{ display: 'grid', gap: '8px' }}>
                              {userOrders.map((ord) => (
                                <div
                                  key={ord.id}
                                  className="order-card-summary"
                                  style={{
                                    padding: '10px 12px',
                                    borderRadius: 'var(--radius-sm)',
                                    background: 'var(--bg-soft)',
                                    border: '1px solid var(--border)',
                                  }}
                                >
                                  <div className="order-meta-group">
                                    <strong>{ord.orderNumber}</strong>
                                    <span>{formatDate(ord.createdAt)}</span>
                                    <strong>{formatPrice(ord.total)}</strong>
                                    <span className={`status-badge status-${ord.status}`}>
                                      {getOrderStatusLabel(ord.status)}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => openOrderDetailInOrdersSection(ord.id)}
                                  >
                                    Bestelldetails
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* BESTELLUNGEN */}
          {section === 'orders' && (
            <div>
              <div
                className="page-header"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <h1 className="page-title" style={{ margin: 0 }}>
                  {selectedOrder ? `Bestelldetails: ${selectedOrder.orderNumber}` : 'Bestellungen'}
                </h1>
                {selectedOrder && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedOrderId(null)}
                  >
                    Zurück zur Bestellübersicht
                  </button>
                )}
              </div>

              {ordersLoading ? (
                <LoadingState message="Bestellungen werden geladen…" />
              ) : ordersError ? (
                <ErrorAlert message={ordersError} onRetry={loadAdminOrders} />
              ) : selectedOrder ? (
                <div className="admin-card">
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '14px',
                      marginBottom: '16px',
                      paddingBottom: '16px',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span className={`status-badge status-${selectedOrder.status}`}>
                        {getOrderStatusLabel(selectedOrder.status)}
                      </span>
                      <span className="field-hint">
                        Bestellt am {formatDateTime(selectedOrder.createdAt)}
                      </span>
                    </div>

                    {selectedOrder.status !== 'cancelled' && (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '10px',
                        }}
                      >
                        <label
                          htmlFor={`detail-status-${selectedOrder.id}`}
                          className="form-label"
                          style={{ margin: 0 }}
                        >
                          Status ändern:
                        </label>
                        <select
                          id={`detail-status-${selectedOrder.id}`}
                          className="form-select"
                          style={{ width: 'auto' }}
                          value={statusDrafts[selectedOrder.id] || selectedOrder.status}
                          onChange={(e) =>
                            setStatusDrafts((prev) => ({
                              ...prev,
                              [selectedOrder.id]: e.target.value,
                            }))
                          }
                        >
                          {ADMIN_SETTABLE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {getOrderStatusLabel(st)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={
                            savingOrderId === selectedOrder.id ||
                            (statusDrafts[selectedOrder.id] || selectedOrder.status) ===
                              selectedOrder.status
                          }
                          onClick={() => handleUpdateOrderStatus(selectedOrder.id)}
                        >
                          {savingOrderId === selectedOrder.id ? 'Speichert…' : 'Status speichern'}
                        </button>
                      </div>
                    )}
                  </div>

                  <OrderDetailsBlock
                    order={selectedOrder}
                    products={products}
                    designs={designs}
                    isAdminView
                    assignedUser={
                      selectedOrder.userId ? usersById.get(selectedOrder.userId) || null : null
                    }
                  />
                </div>
              ) : orders.length === 0 ? (
                <div className="empty-state">
                  <p>Es sind derzeit keine Bestellungen vorhanden.</p>
                </div>
              ) : (
                <div>
                  {orders.map((order) => {
                    const customerName =
                      [order.customer.firstName, order.customer.lastName]
                        .filter(Boolean)
                        .join(' ') || order.customer.email;
                    const assignedUser = order.userId
                      ? usersById.get(order.userId) || null
                      : null;

                    return (
                      <article key={order.id} className="admin-card">
                        <div className="order-card-summary">
                          <div className="order-meta-group">
                            <div>
                              <span className="data-item-label">Bestellnummer</span>
                              <span className="data-item-value">{order.orderNumber}</span>
                            </div>
                            <div>
                              <span className="data-item-label">Bestelldatum</span>
                              <span className="data-item-value">
                                {formatDateTime(order.createdAt)}
                              </span>
                            </div>
                            <div>
                              <span className="data-item-label">Kunde</span>
                              <span className="data-item-value">
                                {customerName}{' '}
                                <span className="field-hint">
                                  ({assignedUser ? 'Benutzer' : order.userId ? 'Benutzer' : 'Gast'})
                                </span>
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
                            {order.status !== 'cancelled' && (
                              <>
                                <label htmlFor={`status-${order.id}`} className="sr-only">
                                  Bestellstatus für {order.orderNumber}
                                </label>
                                <select
                                  id={`status-${order.id}`}
                                  className="form-select"
                                  style={{ width: 'auto', padding: '7px 10px', fontSize: '0.88rem' }}
                                  value={statusDrafts[order.id] || order.status}
                                  onChange={(e) =>
                                    setStatusDrafts((prev) => ({
                                      ...prev,
                                      [order.id]: e.target.value,
                                    }))
                                  }
                                >
                                  {ADMIN_SETTABLE_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {getOrderStatusLabel(st)}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={
                                    savingOrderId === order.id ||
                                    (statusDrafts[order.id] || order.status) === order.status
                                  }
                                  onClick={() => handleUpdateOrderStatus(order.id)}
                                >
                                  {savingOrderId === order.id ? 'Speichert…' : 'Speichern'}
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setSelectedOrderId(order.id)}
                            >
                              Bestelldetails
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ADMINISTRATOREN */}
          {section === 'admins' && (
            <div>
              <div className="page-header">
                <h1 className="page-title">Administratoren</h1>
              </div>

              {adminsLoading ? (
                <LoadingState message="Administratoren werden geladen…" />
              ) : adminsError ? (
                <ErrorAlert message={adminsError} onRetry={loadAdmins} />
              ) : (
                <div style={{ display: 'grid', gap: '20px' }}>
                  <div className="panel-card">
                    <h2 className="panel-title" style={{ marginBottom: '16px' }}>
                      Vorhandene Administratoren
                    </h2>

                    {admins.map((admin) => {
                      const isSelf = admin.id === user.id;
                      const canEdit = isMainAdmin || isSelf;
                      const canDelete = isMainAdmin && !isSelf;
                      const isEditing = editingAdminId === admin.id;

                      return (
                        <article
                          key={admin.id}
                          style={{
                            padding: '16px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            marginBottom: '12px',
                            background: 'var(--bg-soft)',
                          }}
                        >
                          {!isEditing ? (
                            <div className="order-card-summary">
                              <div className="order-meta-group">
                                <div>
                                  <span className="data-item-label">Name</span>
                                  <span className="data-item-value">
                                    {admin.firstName} {admin.lastName}
                                    {isSelf ? ' (Eigenes Konto)' : ''}
                                  </span>
                                </div>
                                <div>
                                  <span className="data-item-label">E-Mail-Adresse</span>
                                  <span className="data-item-value">{admin.email}</span>
                                </div>
                                <div>
                                  <span className={`role-badge role-${admin.role}`}>
                                    {getRoleLabel(admin.role)}
                                  </span>
                                </div>
                              </div>

                              <div className="order-actions">
                                {canEdit && (
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => startEditAdmin(admin)}
                                  >
                                    Bearbeiten
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    type="button"
                                    className="btn btn-danger-outline btn-sm"
                                    onClick={() => setDeleteAdminTarget(admin)}
                                  >
                                    Löschen
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <form
                              onSubmit={(e) => handleSaveAdminEdit(e, admin.id)}
                              noValidate
                            >
                              <h3 style={{ margin: '0 0 12px', fontSize: '1rem' }}>
                                Administrator bearbeiten
                              </h3>
                              {editAdminError && <ErrorAlert message={editAdminError} />}
                              <div className="form-grid" style={{ marginBottom: '14px' }}>
                                <div className="form-field">
                                  <label
                                    htmlFor={`edit-adm-fn-${admin.id}`}
                                    className="form-label"
                                  >
                                    Vorname<span className="required-mark">*</span>
                                  </label>
                                  <input
                                    id={`edit-adm-fn-${admin.id}`}
                                    type="text"
                                    className={`form-input${
                                      editAdminSubmitted && editAdminErrors.firstName
                                        ? ' invalid'
                                        : ''
                                    }`}
                                    value={editAdminForm.firstName}
                                    onChange={(e) =>
                                      setEditAdminForm((p) => ({
                                        ...p,
                                        firstName: e.target.value,
                                      }))
                                    }
                                  />
                                  {editAdminSubmitted && editAdminErrors.firstName && (
                                    <span className="field-error">
                                      {editAdminErrors.firstName}
                                    </span>
                                  )}
                                </div>

                                <div className="form-field">
                                  <label
                                    htmlFor={`edit-adm-ln-${admin.id}`}
                                    className="form-label"
                                  >
                                    Nachname<span className="required-mark">*</span>
                                  </label>
                                  <input
                                    id={`edit-adm-ln-${admin.id}`}
                                    type="text"
                                    className={`form-input${
                                      editAdminSubmitted && editAdminErrors.lastName
                                        ? ' invalid'
                                        : ''
                                    }`}
                                    value={editAdminForm.lastName}
                                    onChange={(e) =>
                                      setEditAdminForm((p) => ({
                                        ...p,
                                        lastName: e.target.value,
                                      }))
                                    }
                                  />
                                  {editAdminSubmitted && editAdminErrors.lastName && (
                                    <span className="field-error">
                                      {editAdminErrors.lastName}
                                    </span>
                                  )}
                                </div>

                                <div className="form-field form-field-full">
                                  <label
                                    htmlFor={`edit-adm-em-${admin.id}`}
                                    className="form-label"
                                  >
                                    E-Mail-Adresse<span className="required-mark">*</span>
                                  </label>
                                  <input
                                    id={`edit-adm-em-${admin.id}`}
                                    type="email"
                                    className={`form-input${
                                      editAdminSubmitted && editAdminErrors.email ? ' invalid' : ''
                                    }`}
                                    value={editAdminForm.email}
                                    onChange={(e) =>
                                      setEditAdminForm((p) => ({ ...p, email: e.target.value }))
                                    }
                                  />
                                  {editAdminSubmitted && editAdminErrors.email && (
                                    <span className="field-error">{editAdminErrors.email}</span>
                                  )}
                                </div>
                              </div>

                              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                <button
                                  type="submit"
                                  className="btn btn-primary btn-sm"
                                  disabled={editAdminSaving}
                                >
                                  {editAdminSaving ? 'Speichert…' : 'Speichern'}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => setEditingAdminId(null)}
                                  disabled={editAdminSaving}
                                >
                                  Abbrechen
                                </button>
                              </div>
                            </form>
                          )}
                        </article>
                      );
                    })}
                  </div>

                  {isMainAdmin && (
                    <div className="panel-card">
                      <h2 className="panel-title" style={{ marginBottom: '16px' }}>
                        Neuen Administrator anlegen
                      </h2>
                      {newAdminError && <ErrorAlert message={newAdminError} />}
                      <form onSubmit={handleCreateAdmin} noValidate style={{ maxWidth: '620px' }}>
                        <div className="form-grid" style={{ marginBottom: '18px' }}>
                          <div className="form-field">
                            <label htmlFor="new-adm-fn" className="form-label">
                              Vorname<span className="required-mark">*</span>
                            </label>
                            <input
                              id="new-adm-fn"
                              type="text"
                              className={`form-input${showNewAdminErr('firstName') ? ' invalid' : ''}`}
                              value={newAdminForm.firstName}
                              onChange={(e) =>
                                setNewAdminForm((p) => ({ ...p, firstName: e.target.value }))
                              }
                              onBlur={() =>
                                setNewAdminTouched((t) => ({ ...t, firstName: true }))
                              }
                            />
                            {showNewAdminErr('firstName') && (
                              <span className="field-error">{newAdminErrors.firstName}</span>
                            )}
                          </div>

                          <div className="form-field">
                            <label htmlFor="new-adm-ln" className="form-label">
                              Nachname<span className="required-mark">*</span>
                            </label>
                            <input
                              id="new-adm-ln"
                              type="text"
                              className={`form-input${showNewAdminErr('lastName') ? ' invalid' : ''}`}
                              value={newAdminForm.lastName}
                              onChange={(e) =>
                                setNewAdminForm((p) => ({ ...p, lastName: e.target.value }))
                              }
                              onBlur={() =>
                                setNewAdminTouched((t) => ({ ...t, lastName: true }))
                              }
                            />
                            {showNewAdminErr('lastName') && (
                              <span className="field-error">{newAdminErrors.lastName}</span>
                            )}
                          </div>

                          <div className="form-field">
                            <label htmlFor="new-adm-em" className="form-label">
                              E-Mail-Adresse<span className="required-mark">*</span>
                            </label>
                            <input
                              id="new-adm-em"
                              type="email"
                              className={`form-input${showNewAdminErr('email') ? ' invalid' : ''}`}
                              value={newAdminForm.email}
                              onChange={(e) =>
                                setNewAdminForm((p) => ({ ...p, email: e.target.value }))
                              }
                              onBlur={() => setNewAdminTouched((t) => ({ ...t, email: true }))}
                            />
                            {showNewAdminErr('email') && (
                              <span className="field-error">{newAdminErrors.email}</span>
                            )}
                          </div>

                          <div className="form-field">
                            <label htmlFor="new-adm-pw" className="form-label">
                              Passwort<span className="required-mark">*</span>
                            </label>
                            <input
                              id="new-adm-pw"
                              type="password"
                              className={`form-input${showNewAdminErr('password') ? ' invalid' : ''}`}
                              value={newAdminForm.password}
                              onChange={(e) =>
                                setNewAdminForm((p) => ({ ...p, password: e.target.value }))
                              }
                              onBlur={() =>
                                setNewAdminTouched((t) => ({ ...t, password: true }))
                              }
                            />
                            {showNewAdminErr('password') && (
                              <span className="field-error">{newAdminErrors.password}</span>
                            )}
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="btn btn-primary"
                          disabled={newAdminSaving}
                        >
                          {newAdminSaving ? 'Wird angelegt…' : 'Administrator anlegen'}
                        </button>
                      </form>
                    </div>
                  )}

                  <div className="panel-card">
                    <h2 className="panel-title" style={{ marginBottom: '16px' }}>
                      Eigenes Passwort ändern
                    </h2>
                    {pwError && <ErrorAlert message={pwError} />}
                    <form
                      onSubmit={handleAdminPasswordChange}
                      noValidate
                      style={{ maxWidth: '460px' }}
                    >
                      <div className="form-field">
                        <label htmlFor="adm-pw-cur" className="form-label">
                          Aktuelles Passwort<span className="required-mark">*</span>
                        </label>
                        <input
                          id="adm-pw-cur"
                          type="password"
                          className={`form-input${showPwErr('currentPassword') ? ' invalid' : ''}`}
                          value={pwForm.currentPassword}
                          onChange={(e) =>
                            setPwForm((p) => ({ ...p, currentPassword: e.target.value }))
                          }
                          onBlur={() =>
                            setPwTouched((t) => ({ ...t, currentPassword: true }))
                          }
                        />
                        {showPwErr('currentPassword') && (
                          <span className="field-error">{pwErrors.currentPassword}</span>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="adm-pw-new" className="form-label">
                          Neues Passwort<span className="required-mark">*</span>
                        </label>
                        <input
                          id="adm-pw-new"
                          type="password"
                          className={`form-input${showPwErr('newPassword') ? ' invalid' : ''}`}
                          value={pwForm.newPassword}
                          onChange={(e) =>
                            setPwForm((p) => ({ ...p, newPassword: e.target.value }))
                          }
                          onBlur={() => setPwTouched((t) => ({ ...t, newPassword: true }))}
                        />
                        {showPwErr('newPassword') && (
                          <span className="field-error">{pwErrors.newPassword}</span>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="adm-pw-conf" className="form-label">
                          Neues Passwort bestätigen<span className="required-mark">*</span>
                        </label>
                        <input
                          id="adm-pw-conf"
                          type="password"
                          className={`form-input${showPwErr('confirmNewPassword') ? ' invalid' : ''}`}
                          value={pwForm.confirmNewPassword}
                          onChange={(e) =>
                            setPwForm((p) => ({ ...p, confirmNewPassword: e.target.value }))
                          }
                          onBlur={() =>
                            setPwTouched((t) => ({ ...t, confirmNewPassword: true }))
                          }
                        />
                        {showPwErr('confirmNewPassword') && (
                          <span className="field-error">{pwErrors.confirmNewPassword}</span>
                        )}
                      </div>

                      <button type="submit" className="btn btn-primary" disabled={pwSaving}>
                        {pwSaving ? 'Wird gespeichert…' : 'Passwort ändern'}
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <ConfirmModal
        open={Boolean(deleteAdminTarget)}
        title="Administrator löschen"
        message={
          deleteAdminTarget
            ? `Möchtest du den Administrator ${deleteAdminTarget.firstName} ${deleteAdminTarget.lastName} (${deleteAdminTarget.email}) wirklich löschen?`
            : ''
        }
        confirmLabel="Löschen"
        cancelLabel="Abbrechen"
        loading={deletingAdmin}
        onConfirm={handleConfirmDeleteAdmin}
        onCancel={() => setDeleteAdminTarget(null)}
      />
    </div>
  );
}
