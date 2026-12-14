import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { assetUrl } from '../api/client';
import { useApp } from '../context/AppContext';
import { useNotification } from '../context/NotificationContext';
import {
  formatProductListPrice,
  getColorLabel,
  getColorSwatch,
  getFirstProductImage,
} from '../utils/mappings';
import { HeartIcon } from './Icons';

export default function ProductCard({ product, color }) {
  const { user, findWishlistItem, toggleWishlist } = useApp();
  const { notify } = useNotification();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const imagePath = getFirstProductImage(product, color);
  const detailUrl = `/produkt/${encodeURIComponent(product.id)}?color=${encodeURIComponent(color)}`;
  const isSaved = Boolean(user && findWishlistItem(product.id, color));

  const handleHeartClick = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const res = await toggleWishlist(product.id, color);
      if (res.action === 'added') {
        notify('Zur Wunschliste hinzugefügt.', 'success');
      } else {
        notify('Aus der Wunschliste entfernt.', 'info');
      }
    } catch (err) {
      notify(err.message || 'Wunschliste konnte nicht aktualisiert werden.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="product-card">
      <div className="product-card-media">
        <Link to={detailUrl} className="product-card-img-link">
          {imagePath && (
            <img
              src={assetUrl(imagePath)}
              alt={`${product.name} in ${getColorLabel(color)}`}
              loading="lazy"
            />
          )}
        </Link>
        <button
          type="button"
          className={`wishlist-heart-btn${isSaved ? ' saved' : ''}`}
          onClick={handleHeartClick}
          disabled={busy}
          aria-label={
            isSaved
              ? `${product.name} (${getColorLabel(color)}) von der Wunschliste entfernen`
              : `${product.name} (${getColorLabel(color)}) zur Wunschliste hinzufügen`
          }
          aria-pressed={isSaved}
        >
          <HeartIcon size={18} filled={isSaved} />
        </button>
      </div>

      <div className="product-card-body">
        <Link to={detailUrl} className="product-card-name">
          {product.name}
        </Link>
        <span className="product-card-color">
          <span className="color-dot" style={{ backgroundColor: getColorSwatch(color) }} />
          <span>{getColorLabel(color)}</span>
        </span>
        <div className="product-card-price">{formatProductListPrice(product)}</div>
      </div>
    </article>
  );
}
