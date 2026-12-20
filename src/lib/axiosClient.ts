import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { API } from "@/constants/apiEndpoints";
import { clearTokens, getRefreshToken, getToken, setToken } from "@/utils";

/** Event báo cho AuthProvider biết phiên đã hết (refresh thất bại). */
export const AUTH_LOGOUT_EVENT = "auth:logout";

/** Instance axios DUY NHẤT của app. */
const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api",
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// 1) Gắn Authorization header vào mọi request
axiosClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 2) Gặp 401 → thử refresh token 1 lần rồi gửi lại request cũ
type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

/** Các request không được tự refresh (tránh vòng lặp vô hạn). */
const NO_REFRESH_URLS: string[] = [API.AUTH.LOGIN, API.AUTH.REFRESH];

/** Nhiều request cùng 401 một lúc chỉ gọi refresh 1 lần, dùng chung promise. */
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error("No refresh token");
  const { data } = await axiosClient.post<{ accessToken: string }>(API.AUTH.REFRESH, {
    refreshToken,
  });
  setToken(data.accessToken);
  return data.accessToken;
}

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;
    const isRefreshable =
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !NO_REFRESH_URLS.includes(original.url ?? "");

    if (!isRefreshable) return Promise.reject(error);

    original._retry = true;
    try {
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      const newToken = await refreshPromise;
      original.headers.Authorization = `Bearer ${newToken}`;
      return axiosClient(original);
    } catch (refreshError) {
      // Refresh thất bại → xoá token và báo AuthProvider đưa về trang login
      clearTokens();
      window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
      return Promise.reject(refreshError);
    }
  },
);

export default axiosClient;