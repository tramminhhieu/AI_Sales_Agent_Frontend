import { Check, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/hooks/useAuth";
import type { UserPermissions } from "../types/auth";
import { RoleType } from "../types/enums";

/** Danh sách quyền hiển thị. Thêm quyền mới ở BE → thêm 1 dòng ở đây. */
const PERMISSIONS: { key: keyof UserPermissions; label: string; description: string }[] = [
  { key: "editProducts", label: "Edit products", description: "Add and edit products, categories and stock." },
  { key: "approveOrders", label: "Approve orders", description: "Approve or reject draft orders." },
];

/** Card "Role & permissions": chỉ để xem, không sửa ở đây. */
export function RolePermissionsCard() {
  const { user } = useAuth();
  if (!user) return null;

  const isOwner = user.role === RoleType.OWNER;

  return (
    <section className="card">
      <div className="card-header">
        <h3>Role &amp; permissions</h3>
        <span className="ml-auto">
          <Badge tone={isOwner ? "info" : "neutral"}>{isOwner ? "Owner" : "Staff"}</Badge>
        </span>
      </div>
      <div className="card-body">
        <p className="mb-3 text-sm text-fg-secondary">
          {isOwner
            ? "As an owner, you have every permission and can manage members."
            : "Your permissions are set by the shop owner. Ask them if you need more access."}
        </p>

        <ul className="divide-y divide-line rounded-md border border-line">
          {PERMISSIONS.map(({ key, label, description }) => {
            const allowed = user.permissions[key];
            return (
              <li key={key} className="flex items-center gap-3 px-3 py-2.5">
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full ${
                    allowed ? "bg-success-bg text-success-text" : "bg-surface-hover text-fg-muted"
                  }`}
                  aria-hidden
                >
                  {allowed ? <Check className="size-4" /> : <X className="size-4" />}
                </span>
                <div className="min-w-0">
                  <div className={`font-medium ${allowed ? "" : "text-fg-secondary"}`}>{label}</div>
                  <div className="text-xs text-fg-muted">{description}</div>
                </div>
                <span className="sr-only">{allowed ? "Allowed" : "Not allowed"}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}