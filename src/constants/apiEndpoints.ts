export const API = {
  AUTH: {
    LOGIN: "/auth/login",
    LOGOUT: "/auth/logout",
    REFRESH: "/auth/refresh",
    ME: "/auth/me",
    CHANGE_PASSWORD: "/auth/me/password",
  },
  CATALOG: {
    PRODUCTS: "/catalog/products",
    PRODUCT: (id: string) => `/catalog/products/${id}`,
    PRODUCT_STATUS: (id: string) => `/catalog/products/${id}/status`,
    CATEGORIES: "/catalog/categories",
    CATEGORY: (id: string) => `/catalog/categories/${id}`,
  },
  INVENTORY: {
    LEVELS: "/inventory/levels",
    COUNTS: "/inventory/counts",
    MOVEMENTS: "/inventory/movements",
    SLIPS: "/inventory/slips",
  },
  SHOP: {
    STAFF: "/shop/staff",
    STAFF_STATUS: (id: string) => `/shop/staff/${id}/status`,
    STAFF_PERMISSIONS: (id: string) => `/shop/staff/${id}/permissions`,
    INVITES: "/shop/invites",
  },
} as const;
