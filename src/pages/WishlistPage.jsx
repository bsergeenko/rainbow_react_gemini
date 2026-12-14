import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { assetUrl } from '../api/client';
import { ErrorAlert, LoadingState } from '../components/Common';
import { HeartIcon } from '../components/Icons';
import { useApp } from '../context/AppContext';
import { useNotification } from '../context/NotificationContext';
import {
  formatProductListPrice,
  getColorLabel,
  getColorSwatch,
  getFirstProductImage,
} from '../utils/mappings';

export default function WishlistPage() {
  const { user, authChecked, wishlist, products, refreshWishlist, removeWishlistItem } = useApp();
  const { notify } = useNotification();
  const location = useLocation();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState(null);

  const fromAccount = Boolean(location.state?.fromAccount);

  const loadWishlist = async () => {
    setLoading(true);
    setError('');
    try {
      await refreshWishlist();
    } catch (err) {
      setError(err.message || 'Wunschliste konnte nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authChecked && user && user.role === 'user') {
      loadWishlist();
    } else if (authChecked) {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authChecked, user]);

  if (!authChecked) {
    return (
      <section className="page-section">
        <div className="container">
          <LoadingState message="Wird geladen…" />
        </div>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleRemove = async (itemId) => {
    setRemovingId(itemId);
    try {
      await removeWishlistItem(itemId);
      notify('Aus der Wunschliste entfernt.', 'info');
    } catch (err) {
      notify(err.message || 'Eintrag konnte nicht entfernt werden.', 'error');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <h1 className="page-title" style={{ margin: 0 }}>
            Wunschliste
          </h1>
          {fromAccount && (
            <Link to="/konto" className="btn btn-secondary">
              Zurück zum Benutzerkonto
            </Link>
          )}
        </div>

        {loading ? (
          <LoadingState message="Wunschliste wird geladen…" />
        ) : error ? (
          <ErrorAlert message={error} onRetry={loadWishlist} />
        ) : wishlist.length === 0 ? (
          <div className="empty-state">
            <p>Deine Wunschliste ist leer.</p>
            <Link to="/damen" className="btn btn-primary">
              Produkte entdecken
            </Link>
          </div>
        ) : (
          <div className="product-grid">
            {wishlist.map((entry) => {
              const product =
                entry.product || products.find((p) => p.id === entry.productId);
              if (!product) return null;
              const imgPath = getFirstProductImage(product, entry.color);
              const detailUrl = `/produkt/${encodeURIComponent(product.id)}?color=${encodeURIComponent(entry.color)}`;

              return (
                <article key={entry.itemId} className="product-card">
                  <div className="product-card-media">
                    <Link to={detailUrl} className="product-card-img-link">
                      {imgPath && (
                        <img
                          src={assetUrl(imgPath)}
                          alt={`${product.name} in ${getColorLabel(entry.color)}`}
                        />
                      )}
                    </Link>
                    <button
                      type="button"
                      className="wishlist-heart-btn saved"
                      disabled={removingId === entry.itemId}
                      onClick={() => handleRemove(entry.itemId)}
                      aria-label={`${product.name} (${getColorLabel(entry.color)}) von der Wunschliste entfernen`}
                      aria-pressed="true"
                    >
                      <HeartIcon size={18} filled />
                    </button>
                  </div>

                  <div className="product-card-body">
                    <Link to={detailUrl} className="product-card-name">
                      {product.name}
                    </Link>
                    <span className="product-card-color">
                      <span
                        className="color-dot"
                        style={{ backgroundColor: getColorSwatch(entry.color) }}
                      />
                      <span>{getColorLabel(entry.color)}</span>
                    </span>
                    <div className="product-card-price">{formatProductListPrice(product)}</div>
                    <Link to={detailUrl} className="btn btn-secondary btn-sm" style={{ marginTop: '8px' }}>
                      Größe wählen
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
