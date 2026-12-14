import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { assetUrl } from '../api/client';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_SYNONYMS,
  COLOR_LABELS,
  SUBCATEGORY_SYNONYMS,
  formatProductListPrice,
  getAvailableImageColors,
  getCategoryLabel,
  getColorLabel,
  getColorSwatch,
  getFirstProductImage,
  getSubcategoryLabel,
} from '../utils/mappings';
import { CloseIcon, SearchIcon } from './Icons';

function matchesProductSearch(products, rawQuery) {
  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return [];

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const results = [];

  for (const product of products) {
    const availableColors = getAvailableImageColors(product);
    if (availableColors.length === 0) continue;

    const nameLower = (product.name || '').toLowerCase();
    const catSynonyms = CATEGORY_SYNONYMS[product.category] || [];
    const subSynonyms = product.subcategory
      ? SUBCATEGORY_SYNONYMS[product.subcategory] || []
      : [];

    // Check which tokens match product name / category / subcategory vs colors
    const matchingColorsForProduct = [];

    for (const color of availableColors) {
      const colorLabelLower = (COLOR_LABELS[color] || color).toLowerCase();
      let allTokensMatch = true;
      let matchedColor = false;

      for (const token of tokens) {
        const matchesName = nameLower.includes(token);
        const matchesCat = catSynonyms.some((syn) => syn.includes(token));
        const matchesSub = subSynonyms.some((syn) => syn.includes(token));
        const matchesThisColor = colorLabelLower.includes(token);

        if (matchesThisColor) {
          matchedColor = true;
        }

        if (!matchesName && !matchesCat && !matchesSub && !matchesThisColor) {
          allTokensMatch = false;
          break;
        }
      }

      if (allTokensMatch) {
        matchingColorsForProduct.push({ color, matchedColor });
      }
    }

    if (matchingColorsForProduct.length === 0) continue;

    const colorSpecificMatches = matchingColorsForProduct.filter((m) => m.matchedColor);
    if (colorSpecificMatches.length > 0) {
      for (const match of colorSpecificMatches) {
        results.push({
          key: `${product.id}-${match.color}`,
          product,
          color: match.color,
          image: getFirstProductImage(product, match.color),
        });
      }
    } else {
      const defaultColor = matchingColorsForProduct[0].color;
      results.push({
        key: `${product.id}-${defaultColor}`,
        product,
        color: defaultColor,
        image: getFirstProductImage(product, defaultColor),
      });
    }
  }

  return results;
}

export default function SearchPanel({ open, onClose }) {
  const { products, productsLoading } = useApp();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const results = useMemo(() => matchesProductSearch(products, query), [products, query]);

  if (!open) return null;

  const handleSelect = (item) => {
    onClose();
    navigate(`/produkt/${encodeURIComponent(item.product.id)}?color=${encodeURIComponent(item.color)}`);
  };

  return (
    <div className="search-panel" role="search" aria-label="Produktsuche">
      <div className="container">
        <div className="search-input-box">
          <span className="search-input-icon">
            <SearchIcon size={18} />
          </span>
          <label htmlFor="global-search-input" className="sr-only">
            Produkte suchen
          </label>
          <input
            ref={inputRef}
            id="global-search-input"
            type="text"
            className="search-input-field"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nach Produkt, Kategorie oder Farbe suchen (z. B. Damen, Rot, Kinder)…"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              className="search-action-btn"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Suchtext löschen"
            >
              <CloseIcon size={16} />
            </button>
          )}
          <button
            type="button"
            className="search-action-btn"
            onClick={onClose}
            aria-label="Suche schließen"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {query.trim().length > 0 && (
          <div className="search-results-container" role="region" aria-label="Suchergebnisse">
            {productsLoading ? (
              <div className="search-empty">Produkte werden geladen…</div>
            ) : results.length === 0 ? (
              <div className="search-empty">Keine Produkte gefunden.</div>
            ) : (
              results.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className="search-result-item"
                  onClick={() => handleSelect(item)}
                >
                  <div className="search-result-thumb">
                    {item.image && (
                      <img
                        src={assetUrl(item.image)}
                        alt={`${item.product.name} in ${getColorLabel(item.color)}`}
                      />
                    )}
                  </div>
                  <div className="search-result-info">
                    <span className="search-result-name">{item.product.name}</span>
                    <span className="search-result-meta">
                      <span>
                        {getCategoryLabel(item.product.category)}
                        {item.product.subcategory
                          ? ` – ${getSubcategoryLabel(item.product.subcategory)}`
                          : ''}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <span
                          className="color-dot"
                          style={{ backgroundColor: getColorSwatch(item.color) }}
                        />
                        {getColorLabel(item.color)}
                      </span>
                    </span>
                  </div>
                  <span className="search-result-price">
                    {formatProductListPrice(item.product)}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
