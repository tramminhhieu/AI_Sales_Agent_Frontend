import { CheckCircle2, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { RoleType } from "@/features/auth/types/enums";

/**
 * TẠM THỜI: chỉ báo đăng nhập thành công để test trang Login.
 * Sẽ thay bằng bảng sản phẩm thật (EP-02) và bọc trong DashboardLayout.
 */
export default function ProductList() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div className="card w-full max-w-100">
        <div className="card-body flex flex-col items-center gap-3 p-7 text-center">
          <CheckCircle2 className="size-5 text-success" aria-hidden />
          <h1>Login successful</h1>
          <p className="text-fg-secondary">
            Welcome, <b>{user.name}</b>
          </p>
          <div className="flex items-center gap-2">
            <Badge tone={user.role === RoleType.OWNER ? "info" : "neutral"}>
              {user.role === RoleType.OWNER ? "Owner" : "Staff"}
            </Badge>
            <span className="text-sm text-fg-muted">{user.shopName}</span>
          </div>
          <Button onClick={() => void logout()} className="mt-2">
            <LogOut className="size-4" aria-hidden />
            Log out
          </Button>
        </div>
      </div>
    </main>
  );
}