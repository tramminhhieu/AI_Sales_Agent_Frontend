import { Navigate, Outlet, useLocation } from "react-router";
import { Loading } from "@/components/ui/Loading";
import { useAuth } from "@/hooks/useAuth";

/** Chưa đăng nhập → về /login (nhớ trang đang muốn vào trong state.from). */
export default function PrivateRoute() {
  const { user, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) return <Loading fullScreen />;
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
