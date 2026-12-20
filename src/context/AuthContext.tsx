import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi } from "@/features/auth/api/authApi";
import type { CurrentUser, LoginRequest } from "@/features/auth/types/auth";
import { AUTH_LOGOUT_EVENT } from "@/lib/axiosClient";
import { clearTokens, getToken, setToken } from "@/utils";
import { AuthContext, type AuthContextValue } from "./AuthContextObject";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(() =>
    Boolean(getToken()),
  );

  // Mở app: nếu còn token thì hỏi BE "tôi là ai" để khôi phục phiên
  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
    authApi
      .getMe()
      .then((me) => !cancelled && setUser(me))
      .catch(() => clearTokens())
      .finally(() => !cancelled && setIsInitializing(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // axiosClient refresh token thất bại → đăng xuất ở phía FE
  useEffect(() => {
    const onForcedLogout = () => setUser(null);
    window.addEventListener(AUTH_LOGOUT_EVENT, onForcedLogout);
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, onForcedLogout);
  }, []);

  const login = useCallback(async (body: LoginRequest) => {
    const res = await authApi.login(body);
    setToken(res.accessToken, res.refreshToken);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* BE lỗi vẫn phải xoá phiên ở FE */
    } finally {
      clearTokens();
      setUser(null);
    }
  }, []);

  const updateCurrentUser = useCallback(
    (next: CurrentUser) => setUser(next),
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? null,
      shopId: user?.shopId ?? null,
      isInitializing,
      login,
      logout,
      updateCurrentUser,
    }),
    [user, isInitializing, login, logout, updateCurrentUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
