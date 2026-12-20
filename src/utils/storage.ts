/**
 * Bọc localStorage cho token. Mọi chỗ khác KHÔNG đọc/ghi localStorage trực tiếp.
 * try/catch vì localStorage có thể bị chặn (chế độ riêng tư, iframe...).
 */
const ACCESS_TOKEN_KEY = "asca_access_token";
const REFRESH_TOKEN_KEY = "asca_refresh_token";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* bỏ qua: không lưu được thì người dùng sẽ phải login lại */
  }
}

function remove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* bỏ qua */
  }
}

export const getToken = (): string | null => read(ACCESS_TOKEN_KEY);
export const getRefreshToken = (): string | null => read(REFRESH_TOKEN_KEY);

export function setToken(accessToken: string, refreshToken?: string): void {
  write(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) write(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearTokens(): void {
  remove(ACCESS_TOKEN_KEY);
  remove(REFRESH_TOKEN_KEY);
}