import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { api, assetUrl } from '../api/client';
import { ErrorAlert, LoadingState } from '../components/Common';
import { useApp } from '../context/AppContext';
import { useNotification } from '../context/NotificationContext';
import {
  formatPrice,
  formatProductListPrice,
  formatSize,
  getColorLabel,
  getColorSwatch,
  getDesignById,
  getDesignLabel,
  getSubcategoryLabel,
} from '../utils/mappings';

const MOTIF_FILTERS = [
  { key: 'all', label: 'Alle' },
  { key: 'adult', label: 'Erwachsene' },
  { key: 'kids', label: 'Kinder' },
];

const TARGET_GROUPS = [
  { key: 'women', label: 'Damen' },
  { key: 'men', label: 'Herren' },
  { key: 'kids', label: 'Kinder' },
  { key: 'dogs', label: 'Hund' },
];

const KIDS_SUBGROUPS = [
  { key: 'girls', label: 'Mädchen' },
  { key: 'boys', label: 'Jungen' },
];

export default function DeinDesignPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { addToCart } = useApp();
  const { notify } = useNotification();

  const [products, setProducts] = useState([]);
  const [designs, setDesigns] = useState({ adult: [], kids: [] });
  const [customColors, setCustomColors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [motifFilter, setMotifFilter] = useState('all');
  const [selectedDesignId, setSelectedDesignId] = useState('');
  const [choosingMotif, setChoosingMotif] = useState(true);

  const [targetGroup, setTargetGroup] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [pocketRequest, setPocketRequest] = useState('');
  const [previewIdx, setPreviewIdx] = useState(0);

  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prodData, designData, colorData] = await Promise.all([
        api.getProducts(),
        api.getDesigns(),
        api.getCustomColors(),
      ]);
      setProducts(Array.isArray(prodData) ? prodData : []);
      setDesigns({
        adult: Array.isArray(designData?.adult) ? designData.adult : [],
        kids: Array.isArray(designData?.kids) ? designData.kids : [],
      });
      setCustomColors(Array.isArray(colorData) ? colorData : []);
    } catch (err) {
      setError(err.message || 'Konfiguratordaten konnten nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const initialDesignParam = searchParams.get('design') || '';
  const freshToken = location.state?.fresh || location.key;

  // Reset full configurator state on every fresh entry (Req 6.12)
  useEffect(() => {
    setMotifFilter('all');
    setTargetGroup('');
    setSubcategory('');
    setSelectedColor('');
    setSelectedSize('');
    setPocketRequest('');
    setPreviewIdx(0);
    setSubmitAttempted(false);

    if (initialDesignParam) {
      setSelectedDesignId(initialDesignParam);
      setChoosingMotif(false);
    } else {
      setSelectedDesignId('');
      setChoosingMotif(true);
    }
  }, [freshToken, initialDesignParam]);

  const allMotifs = useMemo(() => {
    if (motifFilter === 'adult') return designs.adult;
    if (motifFilter === 'kids') return designs.kids;
    return [...designs.adult, ...designs.kids];
  }, [designs, motifFilter]);

  const selectedDesign = useMemo(
    () => getDesignById(designs, selectedDesignId),
    [designs, selectedDesignId]
  );

  // If URL had invalid designId after loading, show catalog
  useEffect(() => {
    if (!loading && selectedDesignId && !selectedDesign) {
      setSelectedDesignId('');
      setChoosingMotif(true);
    }
  }, [loading, selectedDesignId, selectedDesign]);

  const activeProduct = useMemo(() => {
    if (!targetGroup) return null;
    const customizable = products.filter((p) => p.customizable === true);
    if (targetGroup === 'kids') {
      if (!subcategory) return null;
      return (
        customizable.find((p) => p.category === 'kids' && p.subcategory === subcategory) || null
      );
    }
    return customizable.find((p) => p.category === targetGroup) || null;
  }, [products, targetGroup, subcategory]);

  const previewImages = useMemo(() => {
    if (!activeProduct || !selectedColor || !activeProduct.imagesByColor) return [];
    const list = activeProduct.imagesByColor[selectedColor];
    return Array.isArray(list) ? list : [];
  }, [activeProduct, selectedColor]);

  useEffect(() => {
    setPreviewIdx(0);
  }, [activeProduct, selectedColor]);

  const displayPrice = useMemo(() => {
    if (!activeProduct) return '–';
    if (activeProduct.pricesBySize) {
      if (selectedSize && activeProduct.pricesBySize[selectedSize] !== undefined) {
        return formatPrice(activeProduct.pricesBySize[selectedSize]);
      }
      return formatProductListPrice(activeProduct);
    }
    return formatPrice(activeProduct.price);
  }, [activeProduct, selectedSize]);

  const handleSelectMotif = (designId) => {
    setSelectedDesignId(designId);
    setChoosingMotif(false);
  };

  const handleSelectTargetGroup = (group) => {
    setTargetGroup(group);
    if (group !== 'kids') {
      setSubcategory('');
    }
    setSelectedSize('');
  };

  const handleSelectSubcategory = (sub) => {
    setSubcategory(sub);
    setSelectedSize('');
  };

  const validationErrors = useMemo(() => {
    const errs = {};
    if (!selectedDesignId) errs.design = 'Bitte wähle ein Rückenmotiv aus.';
    if (!targetGroup) errs.targetGroup = 'Bitte wähle aus, für wen der Mantel gedacht ist.';
    if (targetGroup === 'kids' && !subcategory) {
      errs.subcategory = 'Bitte wähle Mädchen oder Jungen aus.';
    }
    if (!selectedColor) errs.color = 'Bitte wähle eine Mantelfarbe aus.';
    if (!selectedSize) errs.size = 'Bitte wähle eine Größe aus.';
    return errs;
  }, [selectedDesignId, targetGroup, subcategory, selectedColor, selectedSize]);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    setSubmitAttempted(true);

    if (Object.keys(validationErrors).length > 0 || !activeProduct) {
      return;
    }

    setSubmitting(true);
    try {
      await addToCart({
        productId: activeProduct.id,
        color: selectedColor,
        size: selectedSize,
        designId: selectedDesignId,
        pocketRequest: pocketRequest.trim(),
        quantity: 1,
      });
      notify('Dein gestalteter Regenmantel wurde zum Warenkorb hinzugefügt.', 'success');
    } catch (err) {
      notify(err.message || 'Konfiguration konnte nicht hinzugefügt werden.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <section className="page-section">
        <div className="container">
          <LoadingState message="Konfigurator wird geladen…" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="page-section">
        <div className="container">
          <ErrorAlert message={error} onRetry={loadData} />
        </div>
      </section>
    );
  }

  const targetGroupLabel = TARGET_GROUPS.find((t) => t.key === targetGroup)?.label || '–';

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">Dein Design</h1>
          {choosingMotif ? (
            <p className="page-subtitle">
              Wähle zuerst dein gewünschtes Rückenmotiv aus. Anschließend konfigurierst du deinen
              Regenmantel für Damen, Herren, Kinder oder Hund.
            </p>
          ) : (
            <p className="page-subtitle">
              Konfiguriere deinen individuellen Regenmantel mit deinem gewählten Rückenmotiv.
            </p>
          )}
        </div>

        {choosingMotif ? (
          <div>
            <div className="filter-bar" role="group" aria-label="Motivkatalog filtern">
              {MOTIF_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`filter-pill${motifFilter === f.key ? ' active' : ''}`}
                  aria-pressed={motifFilter === f.key}
                  onClick={() => setMotifFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
              {selectedDesign && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => setChoosingMotif(false)}
                >
                  Zurück zur Konfiguration
                </button>
              )}
            </div>

            <div className="design-catalog-grid">
              {allMotifs.map((design) => {
                const isSelected = design.id === selectedDesignId;
                return (
                  <button
                    key={design.id}
                    type="button"
                    className={`design-card${isSelected ? ' selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectMotif(design.id)}
                  >
                    <div className="design-card-img">
                      <img
                        src={assetUrl(design.image)}
                        alt={getDesignLabel(design.id)}
                        loading="lazy"
                      />
                    </div>
                    <span className="design-card-label">{getDesignLabel(design.id)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <form onSubmit={handleAddToCart} noValidate className="configurator-layout">
            <div>
              {selectedDesign && (
                <div className="selected-motif-highlight">
                  <div className="selected-motif-header">
                    <h2 className="selected-motif-title">
                      Ausgewähltes Rückenmotiv: {getDesignLabel(selectedDesign.id)}
                    </h2>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setChoosingMotif(true)}
                    >
                      Motiv ändern
                    </button>
                  </div>
                  <div className="selected-motif-large">
                    <img
                      src={assetUrl(selectedDesign.image)}
                      alt={getDesignLabel(selectedDesign.id)}
                    />
                  </div>
                </div>
              )}

              <div className="coat-preview-box">
                <h2 className="config-step-title">Mantelvorschau</h2>
                {!activeProduct || !selectedColor ? (
                  <div className="info-note">
                    Wähle „Für wen?“{targetGroup === 'kids' ? ' (inkl. Mädchen oder Jungen)' : ''}{' '}
                    und eine Mantelfarbe aus, um die Vorschau anzuzeigen.
                  </div>
                ) : previewImages.length > 0 ? (
                  <div>
                    <div className="coat-preview-img">
                      <img
                        src={assetUrl(previewImages[previewIdx] || previewImages[0])}
                        alt={`${activeProduct.name} in ${getColorLabel(selectedColor)}`}
                      />
                    </div>
                    {previewImages.length > 1 && (
                      <div className="gallery-thumbs">
                        {previewImages.map((img, i) => (
                          <button
                            key={img}
                            type="button"
                            className={`gallery-thumb${i === previewIdx ? ' active' : ''}`}
                            onClick={() => setPreviewIdx(i)}
                            aria-label={`Vorschau ${i + 1}`}
                          >
                            <img src={assetUrl(img)} alt={`Vorschau ${i + 1}`} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="info-note">
                    Für diese Farbe ist kein Vorschaubild vorhanden. Der Mantel kann trotzdem in
                    dieser Farbe bestellt werden.
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="config-step">
                <h2 className="config-step-title">1. Für wen?</h2>
                <div className="option-grid" role="group" aria-label="Für wen?">
                  {TARGET_GROUPS.map((tg) => (
                    <button
                      key={tg.key}
                      type="button"
                      className={`option-btn${targetGroup === tg.key ? ' selected' : ''}`}
                      aria-pressed={targetGroup === tg.key}
                      onClick={() => handleSelectTargetGroup(tg.key)}
                    >
                      {tg.label}
                    </button>
                  ))}
                </div>
                {submitAttempted && validationErrors.targetGroup && (
                  <div className="field-error" style={{ marginTop: '8px' }} role="alert">
                    {validationErrors.targetGroup}
                  </div>
                )}

                {targetGroup === 'kids' && (
                  <div style={{ marginTop: '16px' }}>
                    <span className="detail-label">Unterkategorie</span>
                    <div className="option-grid" role="group" aria-label="Kinder-Unterkategorie">
                      {KIDS_SUBGROUPS.map((sg) => (
                        <button
                          key={sg.key}
                          type="button"
                          className={`option-btn${subcategory === sg.key ? ' selected' : ''}`}
                          aria-pressed={subcategory === sg.key}
                          onClick={() => handleSelectSubcategory(sg.key)}
                        >
                          {sg.label}
                        </button>
                      ))}
                    </div>
                    {submitAttempted && validationErrors.subcategory && (
                      <div className="field-error" style={{ marginTop: '8px' }} role="alert">
                        {validationErrors.subcategory}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="config-step">
                <h2 className="config-step-title">2. Mantelfarbe</h2>
                <div className="option-grid" role="group" aria-label="Mantelfarbe">
                  {customColors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`option-btn${selectedColor === color ? ' selected' : ''}`}
                      aria-pressed={selectedColor === color}
                      onClick={() => setSelectedColor(color)}
                    >
                      <span
                        className="color-dot"
                        style={{ backgroundColor: getColorSwatch(color) }}
                      />
                      <span>{getColorLabel(color)}</span>
                    </button>
                  ))}
                </div>
                {submitAttempted && validationErrors.color && (
                  <div className="field-error" style={{ marginTop: '8px' }} role="alert">
                    {validationErrors.color}
                  </div>
                )}
              </div>

              <div className="config-step">
                <h2 className="config-step-title">3. Größe</h2>
                {!activeProduct ? (
                  <p className="field-hint" style={{ margin: 0 }}>
                    Bitte wähle zuerst unter „Für wen?“ die Zielgruppe aus, um die verfügbaren
                    Größen zu sehen.
                  </p>
                ) : (
                  <div className="option-grid" role="group" aria-label="Größenauswahl">
                    {(activeProduct.sizes || []).map((size) => (
                      <button
                        key={size}
                        type="button"
                        className={`option-btn${selectedSize === size ? ' selected' : ''}`}
                        aria-pressed={selectedSize === size}
                        onClick={() => setSelectedSize(size)}
                      >
                        {formatSize(size)}
                      </button>
                    ))}
                  </div>
                )}
                {submitAttempted && validationErrors.size && (
                  <div className="field-error" style={{ marginTop: '8px' }} role="alert">
                    {validationErrors.size}
                  </div>
                )}
              </div>

              <div className="config-step">
                <h2 className="config-step-title">4. Taschendesign (optional)</h2>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label htmlFor="pocket-request-input" className="form-label">
                    Taschenwunsch
                  </label>
                  <textarea
                    id="pocket-request-input"
                    className="form-textarea"
                    value={pocketRequest}
                    onChange={(e) => setPocketRequest(e.target.value)}
                    placeholder="Optionaler Wunsch zum Design der Taschen…"
                    rows={3}
                  />
                  <span className="field-hint">
                    Die Taschen werden von der Designerin passend zu Mantelfarbe und Rückenmotiv
                    gestaltet.
                  </span>
                </div>
              </div>

              <div className="summary-card">
                <h3>Zusammenfassung</h3>
                <div className="summary-list">
                  <div className="summary-row">
                    <span>Für wen?</span>
                    <strong>{targetGroupLabel}</strong>
                  </div>
                  {targetGroup === 'kids' && (
                    <div className="summary-row">
                      <span>Unterkategorie</span>
                      <strong>{subcategory ? getSubcategoryLabel(subcategory) : '–'}</strong>
                    </div>
                  )}
                  <div className="summary-row">
                    <span>Farbe</span>
                    <strong>{selectedColor ? getColorLabel(selectedColor) : '–'}</strong>
                  </div>
                  <div className="summary-row">
                    <span>Größe</span>
                    <strong>{selectedSize ? formatSize(selectedSize) : '–'}</strong>
                  </div>
                  <div className="summary-row">
                    <span>Rückenmotiv</span>
                    <strong>{selectedDesign ? getDesignLabel(selectedDesign.id) : '–'}</strong>
                  </div>
                  <div className="summary-row">
                    <span>Taschenwunsch</span>
                    <strong>{pocketRequest.trim() ? pocketRequest.trim() : 'Keine Angabe'}</strong>
                  </div>
                  <div className="summary-row summary-row-total">
                    <span>Preis</span>
                    <span>{displayPrice}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg btn-block"
                  disabled={submitting}
                >
                  {submitting ? 'Wird hinzugefügt…' : 'In den Warenkorb'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
