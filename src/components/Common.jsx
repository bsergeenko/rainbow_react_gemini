import { useEffect } from 'react';
import { assetUrl } from '../api/client';
import { useNotification } from '../context/NotificationContext';
import {
  formatAddressLines,
  formatDateTime,
  formatPrice,
  formatSize,
  getColorLabel,
  getDesignById,
  getDesignLabel,
  getOrderStatusLabel,
  getProductUnitPrice,
  getTargetGroupSummary,
} from '../utils/mappings';
import { CloseIcon } from './Icons';

export function LoadingState({ message = 'Daten werden geladen…' }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export function ErrorAlert({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Erneut versuchen
        </button>
      )}
    </div>
  );
}

export function NotificationStack() {
  const { notifications, dismissNotification } = useNotification();
  if (notifications.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="true">
      {notifications.map((n) => (
        <div key={n.id} className={`toast toast-${n.type || 'info'}`} role="status">
          <span>{n.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => dismissNotification(n.id)}
            aria-label="Meldung schließen"
          >
            <CloseIcon size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Bestätigen',
  cancelLabel = 'Abbrechen',
  confirmVariant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape' && !loading) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="modal-dialog">
        <h3 id="confirm-modal-title">{title}</h3>
        <p>{message}</p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn-${confirmVariant}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Wird ausgeführt…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function OrderDetailsBlock({
  order,
  products = [],
  designs = { adult: [], kids: [] },
  isAdminView = false,
  assignedUser = null,
}) {
  if (!order) return null;
  const addressLines = formatAddressLines(order.customer);

  return (
    <div className="order-details-box">
      <div className="order-detail-grid">
        <div className="order-detail-section">
          <h4>Kundendaten &amp; Lieferadresse</h4>
          <p>
            <strong>
              {[order.customer.firstName, order.customer.lastName].filter(Boolean).join(' ') || '–'}
            </strong>
          </p>
          {order.customer.email && <p>{order.customer.email}</p>}
          {addressLines.map((line, idx) => (
            <p key={idx}>{line}</p>
          ))}
          {isAdminView && (
            <p style={{ marginTop: '8px' }}>
              <strong>Zuordnung:</strong>{' '}
              {assignedUser
                ? `Registrierter Benutzer (${assignedUser.firstName} ${assignedUser.lastName}, ${assignedUser.email})`
                : order.userId
                  ? `Registrierter Benutzer (ID: ${order.userId})`
                  : 'Gastbestellung'}
            </p>
          )}
        </div>

        <div className="order-detail-section">
          <h4>Versand &amp; Zahlung</h4>
          <p>
            <strong>Bestellnummer:</strong> {order.orderNumber}
          </p>
          <p>
            <strong>Bestelldatum:</strong> {formatDateTime(order.createdAt)}
          </p>
          <p>
            <strong>Status:</strong> {getOrderStatusLabel(order.status)}
          </p>
          <p>
            <strong>Versandart:</strong> {order.shippingName} ({formatPrice(order.shippingCost)})
          </p>
          <p>
            <strong>Zahlungsmethode:</strong>{' '}
            {order.paymentMethod === 'card' ? 'Kartenzahlung' : order.paymentMethod}
          </p>
        </div>
      </div>

      {order.status === 'cancelled' && !isAdminView && (
        <div className="alert alert-info" style={{ marginBottom: '16px' }}>
          <span>
            Diese Bestellung wurde storniert. Der Gesamtbetrag von{' '}
            <strong>{formatPrice(order.total)}</strong> (einschließlich Versandkosten) wird auf
            die ursprünglich verwendete Zahlungsmethode zurückerstattet.
          </span>
        </div>
      )}

      <h4 style={{ margin: '0 0 10px', fontSize: '0.96rem' }}>Bestellte Produkte</h4>
      <div className="order-items-list">
        {order.items.map((item, index) => {
          const product = products.find((p) => p.id === item.productId);
          const productName = item.productName || item.name || product?.name || item.productId;
          const designObj = item.designId ? getDesignById(designs, item.designId) : null;
          const unitPrice = Number(
            item.unitPrice ?? item.price ?? getProductUnitPrice(product, item.size)
          );
          const qty = Number(item.quantity ?? 1);
          const linePrice =
            item.totalPrice !== undefined ? Number(item.totalPrice) : unitPrice * qty;
          const isCustom = Boolean(item.designId);

          return (
            <div key={item.itemId || `${item.productId}-${index}`} className="order-line-item">
              <div>
                <strong>{productName}</strong>
                <div className="cart-item-meta" style={{ marginTop: '4px' }}>
                  <span>Farbe: {getColorLabel(item.color)}</span>
                  <span>Größe: {formatSize(item.size)}</span>
                  <span>Menge: {qty}</span>
                  <span>Einzelpreis: {formatPrice(unitPrice)}</span>
                </div>
                {isCustom && (
                  <div className="cart-design-box">
                    {designObj?.image && (
                      <img
                        src={assetUrl(designObj.image)}
                        alt={getDesignLabel(item.designId)}
                        className="cart-design-thumb"
                      />
                    )}
                    <div>
                      <div>
                        <strong>Dein Design</strong>
                      </div>
                      {product && (
                        <div>
                          <strong>Für wen?:</strong> {getTargetGroupSummary(product)}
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
              </div>
              <div style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                {formatPrice(linePrice)}
              </div>
            </div>
          );
        })}
      </div>

      <div className="summary-list" style={{ maxWidth: '340px', marginLeft: 'auto', marginBottom: 0 }}>
        <div className="summary-row">
          <span>Zwischensumme</span>
          <span>{formatPrice(order.subtotal)}</span>
        </div>
        <div className="summary-row">
          <span>Versandkosten</span>
          <span>{formatPrice(order.shippingCost)}</span>
        </div>
        <div className="summary-row summary-row-total">
          <span>Gesamtpreis</span>
          <span>{formatPrice(order.total)}</span>
        </div>
      </div>
    </div>
  );
}
