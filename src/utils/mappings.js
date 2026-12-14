export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/rainbow.georgiandesign?stkn=dGE4M3drcmIxYndu',
  facebook: 'https://www.facebook.com/rainbow.georgiandesign',
};

export const CATEGORY_LABELS = {
  women: 'Damen',
  men: 'Herren',
  kids: 'Kinder',
  dogs: 'Hunde',
};

export const TARGET_GROUP_LABELS = {
  women: 'Damen',
  men: 'Herren',
  kids: 'Kinder',
  dogs: 'Hund',
};

export const CATEGORY_SLUGS = {
  damen: 'women',
  herren: 'men',
  kinder: 'kids',
  hunde: 'dogs',
};

export const CATEGORY_PATHS = {
  women: '/damen',
  men: '/herren',
  kids: '/kinder',
  dogs: '/hunde',
};

export const SUBCATEGORY_LABELS = {
  girls: 'Mädchen',
  boys: 'Jungen',
};

export const COLOR_LABELS = {
  black: 'Schwarz',
  red: 'Rot',
  blue: 'Blau',
  aquablue: 'Aquablau',
  turquoise: 'Türkis',
  pink: 'Rosa',
  yellow: 'Gelb',
  plum: 'Pflaume',
  green: 'Grün',
  grey: 'Grau',
  magenta: 'Magenta',
  beige: 'Beige',
  brown: 'Braun',
  orange: 'Orange',
  silver: 'Silber',
};

export const COLOR_SWATCHES = {
  black: '#1f2328',
  red: '#c92a2a',
  blue: '#1e4db7',
  aquablue: '#29a9d6',
  turquoise: '#17a398',
  pink: '#ec6fa3',
  yellow: '#ecc01c',
  plum: '#6f2c5b',
  green: '#2b8a4e',
  grey: '#868e96',
  magenta: '#c22585',
  beige: '#d8c5a8',
  brown: '#795035',
  orange: '#e86f1c',
  silver: '#bfc5cc',
};

export const KIDS_SIZE_LABELS = {
  '2-3': '2–3 Jahre',
  '4-7': '4–7 Jahre',
  '8-12': '8–12 Jahre',
};

export const ORDER_STATUS_LABELS = {
  new: 'Bestätigt',
  processing: 'In Bearbeitung',
  shipped: 'Versendet',
  delivered: 'Zugestellt',
  cancelled: 'Storniert',
};

export const ADMIN_SETTABLE_STATUSES = ['new', 'processing', 'shipped', 'delivered'];

export const ROLE_LABELS = {
  user: 'Benutzer',
  admin: 'Administrator',
  main_admin: 'Hauptadministrator',
};

export const CATEGORY_SYNONYMS = {
  women: ['damen', 'frau', 'frauen', 'dame'],
  men: ['herren', 'mann', 'männer', 'herr'],
  kids: ['kinder', 'kind'],
  dogs: ['hunde', 'hund'],
};

export const SUBCATEGORY_SYNONYMS = {
  girls: ['mädchen'],
  boys: ['jungen', 'junge'],
};

export function getCategoryLabel(category) {
  return CATEGORY_LABELS[category] || category || '';
}

export function getSubcategoryLabel(subcategory) {
  return SUBCATEGORY_LABELS[subcategory] || subcategory || '';
}

export function getColorLabel(color) {
  return COLOR_LABELS[color] || color || '';
}

export function getColorSwatch(color) {
  return COLOR_SWATCHES[color] || '#cccccc';
}

export function formatSize(size) {
  if (!size) return '';
  return KIDS_SIZE_LABELS[size] || size;
}

export function getOrderStatusLabel(status) {
  return ORDER_STATUS_LABELS[status] || status || '';
}

export function getRoleLabel(role) {
  return ROLE_LABELS[role] || role || '';
}

export function formatPrice(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return '0,00 €';
  return `${num.toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

export function getMinKidsPrice(product) {
  if (!product || !product.pricesBySize) return 0;
  const values = Object.values(product.pricesBySize)
    .map(Number)
    .filter((v) => !Number.isNaN(v));
  if (values.length === 0) return 0;
  return Math.min(...values);
}

export function getProductUnitPrice(product, size) {
  if (!product) return 0;
  if (product.pricesBySize) {
    if (size && product.pricesBySize[size] !== undefined) {
      return Number(product.pricesBySize[size]);
    }
    return getMinKidsPrice(product);
  }
  return Number(product.price || 0);
}

export function formatProductListPrice(product) {
  if (!product) return '';
  if (product.pricesBySize) {
    return `ab ${formatPrice(getMinKidsPrice(product))}`;
  }
  return formatPrice(product.price);
}

export function getAvailableImageColors(product) {
  if (!product || !product.imagesByColor) return [];
  const imageKeys = Object.keys(product.imagesByColor).filter(
    (c) => Array.isArray(product.imagesByColor[c]) && product.imagesByColor[c].length > 0
  );
  if (!Array.isArray(product.colors) || product.colors.length === 0) {
    return imageKeys;
  }
  const ordered = product.colors.filter((c) => imageKeys.includes(c));
  const extras = imageKeys.filter((c) => !ordered.includes(c));
  return [...ordered, ...extras];
}

export function getFirstProductImage(product, color) {
  if (!product || !product.imagesByColor) return '';
  if (color && Array.isArray(product.imagesByColor[color]) && product.imagesByColor[color].length > 0) {
    return product.imagesByColor[color][0];
  }
  const available = getAvailableImageColors(product);
  if (available.length > 0) {
    return product.imagesByColor[available[0]][0];
  }
  return '';
}

export function getDesignById(designs, designId) {
  if (!designs || !designId) return null;
  const all = [...(designs.adult || []), ...(designs.kids || [])];
  return all.find((d) => d.id === designId) || null;
}

export function getDesignLabel(designId) {
  if (!designId) return '';
  const match = String(designId).match(/^(adult|kids)-design-(\d+)$/i);
  if (match) {
    const group = match[1].toLowerCase() === 'adult' ? 'Erwachsene' : 'Kinder';
    const num = match[2];
    return `Motiv ${num} (${group})`;
  }
  return designId;
}

export function getTargetGroupSummary(product) {
  if (!product) return '';
  if (product.category === 'kids') {
    const sub = getSubcategoryLabel(product.subcategory);
    return sub ? `Kinder (${sub})` : 'Kinder';
  }
  return TARGET_GROUP_LABELS[product.category] || getCategoryLabel(product.category);
}

export function formatDate(dateString) {
  if (!dateString) return '–';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return String(dateString);
  return d.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '–';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return String(dateString);
  return d.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function formatAddressLines(address) {
  if (!address || typeof address !== 'object') return [];
  const lines = [];
  const street = (address.street || '').trim();
  const postalCode = (address.postalCode || '').trim();
  const city = (address.city || '').trim();
  const country = (address.country || '').trim();

  if (street) lines.push(street);
  const cityLine = [postalCode, city].filter(Boolean).join(' ');
  if (cityLine) lines.push(cityLine);
  if (country) lines.push(country);
  return lines;
}

export function normalizeOrder(order) {
  if (!order) return null;
  const customer = order.customer || {};
  const nestedAddr = customer.address || order.address || {};
  const address = {
    street: customer.street || nestedAddr.street || '',
    postalCode: customer.postalCode || nestedAddr.postalCode || '',
    city: customer.city || nestedAddr.city || '',
    country: customer.country || nestedAddr.country || '',
  };

  const shippingMethodObj =
    typeof order.shipping === 'object' && order.shipping !== null
      ? order.shipping
      : typeof order.shippingOption === 'object' && order.shippingOption !== null
        ? order.shippingOption
        : null;

  const shippingMethodId =
    order.shippingMethod ||
    shippingMethodObj?.id ||
    (typeof order.shippingOption === 'string' ? order.shippingOption : '') ||
    (typeof order.shipping === 'string' ? order.shipping : '');

  const shippingName =
    order.shippingName ||
    shippingMethodObj?.name ||
    (shippingMethodId === 'express'
      ? 'Expressversand'
      : shippingMethodId === 'standard'
        ? 'Standardversand'
        : shippingMethodId || 'Standardversand');

  const shippingCost = Number(
    order.shippingCost ?? order.shippingPrice ?? shippingMethodObj?.price ?? 0
  );

  const items = Array.isArray(order.items) ? order.items : [];
  const computedSubtotal = items.reduce((sum, item) => {
    const unit = Number(item.unitPrice ?? item.price ?? 0);
    const qty = Number(item.quantity ?? 1);
    const line = item.totalPrice !== undefined ? Number(item.totalPrice) : unit * qty;
    return sum + line;
  }, 0);

  const subtotal = Number(order.subtotal ?? order.itemsTotal ?? computedSubtotal);
  const total = Number(order.total ?? order.totalPrice ?? subtotal + shippingCost);

  return {
    raw: order,
    id: order.id || order.orderId || order.orderNumber,
    orderNumber: order.orderNumber || order.id || order.orderId,
    createdAt: order.createdAt || order.date || order.orderDate || '',
    status: order.status || 'new',
    userId: order.userId || null,
    customer: {
      firstName: customer.firstName || '',
      lastName: customer.lastName || '',
      email: customer.email || '',
      ...address,
    },
    shippingMethodId,
    shippingName,
    shippingCost,
    paymentMethod: order.paymentMethod || 'card',
    subtotal,
    total,
    items,
  };
}
