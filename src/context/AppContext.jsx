import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [designs, setDesigns] = useState({ adult: [], kids: [] });
  const [customColors, setCustomColors] = useState([]);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  const isAdmin = Boolean(user && (user.role === 'admin' || user.role === 'main_admin'));

  const refreshProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError('');
    try {
      const data = await api.getProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setProductsError(err.message || 'Produkte konnten nicht geladen werden.');
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const refreshDesigns = useCallback(async () => {
    try {
      const data = await api.getDesigns();
      if (data && typeof data === 'object') {
        setDesigns({
          adult: Array.isArray(data.adult) ? data.adult : [],
          kids: Array.isArray(data.kids) ? data.kids : [],
        });
      }
    } catch {
      // handled in pages that require designs
    }
  }, []);

  const refreshCustomColors = useCallback(async () => {
    try {
      const data = await api.getCustomColors();
      if (Array.isArray(data)) {
        setCustomColors(data);
      }
    } catch {
      // handled in configurator
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await api.getCart();
      setCart(Array.isArray(data) ? data : []);
    } catch {
      setCart([]);
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const data = await api.getWishlist();
      setWishlist(Array.isArray(data) ? data : []);
    } catch {
      setWishlist([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await api.getMe();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const me = await refreshUser();
      if (!active) return;
      await Promise.all([
        refreshProducts(),
        refreshDesigns(),
        refreshCustomColors(),
        refreshCart(),
        me && me.role === 'user' ? refreshWishlist() : Promise.resolve(),
      ]);
    })();
    return () => {
      active = false;
    };
  }, [refreshUser, refreshProducts, refreshDesigns, refreshCustomColors, refreshCart, refreshWishlist]);

  const login = useCallback(
    async (email, password) => {
      const loggedIn = await api.login({ email, password });
      const fullUser = await refreshUser();
      const activeUser = fullUser || loggedIn;
      if (activeUser && activeUser.role === 'user') {
        await Promise.all([refreshCart(), refreshWishlist()]);
      } else {
        setWishlist([]);
      }
      return activeUser;
    },
    [refreshUser, refreshCart, refreshWishlist]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setWishlist([]);
      await refreshCart();
    }
  }, [refreshCart]);

  const deleteAccount = useCallback(async () => {
    await api.deleteMe();
    setUser(null);
    setWishlist([]);
    await refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(
    async (payload) => {
      await api.addToCart(payload);
      await refreshCart();
    },
    [refreshCart]
  );

  const updateCartItemQuantity = useCallback(
    async (itemId, quantity) => {
      await api.updateCartItem(itemId, { quantity });
      await refreshCart();
    },
    [refreshCart]
  );

  const removeCartItem = useCallback(
    async (itemId) => {
      await api.removeCartItem(itemId);
      await refreshCart();
    },
    [refreshCart]
  );

  const findWishlistItem = useCallback(
    (productId, color) => {
      return wishlist.find(
        (entry) => entry.productId === productId && entry.color === color
      );
    },
    [wishlist]
  );

  const toggleWishlist = useCallback(
    async (productId, color) => {
      const existing = findWishlistItem(productId, color);
      if (existing) {
        await api.removeFromWishlist(existing.itemId);
        await refreshWishlist();
        return { action: 'removed' };
      }
      await api.addToWishlist({ productId, color });
      await refreshWishlist();
      return { action: 'added' };
    },
    [findWishlistItem, refreshWishlist]
  );

  const removeWishlistItem = useCallback(
    async (itemId) => {
      await api.removeFromWishlist(itemId);
      await refreshWishlist();
    },
    [refreshWishlist]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [cart]
  );

  const value = useMemo(
    () => ({
      user,
      setUser,
      isAdmin,
      authChecked,
      products,
      productsLoading,
      productsError,
      designs,
      customColors,
      cart,
      cartCount,
      wishlist,
      refreshUser,
      refreshProducts,
      refreshDesigns,
      refreshCustomColors,
      refreshCart,
      refreshWishlist,
      login,
      logout,
      deleteAccount,
      addToCart,
      updateCartItemQuantity,
      removeCartItem,
      findWishlistItem,
      toggleWishlist,
      removeWishlistItem,
    }),
    [
      user,
      isAdmin,
      authChecked,
      products,
      productsLoading,
      productsError,
      designs,
      customColors,
      cart,
      cartCount,
      wishlist,
      refreshUser,
      refreshProducts,
      refreshDesigns,
      refreshCustomColors,
      refreshCart,
      refreshWishlist,
      login,
      logout,
      deleteAccount,
      addToCart,
      updateCartItemQuantity,
      removeCartItem,
      findWishlistItem,
      toggleWishlist,
      removeWishlistItem,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
