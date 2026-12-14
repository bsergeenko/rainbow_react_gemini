import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api/client';
import { ErrorAlert, LoadingState, OrderDetailsBlock } from '../components/Common';
import { useApp } from '../context/AppContext';
import { useNotification } from '../context/NotificationContext';
import {
  formatPrice,
  formatSize,
  getColorLabel,
  getDesignLabel,
  getProductUnitPrice,
  isValidEmail,
  normalizeOrder,
} from '../utils/mappings';

function validateCardNumber(value) {
  const digits = String(value || '').replace(/\s+/g, '');
  if (!digits) return 'Bitte gib eine Kartennummer ein.';
  if (!/^\d{16}$/.test(digits)) return 'Die Kartennummer muss aus genau 16 Ziffern bestehen.';
  return '';
}

function validateCardExpiry(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return 'Bitte gib das Ablaufdatum ein.';
  const match = trimmed.match(/^(\d{2})\/(\d{2})$/);
  if (!match) return 'Bitte gib das Ablaufdatum im Format MM/YY ein.';
  const month = Number(match[1]);
  if (month < 1 || month > 12) return 'Der Monat muss zwischen 01 und 12 liegen.';
  return '';
}

function validateCardCvc(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return 'Bitte gib den Sicherheitscode ein.';
  if (!/^\d{3}$/.test(trimmed)) return 'Der Sicherheitscode muss aus genau 3 Ziffern bestehen.';
  return '';
}

export default function CheckoutPage() {
  const { user, cart, products, designs, refreshCart, refreshUser } = useApp();
  const { notify } = useNotification();

  const [shippingOptions, setShippingOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [customer, setCustomer] = useState({
    firstName: '',
    lastName: '',
    email: '',
    street: '',
    postalCode: '',
    city: '',
    country: '',
  });
  const [prefilled, setPrefilled] = useState(false);
  const [saveAddress, setSaveAddress] = useState(false);
  const [shippingMethod, setShippingMethod] = useState('');

  const [card, setCard] = useState({
    number: '',
    expiry: '',
    cvc: '',
  });

  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const loadShipping = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await api.getShippingOptions();
      setShippingOptions(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(err.message || 'Versandarten konnten nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShipping();
  }, []);

  useEffect(() => {
    if (user && !prefilled) {
      setCustomer({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        street: user.address?.street || '',
        postalCode: user.address?.postalCode || '',
        city: user.address?.city || '',
        country: user.address?.country || '',
      });
      setPrefilled(true);
    }
  }, [user, prefilled]);

  const enrichedItems = useMemo(() => {
    return cart.map((item) => {
      const product = products.find((p) => p.id === item.productId) || null;
      const unitPrice = getProductUnitPrice(product, item.size);
      const quantity = Number(item.quantity || 1);
      return {
        ...item,
        product,
        unitPrice,
        quantity,
        linePrice: unitPrice * quantity,
      };
    });
  }, [cart, products]);

  const subtotal = useMemo(
    () => enrichedItems.reduce((sum, i) => sum + i.linePrice, 0),
    [enrichedItems]
  );

  const selectedShippingOption = useMemo(
    () => shippingOptions.find((opt) => opt.id === shippingMethod) || null,
    [shippingOptions, shippingMethod]
  );

  const shippingCost = selectedShippingOption ? Number(selectedShippingOption.price || 0) : 0;
  const total = subtotal + shippingCost;

  const errors = useMemo(() => {
    const errs = {};
    if (!customer.firstName.trim()) errs.firstName = 'Bitte gib deinen Vornamen ein.';
    if (!customer.lastName.trim()) errs.lastName = 'Bitte gib deinen Nachnamen ein.';
    if (!customer.email.trim()) {
      errs.email = 'Bitte gib deine E-Mail-Adresse ein.';
    } else if (!isValidEmail(customer.email)) {
      errs.email = 'Bitte gib eine gültige E-Mail-Adresse ein.';
    }
    if (!customer.street.trim()) errs.street = 'Bitte gib Straße und Hausnummer ein.';
    if (!customer.postalCode.trim()) errs.postalCode = 'Bitte gib deine Postleitzahl ein.';
    if (!customer.city.trim()) errs.city = 'Bitte gib deinen Ort ein.';
    if (!customer.country.trim()) errs.country = 'Bitte gib dein Land ein.';

    if (!shippingMethod) errs.shippingMethod = 'Bitte wähle eine Versandart aus.';

    const numErr = validateCardNumber(card.number);
    if (numErr) errs.cardNumber = numErr;

    const expErr = validateCardExpiry(card.expiry);
    if (expErr) errs.cardExpiry = expErr;

    const cvcErr = validateCardCvc(card.cvc);
    if (cvcErr) errs.cardCvc = cvcErr;

    return errs;
  }, [customer, shippingMethod, card]);

  const showError = (field) => (submitted || touched[field]) && errors[field];

  const handleCustomerChange = (field, value) => {
    setCustomer((prev) => ({ ...prev, [field]: value }));
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setSubmitError('');

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customer: {
          firstName: customer.firstName.trim(),
          lastName: customer.lastName.trim(),
          email: customer.email.trim(),
          street: customer.street.trim(),
          postalCode: customer.postalCode.trim(),
          city: customer.city.trim(),
          country: customer.country.trim(),
        },
        shippingMethod,
        paymentMethod: 'card',
        items: cart.map((item) => ({
          productId: item.productId,
          color: item.color,
          size: item.size,
          quantity: item.quantity,
          ...(item.designId ? { designId: item.designId } : {}),
          ...(item.pocketRequest ? { pocketRequest: item.pocketRequest } : {}),
        })),
      };

      if (user && saveAddress) {
        payload.saveAddress = true;
      }

      const created = await api.createOrder(payload);
      const normalized = normalizeOrder(created);
      setConfirmedOrder(normalized);
      await refreshCart();
      if (user && saveAddress) {
        await refreshUser();
      }
      notify('Deine Bestellung wurde erfolgreich aufgegeben.', 'success');
    } catch (err) {
      setSubmitError(err.message || 'Bestellung konnte nicht abgeschlossen werden.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <section className="page-section">
        <div className="container">
          <div className="panel-card" style={{ maxWidth: '820px', margin: '0 auto' }}>
            <div className="alert alert-success" style={{ marginBottom: '20px' }}>
              <span>
                Vielen Dank für deine Bestellung! Deine Bestellnummer lautet{' '}
                <strong>{confirmedOrder.orderNumber}</strong>.
              </span>
            </div>

            <h1 className="page-title" style={{ marginBottom: '12px' }}>
              Bestellbestätigung
            </h1>

            <OrderDetailsBlock
              order={confirmedOrder}
              products={products}
              designs={designs}
              isAdminView={false}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '24px' }}>
              <Link to="/" className="btn btn-primary">
                Zur Startseite
              </Link>
              {user && (
                <Link to="/konto" className="btn btn-secondary">
                  Zu meinen Bestellungen
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!loading && cart.length === 0) {
    return <Navigate to="/warenkorb" replace />;
  }

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">Checkout</h1>
          <p className="page-subtitle">
            Bitte gib deine Lieferdaten, Versandart und Zahlungsdaten ein. Alle Felder mit{' '}
            <span className="required-mark">*</span> sind Pflichtfelder.
          </p>
        </div>

        {loading ? (
          <LoadingState message="Checkout wird geladen…" />
        ) : loadError ? (
          <ErrorAlert message={loadError} onRetry={loadShipping} />
        ) : (
          <form onSubmit={handleSubmit} noValidate className="cart-layout">
            <div>
              {submitError && <ErrorAlert message={submitError} />}

              <div className="panel-card" style={{ marginBottom: '20px' }}>
                <h2 className="panel-title" style={{ marginBottom: '18px' }}>
                  1. Kundendaten &amp; Lieferadresse
                </h2>

                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="co-firstName" className="form-label">
                      Vorname<span className="required-mark">*</span>
                    </label>
                    <input
                      id="co-firstName"
                      type="text"
                      className={`form-input${showError('firstName') ? ' invalid' : ''}`}
                      value={customer.firstName}
                      onChange={(e) => handleCustomerChange('firstName', e.target.value)}
                      onBlur={() => handleBlur('firstName')}
                      autoComplete="given-name"
                    />
                    {showError('firstName') && (
                      <span className="field-error">{errors.firstName}</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="co-lastName" className="form-label">
                      Nachname<span className="required-mark">*</span>
                    </label>
                    <input
                      id="co-lastName"
                      type="text"
                      className={`form-input${showError('lastName') ? ' invalid' : ''}`}
                      value={customer.lastName}
                      onChange={(e) => handleCustomerChange('lastName', e.target.value)}
                      onBlur={() => handleBlur('lastName')}
                      autoComplete="family-name"
                    />
                    {showError('lastName') && (
                      <span className="field-error">{errors.lastName}</span>
                    )}
                  </div>

                  <div className="form-field form-field-full">
                    <label htmlFor="co-email" className="form-label">
                      E-Mail-Adresse<span className="required-mark">*</span>
                    </label>
                    <input
                      id="co-email"
                      type="email"
                      className={`form-input${showError('email') ? ' invalid' : ''}`}
                      value={customer.email}
                      onChange={(e) => handleCustomerChange('email', e.target.value)}
                      onBlur={() => handleBlur('email')}
                      autoComplete="email"
                    />
                    {showError('email') && <span className="field-error">{errors.email}</span>}
                  </div>

                  <div className="form-field form-field-full">
                    <label htmlFor="co-street" className="form-label">
                      Straße und Hausnummer<span className="required-mark">*</span>
                    </label>
                    <input
                      id="co-street"
                      type="text"
                      className={`form-input${showError('street') ? ' invalid' : ''}`}
                      value={customer.street}
                      onChange={(e) => handleCustomerChange('street', e.target.value)}
                      onBlur={() => handleBlur('street')}
                      autoComplete="street-address"
                    />
                    {showError('street') && <span className="field-error">{errors.street}</span>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="co-postalCode" className="form-label">
                      Postleitzahl<span className="required-mark">*</span>
                    </label>
                    <input
                      id="co-postalCode"
                      type="text"
                      className={`form-input${showError('postalCode') ? ' invalid' : ''}`}
                      value={customer.postalCode}
                      onChange={(e) => handleCustomerChange('postalCode', e.target.value)}
                      onBlur={() => handleBlur('postalCode')}
                      autoComplete="postal-code"
                    />
                    {showError('postalCode') && (
                      <span className="field-error">{errors.postalCode}</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="co-city" className="form-label">
                      Ort<span className="required-mark">*</span>
                    </label>
                    <input
                      id="co-city"
                      type="text"
                      className={`form-input${showError('city') ? ' invalid' : ''}`}
                      value={customer.city}
                      onChange={(e) => handleCustomerChange('city', e.target.value)}
                      onBlur={() => handleBlur('city')}
                      autoComplete="address-level2"
                    />
                    {showError('city') && <span className="field-error">{errors.city}</span>}
                  </div>

                  <div className="form-field form-field-full">
                    <label htmlFor="co-country" className="form-label">
                      Land<span className="required-mark">*</span>
                    </label>
                    <input
                      id="co-country"
                      type="text"
                      className={`form-input${showError('country') ? ' invalid' : ''}`}
                      value={customer.country}
                      onChange={(e) => handleCustomerChange('country', e.target.value)}
                      onBlur={() => handleBlur('country')}
                      autoComplete="country-name"
                    />
                    {showError('country') && (
                      <span className="field-error">{errors.country}</span>
                    )}
                  </div>
                </div>

                {user && (
                  <div style={{ marginTop: '18px' }}>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={saveAddress}
                        onChange={(e) => setSaveAddress(e.target.checked)}
                      />
                      <span>Diese Adresse in meinem Konto speichern</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="panel-card" style={{ marginBottom: '20px' }}>
                <h2 className="panel-title" style={{ marginBottom: '16px' }}>
                  2. Versandart<span className="required-mark">*</span>
                </h2>
                <div className="radio-group" role="radiogroup" aria-label="Versandart">
                  {shippingOptions.map((opt) => (
                    <label
                      key={opt.id}
                      className={`radio-card${shippingMethod === opt.id ? ' selected' : ''}`}
                    >
                      <span className="radio-card-left">
                        <input
                          type="radio"
                          name="shippingMethod"
                          value={opt.id}
                          checked={shippingMethod === opt.id}
                          onChange={() => {
                            setShippingMethod(opt.id);
                            handleBlur('shippingMethod');
                          }}
                        />
                        <span>{opt.name}</span>
                      </span>
                      <strong>{formatPrice(opt.price)}</strong>
                    </label>
                  ))}
                </div>
                {showError('shippingMethod') && (
                  <div className="field-error" style={{ marginTop: '8px' }}>
                    {errors.shippingMethod}
                  </div>
                )}
              </div>

              <div className="panel-card">
                <h2 className="panel-title" style={{ marginBottom: '16px' }}>
                  3. Zahlung – Kartenzahlung
                </h2>

                <div className="form-grid">
                  <div className="form-field form-field-full">
                    <label htmlFor="co-cardNumber" className="form-label">
                      Kartennummer<span className="required-mark">*</span>
                    </label>
                    <input
                      id="co-cardNumber"
                      type="text"
                      inputMode="numeric"
                      className={`form-input${showError('cardNumber') ? ' invalid' : ''}`}
                      value={card.number}
                      onChange={(e) => setCard((prev) => ({ ...prev, number: e.target.value }))}
                      onBlur={() => handleBlur('cardNumber')}
                      placeholder="1234 5678 1234 5678"
                      autoComplete="off"
                    />
                    {showError('cardNumber') && (
                      <span className="field-error">{errors.cardNumber}</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="co-cardExpiry" className="form-label">
                      Ablaufdatum (MM/YY)<span className="required-mark">*</span>
                    </label>
                    <input
                      id="co-cardExpiry"
                      type="text"
                      inputMode="numeric"
                      className={`form-input${showError('cardExpiry') ? ' invalid' : ''}`}
                      value={card.expiry}
                      onChange={(e) => setCard((prev) => ({ ...prev, expiry: e.target.value }))}
                      onBlur={() => handleBlur('cardExpiry')}
                      placeholder="12/28"
                      maxLength={5}
                      autoComplete="off"
                    />
                    {showError('cardExpiry') && (
                      <span className="field-error">{errors.cardExpiry}</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="co-cardCvc" className="form-label">
                      Sicherheitscode<span className="required-mark">*</span>
                    </label>
                    <input
                      id="co-cardCvc"
                      type="text"
                      inputMode="numeric"
                      className={`form-input${showError('cardCvc') ? ' invalid' : ''}`}
                      value={card.cvc}
                      onChange={(e) => setCard((prev) => ({ ...prev, cvc: e.target.value }))}
                      onBlur={() => handleBlur('cardCvc')}
                      placeholder="123"
                      maxLength={3}
                      autoComplete="off"
                    />
                    {showError('cardCvc') && (
                      <span className="field-error">{errors.cardCvc}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="summary-card">
                <h3>Bestellübersicht</h3>
                <div className="summary-list">
                  {enrichedItems.map((item) => (
                    <div key={item.itemId} className="summary-row" style={{ alignItems: 'flex-start' }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600 }}>
                          {item.product?.name || item.productId} × {item.quantity}
                        </div>
                        <div className="field-hint">
                          {getColorLabel(item.color)}, {formatSize(item.size)} (Einzelpreis:{' '}
                          {formatPrice(item.unitPrice)})
                        </div>
                        {item.designId && (
                          <div className="field-hint">
                            Rückenmotiv: {getDesignLabel(item.designId)}
                            {item.pocketRequest ? ` · Taschen: ${item.pocketRequest}` : ''}
                          </div>
                        )}
                      </div>
                      <strong style={{ whiteSpace: 'nowrap' }}>
                        {formatPrice(item.linePrice)}
                      </strong>
                    </div>
                  ))}

                  <div className="summary-row">
                    <span>Zwischensumme</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <div className="summary-row">
                    <span>Versandkosten</span>
                    <span>
                      {selectedShippingOption ? formatPrice(shippingCost) : 'Bitte Versandart wählen'}
                    </span>
                  </div>
                  <div className="summary-row summary-row-total">
                    <span>Gesamtpreis</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg btn-block"
                  disabled={submitting}
                >
                  {submitting ? 'Bestellung wird gesendet…' : 'Bestellung abschließen'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
