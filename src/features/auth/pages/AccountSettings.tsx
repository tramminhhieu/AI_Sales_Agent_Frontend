import { ChangePasswordForm } from "../components/ChangePasswordForm";
import { ProfileForm } from "../components/ProfileForm";
import { RolePermissionsCard } from "../components/RolePermissionsCard";

/**
 * Trang cài đặt tài khoản của chính người đang đăng nhập.
 * Mỗi card tự lưu riêng → đổi tên không ảnh hưởng form mật khẩu và ngược lại.
 */
export default function AccountSettings() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1>Account settings</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Your personal information and password.
          </p>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <ProfileForm />
          <RolePermissionsCard />
        </div>
        <ChangePasswordForm />
      </div>
    </>
  );
}
