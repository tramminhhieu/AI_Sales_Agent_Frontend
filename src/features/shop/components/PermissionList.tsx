import { Check, X } from "lucide-react";
import { PERMISSION_INFO } from "@/constants/permissions";
import { RoleType } from "@/features/auth/types/enums";
import type { UserPermissions } from "@/features/auth/types/auth";

/** Ô "Permissions" trong bảng: owner ghi "All permissions", staff liệt kê từng quyền có/không. */
interface PermissionListProps {
  role: RoleType;
  permissions: UserPermissions;
}

export function PermissionList({ role, permissions }: PermissionListProps) {
  if (role === RoleType.OWNER) {
    return <span className="text-sm text-fg-muted">All permissions</span>;
  }

  return (
    <ul className="flex flex-col gap-1">
      {PERMISSION_INFO.map(({ key, label }) => {
        const allowed = permissions[key];
        return (
          <li
            key={key}
            className={`flex items-center gap-1 text-sm ${allowed ? "text-success-text" : "text-danger-text"}`}
          >
            {allowed ? (
              <Check className="size-4 text-success-text" aria-hidden />
            ) : (
              <X className="size-4" aria-hidden />
            )}
            {label}
            <span className="sr-only">
              {allowed ? "(allowed)" : "(not allowed)"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
