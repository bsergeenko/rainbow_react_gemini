import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="page-section">
      <div className="container">
        <div className="empty-state" style={{ maxWidth: '580px', margin: '32px auto' }}>
          <h1 className="page-title" style={{ marginBottom: '12px' }}>
            404 – Seite nicht gefunden
          </h1>
          <p>
            Die angeforderte Seite oder das gesuchte Produkt existiert leider nicht.
          </p>
          <Link to="/" className="btn btn-primary">
            Zur Startseite
          </Link>
        </div>
      </div>
    </section>
  );
}
