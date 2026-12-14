export const API_BASE_URL = 'http://localhost:3000';

export function assetUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, headers = {} } = options;
  const fetchOptions = {
    method,
    credentials: 'include',
    headers: { ...headers },
  };

  if (body !== undefined) {
    fetchOptions.headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, fetchOptions);
  } catch {
    throw new ApiError(
      'Verbindung zum Server fehlgeschlagen. Bitte versuche es später erneut.',
      0
    );
  }

  const contentType = response.headers.get('content-type') || '';
  let data = null;

  if (response.status !== 204) {
    const text = await response.text();
    if (text) {
      if (contentType.includes('application/json')) {
        try {
          data = JSON.parse(text);
        } catch {
          data = { message: text };
        }
      } else {
        try {
          data = JSON.parse(text);
        } catch {
          data = { message: text };
        }
      }
    }
  }

  if (!response.ok) {
    const fallback =
      response.status === 401
        ? 'Nicht angemeldet.'
        : response.status === 403
          ? 'Keine Berechtigung für diese Aktion.'
          : response.status === 404
            ? 'Die angeforderte Ressource wurde nicht gefunden.'
            : 'Ein Fehler ist aufgetreten. Bitte versuche es erneut.';
    const message = (data && (data.message || data.error)) || fallback;
    throw new ApiError(message, response.status, data);
  }

  return data;
}

export const api = {
  // Products
  getProducts: () => request('/products'),
  getProductById: (id) => request(`/products/${encodeURIComponent(id)}`),
  updateProduct: (id, payload) =>
    request(`/products/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),

  // Designs & Colors
  getCustomColors: () => request('/custom-colors'),
  getDesigns: () => request('/designs'),

  // Auth & Profile
  register: (payload) => request('/register', { method: 'POST', body: payload }),
  login: (payload) => request('/login', { method: 'POST', body: payload }),
  logout: () => request('/logout', { method: 'POST' }),
  getMe: () => request('/me'),
  updateMe: (payload) => request('/me', { method: 'PUT', body: payload }),
  updatePassword: (payload) => request('/me/password', { method: 'PUT', body: payload }),
  deleteMe: () => request('/me', { method: 'DELETE' }),

  // Wishlist
  getWishlist: () => request('/wishlist'),
  addToWishlist: (payload) => request('/wishlist', { method: 'POST', body: payload }),
  removeFromWishlist: (itemId) =>
    request(`/wishlist/${encodeURIComponent(itemId)}`, { method: 'DELETE' }),

  // Cart
  getCart: () => request('/cart'),
  addToCart: (payload) => request('/cart', { method: 'POST', body: payload }),
  updateCartItem: (itemId, payload) =>
    request(`/cart/${encodeURIComponent(itemId)}`, { method: 'PUT', body: payload }),
  removeCartItem: (itemId) =>
    request(`/cart/${encodeURIComponent(itemId)}`, { method: 'DELETE' }),

  // Shipping & Orders
  getShippingOptions: () => request('/shipping-options'),
  createOrder: (payload) => request('/orders', { method: 'POST', body: payload }),
  getOrders: () => request('/orders'),
  cancelOrder: (id) => request(`/orders/${encodeURIComponent(id)}/cancel`, { method: 'PUT' }),
  updateOrderStatus: (id, status) =>
    request(`/orders/${encodeURIComponent(id)}/status`, { method: 'PUT', body: { status } }),

  // Contact
  sendContact: (payload) => request('/contact', { method: 'POST', body: payload }),

  // Admin: Users & Admins
  getUsers: () => request('/users'),
  getAdmins: () => request('/admins'),
  createAdmin: (payload) => request('/admins', { method: 'POST', body: payload }),
  updateAdmin: (id, payload) =>
    request(`/admins/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteAdmin: (id) => request(`/admins/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
