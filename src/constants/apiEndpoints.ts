export const API = {
  AUTH: {
    LOGIN: "/auth/login",
    LOGOUT: "/auth/logout",
    REFRESH: "/auth/refresh",
    ME: "/auth/me",
  },
  CATALOG: {
    PRODUCTS: "/catalog/products",
    PRODUCT: (id: string) => `/catalog/products/${id}`,
    CATEGORIES: "/catalog/categories",
    CATEGORY: (id: string) => `/catalog/categories/${id}`,
  },
} as const;
