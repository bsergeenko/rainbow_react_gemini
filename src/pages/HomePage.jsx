import { useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { assetUrl } from '../api/client';
import { useApp } from '../context/AppContext';
import { getDesignLabel } from '../utils/mappings';

const HOME_CATEGORIES = [
  { key: 'women', title: 'Damen', path: '/damen', image: '/assets/home/women.jpg' },
  { key: 'men', title: 'Herren', path: '/herren', image: '/assets/home/men.jpg' },
  { key: 'kids', title: 'Kinder', path: '/kinder', image: '/assets/home/kids.jpg' },
  { key: 'dogs', title: 'Hunde', path: '/hunde', image: '/assets/home/dogs.jpg' },
];

const FEATURED_DESIGN_FILES = [
  { id: 'adult-design-01', image: '/assets/designs/adult/designe01.jpg' },
  { id: 'adult-design-02', image: '/assets/designs/adult/designe02.jpg' },
  { id: 'adult-design-03', image: '/assets/designs/adult/designe03.jpg' },
  { id: 'adult-design-04', image: '/assets/designs/adult/designe04.jpg' },
];

export default function HomePage() {
  const { designs } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const targetId =
      location.state?.scrollTo || (location.hash === '#ueber-uns' ? 'ueber-uns' : null);
    if (targetId) {
      const timer = setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [location.state, location.hash]);

  const featuredDesigns = useMemo(() => {
    const adultList = designs.adult || [];
    return FEATURED_DESIGN_FILES.map((fallback) => {
      const found = adultList.find((d) => d.image === fallback.image || d.id === fallback.id);
      return found || fallback;
    });
  }, [designs]);

  const handleOpenDesign = (designId) => {
    if (designId) {
      navigate(`/dein-design?design=${encodeURIComponent(designId)}`, {
        state: { fresh: Date.now() },
      });
    } else {
      navigate('/dein-design', { state: { fresh: Date.now() } });
    }
  };

  return (
    <div>
      <section className="hero-banner">
        <div className="container">
          <h1 className="hero-slogan">Rainbow Design bringt Farbe in Regentage</h1>
        </div>
      </section>

      <section className="home-section" aria-labelledby="categories-heading">
        <div className="container">
          <h2 id="categories-heading" className="section-heading">
            Kategorien
          </h2>
          <div className="category-grid">
            {HOME_CATEGORIES.map((cat) => (
              <Link key={cat.key} to={cat.path} className="category-card">
                <img src={assetUrl(cat.image)} alt={cat.title} />
                <div className="category-card-overlay">
                  <span className="category-card-title">{cat.title}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section home-section-alt" aria-labelledby="dein-design-heading">
        <div className="container">
          <h2 id="dein-design-heading" className="section-heading">
            Dein Design
          </h2>
          <div className="home-design-intro">
            <p className="home-design-lead">Dein Regenmantel, dein Design.</p>
            <p className="home-design-text">
              Finde dein Lieblingsmotiv und mach deinen Regenmantel einzigartig.
            </p>
          </div>

          <div className="home-design-grid">
            {featuredDesigns.map((design) => (
              <button
                key={design.id}
                type="button"
                className="design-preview-card"
                onClick={() => handleOpenDesign(design.id)}
              >
                <div className="design-preview-img-wrap">
                  <img
                    src={assetUrl(design.image)}
                    alt={`Rückenmotiv ${getDesignLabel(design.id)}`}
                    loading="lazy"
                  />
                </div>
                <span className="design-preview-caption">{getDesignLabel(design.id)}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => handleOpenDesign(null)}
          >
            Dein Design gestalten
          </button>
        </div>
      </section>

      <section id="ueber-uns" className="home-section" aria-labelledby="ueber-uns-heading">
        <div className="container">
          <div className="about-box">
            <h2 id="ueber-uns-heading" className="section-heading">
              Über uns
            </h2>
            <p className="about-text">
              Rainbow.design steht für handgefertigte Regenmäntel mit individuellen Details. Farben,
              Rückenmotive und liebevoll gestaltete Taschen machen jedes Stück besonders.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
