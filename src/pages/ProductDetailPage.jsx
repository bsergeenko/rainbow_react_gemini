import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, assetUrl } from '../api/client';
import { ErrorAlert, LoadingState } from '../components/Common';
import { HeartIcon } from '../components/Icons';
import { useApp } from '../context/AppContext';
import { useNotification } from '../context/NotificationContext';
import {
  CATEGORY_PATHS,
  formatPrice,
  formatProductListPrice,
  formatSize,
  getAvailableImageColors,
  getCategoryLabel,
  getColorLabel,
  getColorSwatch,
  getSubcategoryLabel,
} from '../utils/mappings';
import NotFoundPage from './NotFoundPage';

export default function ProductDetailPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, addToCart, findWishlistItem, toggleWishlist } = useApp();
  const { notify } = useNotification();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [sizeError, setSizeError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const data = await api.getProductById(id);
      setProduct(data);
    } catch (err) {
      if (err.status === 404) {
        setNotFound(true);
      } else {
        setError(err.message || 'Produkt konnte nicht geladen werden.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    setSelectedSize('');
    setSizeError('');
    setActiveImageIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const availableColors = useMemo(() => getAvailableImageColors(product), [product]);
  const queryColor = searchParams.get('color');

  useEffect(() => {
    if (!product || availableColors.length === 0) return;
    if (queryColor && availableColors.includes(queryColor)) {
      setSelectedColor(queryColor);
    } else {
      setSelectedColor((prev) =>
        prev && availableColors.includes(prev) ? prev : availableColors[0]
      );
    }
    setActiveImageIndex(0);
  }, [product, availableColors, queryColor]);

  const colorImages = useMemo(() => {
    if (!product || !selectedColor || !product.imagesByColor) return [];
    const list = product.imagesByColor[selectedColor];
    return Array.isArray(list) ? list : [];
  }, [product, selectedColor]);

  const displayPrice = useMemo(() => {
    if (!product) return '';
    if (product.pricesBySize) {
      if (selectedSize && product.pricesBySize[selectedSize] !== undefined) {
        return formatPrice(product.pricesBySize[selectedSize]);
      }
      return formatProductListPrice(product);
    }
    return formatPrice(product.price);
  }, [product, selectedSize]);

  if (loading) {
    return (
      <section className="page-section">
        <div className="container">
          <LoadingState message="Produkt wird geladen…" />
        </div>
      </section>
    );
  }

  if (notFound || (!error && !product)) {
    return <NotFoundPage />;
  }

  if (error) {
    return (
      <section className="page-section">
        <div className="container">
          <ErrorAlert message={error} onRetry={loadProduct} />
        </div>
      </section>
    );
  }

  const isSaved = Boolean(user && selectedColor && findWishlistItem(product.id, selectedColor));
  const categoryPath = CATEGORY_PATHS[product.category] || '/';

  const handleSelectColor = (color) => {
    setSelectedColor(color);
    setActiveImageIndex(0);
    setSearchParams({ color }, { replace: true });
  };

  const handleSelectSize = (size) => {
    setSelectedSize(size);
    setSizeError('');
  };

  const handleAddToCart = async () => {
    if (!selectedColor) {
      notify('Bitte wähle zuerst eine Farbe aus.', 'error');
      return;
    }
    if (!selectedSize) {
      setSizeError('Bitte wähle eine Größe aus.');
      return;
    }

    setSubmitting(true);
    try {
      await addToCart({
        productId: product.id,
        color: selectedColor,
        size: selectedSize,
        quantity: 1,
      });
      notify('Produkt wurde zum Warenkorb hinzugefügt.', 'success');
    } catch (err) {
      notify(err.message || 'Produkt konnte nicht zum Warenkorb hinzugefügt werden.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWishlistClick = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!selectedColor || wishlistBusy) return;
    setWishlistBusy(true);
    try {
      const res = await toggleWishlist(product.id, selectedColor);
      if (res.action === 'added') {
        notify('Zur Wunschliste hinzugefügt.', 'success');
      } else {
        notify('Aus der Wunschliste entfernt.', 'info');
      }
    } catch (err) {
      notify(err.message || 'Wunschliste konnte nicht aktualisiert werden.', 'error');
    } finally {
      setWishlistBusy(false);
    }
  };

  const mainImage = colorImages[activeImageIndex] || colorImages[0] || '';

  return (
    <section className="page-section">
      <div className="container">
        <nav className="breadcrumb" aria-label="Brotkrümelnavigation">
          <Link to="/">Startseite</Link>
          <span aria-hidden="true">/</span>
          <Link to={categoryPath}>{getCategoryLabel(product.category)}</Link>
          {product.subcategory && (
            <>
              <span aria-hidden="true">/</span>
              <span>{getSubcategoryLabel(product.subcategory)}</span>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className="product-detail-layout">
          <div>
            <div className="gallery-main">
              {mainImage && (
                <img
                  src={assetUrl(mainImage)}
                  alt={`${product.name} in ${getColorLabel(selectedColor)}`}
                />
              )}
            </div>

            {colorImages.length > 1 && (
              <div className="gallery-thumbs" role="group" aria-label="Weitere Produktbilder">
                {colorImages.map((imgPath, idx) => (
                  <button
                    key={imgPath}
                    type="button"
                    className={`gallery-thumb${idx === activeImageIndex ? ' active' : ''}`}
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`Bild ${idx + 1} anzeigen`}
                    aria-pressed={idx === activeImageIndex}
                  >
                    <img
                      src={assetUrl(imgPath)}
                      alt={`${product.name} Ansicht ${idx + 1}`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="detail-info-header">
              <h1 className="page-title" style={{ marginBottom: 0 }}>
                {product.name}
              </h1>
            </div>

            <p className="detail-price">{displayPrice}</p>
            <p className="detail-description">{product.description}</p>

            <div className="detail-group">
              <span className="detail-label">
                Farbe: <strong>{getColorLabel(selectedColor)}</strong>
              </span>
              <div className="option-grid" role="group" aria-label="Farbauswahl">
                {availableColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`option-btn${selectedColor === color ? ' selected' : ''}`}
                    aria-pressed={selectedColor === color}
                    onClick={() => handleSelectColor(color)}
                  >
                    <span
                      className="color-dot"
                      style={{ backgroundColor: getColorSwatch(color) }}
                    />
                    <span>{getColorLabel(color)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="detail-group">
              <span className="detail-label">
                Größe:{' '}
                <strong>{selectedSize ? formatSize(selectedSize) : 'Bitte wählen'}</strong>
              </span>
              <div className="option-grid" role="group" aria-label="Größenauswahl">
                {(product.sizes || []).map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={`option-btn${selectedSize === size ? ' selected' : ''}`}
                    aria-pressed={selectedSize === size}
                    onClick={() => handleSelectSize(size)}
                  >
                    {formatSize(size)}
                  </button>
                ))}
              </div>
              {sizeError && (
                <div className="field-error" style={{ marginTop: '8px' }} role="alert">
                  {sizeError}
                </div>
              )}
            </div>

            <div className="detail-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={handleAddToCart}
                disabled={submitting}
                style={{ flex: '1 1 220px' }}
              >
                {submitting ? 'Wird hinzugefügt…' : 'In den Warenkorb'}
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={handleWishlistClick}
                disabled={wishlistBusy}
                aria-pressed={isSaved}
                aria-label={
                  isSaved ? 'Von der Wunschliste entfernen' : 'Zur Wunschliste hinzufügen'
                }
                style={isSaved ? { color: 'var(--danger)', borderColor: '#f3b5b5' } : undefined}
              >
                <HeartIcon size={20} filled={isSaved} />
                <span>{isSaved ? 'Auf der Wunschliste' : 'Wunschliste'}</span>
              </button>
            </div>

            {product.customizable && (
              <div className="customizable-box">
                <p>
                  Dieses Modell kann individuell mit Farbe, Rückenmotiv und Taschenwunsch gestaltet
                  werden.
                </p>
                <button
                  type="button"
                  className="btn btn-accent"
                  onClick={() => navigate('/dein-design', { state: { fresh: Date.now() } })}
                >
                  Dein Design
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
