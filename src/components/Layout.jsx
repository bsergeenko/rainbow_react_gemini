import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { assetUrl } from '../api/client';
import { useApp } from '../context/AppContext';
import { SOCIAL_LINKS } from '../utils/mappings';
import { NotificationStack } from './Common';
import {
  CartIcon,
  CloseIcon,
  FacebookIcon,
  HeartIcon,
  InstagramIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
} from './Icons';
import SearchPanel from './SearchPanel';

export default function Layout() {
  const { user, cartCount } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleAboutClick = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setSearchOpen(false);
    if (location.pathname === '/') {
      const el = document.getElementById('ueber-uns');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate('/', { state: { scrollTo: 'ueber-uns' } });
    }
  };

  const handleDeinDesignClick = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setSearchOpen(false);
    navigate('/dein-design', { state: { fresh: Date.now() } });
  };

  const handleAccountClick = () => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    if (user) {
      navigate('/konto');
    } else {
      navigate('/login');
    }
  };

  const handleWishlistClick = () => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    if (user) {
      navigate('/wunschliste');
    } else {
      navigate('/login');
    }
  };

  const closeOverlays = () => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  };

  const isAboutActive = location.pathname === '/' && location.hash === '#ueber-uns';

  return (
    <div className="app-shell">
      <div className="rainbow-strip" aria-hidden="true" />
      <header className="site-header">
        <div className="container">
          <div className="header-inner">
            <Link to="/" className="brand-logo" onClick={closeOverlays} aria-label="Rainbow.design Startseite">
              <img src={assetUrl('/assets/logo.svg')} alt="Rainbow.design Logo" />
            </Link>

            <nav className="primary-nav" aria-label="Hauptnavigation">
              <NavLink to="/damen" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={closeOverlays}>
                Damen
              </NavLink>
              <NavLink to="/herren" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={closeOverlays}>
                Herren
              </NavLink>
              <NavLink to="/kinder" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={closeOverlays}>
                Kinder
              </NavLink>
              <NavLink to="/hunde" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={closeOverlays}>
                Hunde
              </NavLink>
              <a
                href="/dein-design"
                className={`nav-link${location.pathname === '/dein-design' ? ' active' : ''}`}
                onClick={handleDeinDesignClick}
              >
                Dein Design
              </a>
              <a
                href="/#ueber-uns"
                className={`nav-link${isAboutActive ? ' active' : ''}`}
                onClick={handleAboutClick}
              >
                Über uns
              </a>
              <NavLink to="/kontakt" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={closeOverlays}>
                Kontakt
              </NavLink>
            </nav>

            <div className="header-actions">
              <button
                type="button"
                className={`icon-btn${searchOpen ? ' active' : ''}`}
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSearchOpen((prev) => !prev);
                }}
                aria-label="Suche"
                aria-expanded={searchOpen}
              >
                <SearchIcon size={20} />
              </button>

              <button
                type="button"
                className={`icon-btn${
                  location.pathname === '/konto' || location.pathname === '/login' ? ' active' : ''
                }`}
                onClick={handleAccountClick}
                aria-label="Benutzerkonto"
              >
                <UserIcon size={20} />
              </button>

              <button
                type="button"
                className={`icon-btn${location.pathname === '/wunschliste' ? ' active' : ''}`}
                onClick={handleWishlistClick}
                aria-label="Wunschliste"
              >
                <HeartIcon size={20} />
              </button>

              <Link
                to="/warenkorb"
                className={`icon-btn${location.pathname === '/warenkorb' ? ' active' : ''}`}
                onClick={closeOverlays}
                aria-label={cartCount > 0 ? `Warenkorb (${cartCount} Artikel)` : 'Warenkorb'}
              >
                <CartIcon size={20} />
                {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
              </Link>

              <button
                type="button"
                className="icon-btn mobile-menu-btn"
                onClick={() => {
                  setSearchOpen(false);
                  setMobileMenuOpen((prev) => !prev);
                }}
                aria-label={mobileMenuOpen ? 'Menü schließen' : 'Menü öffnen'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
              </button>
            </div>
          </div>
        </div>

        <SearchPanel open={searchOpen} onClose={() => setSearchOpen(false)} />

        <nav
          className={`mobile-nav-drawer${mobileMenuOpen ? ' open' : ''}`}
          aria-label="Mobile Navigation"
        >
          <div className="mobile-nav-list">
            <NavLink to="/damen" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={closeOverlays}>
              Damen
            </NavLink>
            <NavLink to="/herren" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={closeOverlays}>
              Herren
            </NavLink>
            <NavLink to="/kinder" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={closeOverlays}>
              Kinder
            </NavLink>
            <NavLink to="/hunde" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={closeOverlays}>
              Hunde
            </NavLink>
            <a
              href="/dein-design"
              className={`nav-link${location.pathname === '/dein-design' ? ' active' : ''}`}
              onClick={handleDeinDesignClick}
            >
              Dein Design
            </a>
            <a
              href="/#ueber-uns"
              className="nav-link"
              onClick={handleAboutClick}
            >
              Über uns
            </a>
            <NavLink to="/kontakt" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={closeOverlays}>
              Kontakt
            </NavLink>
          </div>
        </nav>
      </header>

      <NotificationStack />

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-inner">
            <div>
              <Link to="/" className="footer-logo-wrap" onClick={closeOverlays} aria-label="Rainbow.design Startseite">
                <img src={assetUrl('/assets/logo.svg')} alt="Rainbow.design Logo" />
              </Link>
              <p style={{ margin: 0, fontSize: '0.92rem', color: 'rgba(255,255,255,0.75)' }}>
                Handgefertigte Regenmäntel mit individuellen Details.
              </p>
            </div>

            <div>
              <h2 className="footer-heading">Navigation</h2>
              <div className="footer-links">
                <Link to="/damen" onClick={closeOverlays}>Damen</Link>
                <Link to="/herren" onClick={closeOverlays}>Herren</Link>
                <Link to="/kinder" onClick={closeOverlays}>Kinder</Link>
                <Link to="/hunde" onClick={closeOverlays}>Hunde</Link>
                <a href="/dein-design" onClick={handleDeinDesignClick}>Dein Design</a>
                <a href="/#ueber-uns" onClick={handleAboutClick}>Über uns</a>
                <Link to="/kontakt" onClick={closeOverlays}>Kontakt</Link>
              </div>
            </div>

            <div>
              <h2 className="footer-heading">Folge uns</h2>
              <div className="footer-social">
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <InstagramIcon size={18} />
                  <span>Instagram</span>
                </a>
                <a
                  href={SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FacebookIcon size={18} />
                  <span>Facebook</span>
                </a>
              </div>
            </div>
          </div>

          <div className="footer-bottom">© Rainbow.design</div>
        </div>
      </footer>
    </div>
  );
}
