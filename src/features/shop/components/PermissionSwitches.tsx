import { PERMISSION_INFO } from "@/constants/permissions";
import type { UserPermissions } from "@/features/auth/types/auth";

interface PermissionSwitchesProps {
  value: UserPermissions;
  onChange: (next: UserPermissions) => void;
  disabled?: boolean;
}

/** Danh sách công tắc bật/tắt quyền. Dùng ở form mời thành viên và modal sửa quyền. */
export function PermissionSwitches({
  value,
  onChange,
  disabled,
}: PermissionSwitchesProps) {
  return (
    <ul className="divide-y divide-line rounded-md border border-line">
      {PERMISSION_INFO.map(({ key, label, description }) => (
        <li key={key}>
          {/* Bấm vào cả dòng cũng bật/tắt được, không chỉ cái công tắc */}
          <label className="flex cursor-pointer items-center gap-3 px-3 py-3">
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{label}</span>
              <span className="block text-xs text-fg-muted">{description}</span>
            </span>
            <span className="switch">
              <input
                type="checkbox"
                checked={value[key]}
                disabled={disabled}
                onChange={(e) =>
                  onChange({ ...value, [key]: e.target.checked })
                }
              />
              <span />
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}
