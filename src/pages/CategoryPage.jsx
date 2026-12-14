import { useEffect, useMemo, useState } from 'react';
import { ErrorAlert, LoadingState } from '../components/Common';
import ProductCard from '../components/ProductCard';
import { useApp } from '../context/AppContext';
import { getAvailableImageColors, getCategoryLabel } from '../utils/mappings';

const KIDS_FILTERS = [
  { key: 'all', label: 'Alle' },
  { key: 'girls', label: 'Mädchen' },
  { key: 'boys', label: 'Jungen' },
];

export default function CategoryPage({ category }) {
  const { products, productsLoading, productsError, refreshProducts } = useApp();
  const [kidsFilter, setKidsFilter] = useState('all');

  useEffect(() => {
    setKidsFilter('all');
  }, [category]);

  const variantCards = useMemo(() => {
    const filtered = products.filter((p) => {
      if (p.category !== category) return false;
      if (category === 'kids' && kidsFilter !== 'all') {
        return p.subcategory === kidsFilter;
      }
      return true;
    });

    const cards = [];
    for (const product of filtered) {
      const colorsWithImages = getAvailableImageColors(product);
      for (const color of colorsWithImages) {
        cards.push({
          key: `${product.id}-${color}`,
          product,
          color,
        });
      }
    }
    return cards;
  }, [products, category, kidsFilter]);

  const title = getCategoryLabel(category);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">{title}</h1>
        </div>

        {category === 'kids' && (
          <div className="filter-bar" role="group" aria-label="Kinder-Kategorie filtern">
            {KIDS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`filter-pill${kidsFilter === f.key ? ' active' : ''}`}
                aria-pressed={kidsFilter === f.key}
                onClick={() => setKidsFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {productsLoading ? (
          <LoadingState message="Produkte werden geladen…" />
        ) : productsError ? (
          <ErrorAlert message={productsError} onRetry={refreshProducts} />
        ) : variantCards.length === 0 ? (
          <div className="empty-state">
            <p>In dieser Kategorie sind derzeit keine Produkte verfügbar.</p>
          </div>
        ) : (
          <div className="product-grid">
            {variantCards.map((card) => (
              <ProductCard key={card.key} product={card.product} color={card.color} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
