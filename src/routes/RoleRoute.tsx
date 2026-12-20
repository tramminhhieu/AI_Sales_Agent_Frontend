import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import type { RoleType } from "@/features/auth/types/enums";

interface RoleRouteProps {
  allowedRoles: RoleType[];
}

/** Dùng bên trong PrivateRoute. Sai role → /conversations. */
export default function RoleRoute({ allowedRoles }: RoleRouteProps) {
  const { role } = useAuth();
  if (!role || !allowedRoles.includes(role))
    return <Navigate to="/conversations" replace />;
  return <Outlet />;
}
