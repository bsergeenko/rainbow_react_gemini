import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import { AppProvider, useApp } from './context/AppContext';
import { NotificationProvider } from './context/NotificationContext';
import AccountPage from './pages/AccountPage';
import AdminDashboard from './pages/AdminDashboard';
import CartPage from './pages/CartPage';
import CategoryPage from './pages/CategoryPage';
import CheckoutPage from './pages/CheckoutPage';
import ContactPage from './pages/ContactPage';
import DeinDesignPage from './pages/DeinDesignPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import ProductDetailPage from './pages/ProductDetailPage';
import RegisterPage from './pages/RegisterPage';
import WishlistPage from './pages/WishlistPage';

function ScrollToTop() {
  const { pathname, hash, state } = useLocation();
  useEffect(() => {
    if (!hash && !state?.scrollTo) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash, state]);
  return null;
}

function ShopLayoutGuard() {
  const { isAdmin, authChecked } = useApp();
  if (authChecked && isAdmin) {
    return <Navigate to="/admin" replace />;
  }
  return <Layout />;
}

export default function App() {
  return (
    <BrowserRouter>
      <NotificationProvider>
        <AppProvider>
          <ScrollToTop />
          <Routes>
            <Route path="/admin" element={<AdminDashboard />} />

            <Route element={<ShopLayoutGuard />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/damen" element={<CategoryPage category="women" />} />
              <Route path="/herren" element={<CategoryPage category="men" />} />
              <Route path="/kinder" element={<CategoryPage category="kids" />} />
              <Route path="/hunde" element={<CategoryPage category="dogs" />} />
              <Route path="/produkt/:id" element={<ProductDetailPage />} />
              <Route path="/dein-design" element={<DeinDesignPage />} />
              <Route path="/wunschliste" element={<WishlistPage />} />
              <Route path="/warenkorb" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/registrieren" element={<RegisterPage />} />
              <Route path="/konto" element={<AccountPage />} />
              <Route path="/kontakt" element={<ContactPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </AppProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
}
