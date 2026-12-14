import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { assetUrl } from '../api/client';
import { ErrorAlert, LoadingState } from '../components/Common';
import { useApp } from '../context/AppContext';
import { useNotification } from '../context/NotificationContext';
import {
  formatPrice,
  formatSize,
  getColorLabel,
  getColorSwatch,
  getDesignById,
  getDesignLabel,
  getProductUnitPrice,
  getTargetGroupSummary,
} from '../utils/mappings';

export default function CartPage() {
  const {
    user,
    cart,
    products,
    designs,
    refreshCart,
    updateCartItemQuantity,
    removeCartItem,
  } = useApp();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyItemId, setBusyItemId] = useState(null);

  const loadCart = async () => {
    setLoading(true);
    setError('');
    try {
      await refreshCart();
    } catch (err) {
      setError(err.message || 'Warenkorb konnte nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enrichedItems = useMemo(() => {
    return cart.map((item) => {
      const product = products.find((p) => p.id === item.productId) || null;
      const design = item.designId ? getDesignById(designs, item.designId) : null;
      const unitPrice = getProductUnitPrice(product, item.size);
      const quantity = Number(item.quantity || 1);
      const linePrice = unitPrice * quantity;

      const colorImgs =
        product && product.imagesByColor && Array.isArray(product.imagesByColor[item.color])
          ? product.imagesByColor[item.color]
          : [];
      let displayImage = '';
      if (colorImgs.length > 0) {
        displayImage = colorImgs[0];
      } else if (item.designId && design?.image) {
        displayImage = design.image;
      } else if (product && product.imagesByColor) {
        const firstList = Object.values(product.imagesByColor).find(
          (arr) => Array.isArray(arr) && arr.length > 0
        );
        if (firstList) displayImage = firstList[0];
      }

      return {
        ...item,
        product,
        design,
        unitPrice,
        quantity,
        linePrice,
        displayImage,
        isCustom: Boolean(item.designId),
      };
    });
  }, [cart, products, designs]);

  const subtotal = useMemo(
    () => enrichedItems.reduce((sum, item) => sum + item.linePrice, 0),
    [enrichedItems]
  );

  const handleQuantityChange = async (itemId, nextQuantity) => {
    if (nextQuantity < 1) return;
    setBusyItemId(itemId);
    try {
      await updateCartItemQuantity(itemId, nextQuantity);
    } catch (err) {
      notify(err.message || 'Menge konnte nicht aktualisiert werden.', 'error');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDelete = async (itemId) => {
    setBusyItemId(itemId);
    try {
      await removeCartItem(itemId);
      notify('Artikel aus dem Warenkorb entfernt.', 'info');
    } catch (err) {
      notify(err.message || 'Artikel konnte nicht entfernt werden.', 'error');
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">Warenkorb</h1>
        </div>

        {loading ? (
          <LoadingState message="Warenkorb wird geladen…" />
        ) : error ? (
          <ErrorAlert message={error} onRetry={loadCart} />
        ) : enrichedItems.length === 0 ? (
          <div className="empty-state">
            <p>Dein Warenkorb ist leer.</p>
            <Link to="/" className="btn btn-primary">
              Weiter einkaufen
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-list">
              {enrichedItems.map((item) => {
                const isBusy = busyItemId === item.itemId;
                return (
                  <article key={item.itemId} className="cart-item">
                    <div className="cart-item-img">
                      {item.displayImage && (
                        <img
                          src={assetUrl(item.displayImage)}
                          alt={item.product?.name || 'Produktbild'}
                        />
                      )}
                    </div>

                    <div className="cart-item-details">
                      <div className="cart-item-top">
                        <h2 className="cart-item-title">
                          {item.product ? (
                            <Link
                              to={`/produkt/${encodeURIComponent(item.product.id)}?color=${encodeURIComponent(item.color)}`}
                            >
                              {item.product.name}
                            </Link>
                          ) : (
                            item.productId
                          )}
                        </h2>
                        <strong style={{ whiteSpace: 'nowrap', fontSize: '1.05rem' }}>
                          {formatPrice(item.linePrice)}
                        </strong>
                      </div>

                      <div className="cart-item-meta">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          Farbe:
                          <span
                            className="color-dot"
                            style={{ backgroundColor: getColorSwatch(item.color) }}
                          />
                          {getColorLabel(item.color)}
                        </span>
                        <span>Größe: {formatSize(item.size)}</span>
                        <span>Einzelpreis: {formatPrice(item.unitPrice)}</span>
                      </div>

                      {item.isCustom && (
                        <div className="cart-design-box">
                          {item.design?.image && (
                            <img
                              src={assetUrl(item.design.image)}
                              alt={getDesignLabel(item.designId)}
                              className="cart-design-thumb"
                            />
                          )}
                          <div>
                            <div>
                              <strong>Dein Design</strong>
                            </div>
                            {item.product && (
                              <div>
                                <strong>Für wen?:</strong> {getTargetGroupSummary(item.product)}
                              </div>
                            )}
                            <div>
                              <strong>Rückenmotiv:</strong> {getDesignLabel(item.designId)}
                            </div>
                            <div>
                              <strong>Taschenwunsch:</strong>{' '}
                              {item.pocketRequest && item.pocketRequest.trim()
                                ? item.pocketRequest
                                : 'Keine Angabe'}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="cart-item-controls">
                        <div className="qty-control" aria-label="Menge ändern">
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() => handleQuantityChange(item.itemId, item.quantity - 1)}
                            disabled={isBusy || item.quantity <= 1}
                            aria-label="Menge verringern"
                          >
                            −
                          </button>
                          <span className="qty-value" aria-live="polite">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() => handleQuantityChange(item.itemId, item.quantity + 1)}
                            disabled={isBusy}
                            aria-label="Menge erhöhen"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => handleDelete(item.itemId)}
                          disabled={isBusy}
                        >
                          Löschen
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div>
              <div className="summary-card">
                <h3>Bestellübersicht</h3>
                <div className="summary-list">
                  <div className="summary-row summary-row-total">
                    <span>Zwischensumme</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                </div>
                <p className="field-hint" style={{ marginTop: 0, marginBottom: '18px' }}>
                  Versandkosten werden im nächsten Schritt im Checkout berechnet.
                </p>

                <button
                  type="button"
                  className="btn btn-primary btn-lg btn-block"
                  onClick={() => navigate('/checkout')}
                >
                  Zur Kasse
                </button>
              </div>

              {!user && (
                <div className="guest-auth-box">
                  <p>
                    Du kannst als Gast bestellen oder dich anmelden bzw. registrieren. Dein
                    Warenkorb bleibt dabei erhalten.
                  </p>
                  <div className="guest-auth-actions">
                    <Link
                      to="/login"
                      state={{ fromCart: true }}
                      className="btn btn-secondary btn-sm"
                    >
                      Anmelden
                    </Link>
                    <Link
                      to="/registrieren"
                      state={{ fromCart: true }}
                      className="btn btn-secondary btn-sm"
                    >
                      Registrieren
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
