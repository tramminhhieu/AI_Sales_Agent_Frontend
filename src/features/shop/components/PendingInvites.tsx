import { Mail } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Table, type Column } from "@/components/ui/Table";
import { RoleType } from "@/features/auth/types/enums";
import { formatDate, formatRelativeTime, formatShortDate } from "@/utils";
import { InviteStatus } from "../types/enums";
import type { Invite } from "../types/invite";
import { PermissionList } from "./PermissionList";

const columns: Column<Invite>[] = [
  {
    key: "email",
    header: "Email",
    render: (inv) => (
      <div className="flex items-center gap-3">
        <span className="avatar bg-surface-hover text-fg-muted">
          <Mail className="size-4" aria-hidden />
        </span>
        <span className="font-medium">{inv.email}</span>
      </div>
    ),
  },
  {
    key: "role",
    header: "Role",
    render: (inv) => (
      <Badge tone={inv.role === RoleType.OWNER ? "info" : "neutral"}>{inv.role === RoleType.OWNER ? "Co-owner" : "Staff"}</Badge>
    ),
  },
  { key: "permissions", header: "Permissions", render: (inv) => <PermissionList role={inv.role} permissions={inv.permissions} /> },
  {
    key: "status",
    header: "Status",
    // Theo index.css: đang chờ → warning, hết hạn → danger
    render: (inv) =>
      inv.status === InviteStatus.EXPIRED ? <Badge tone="danger">Expired</Badge> : <Badge tone="warning">Pending</Badge>,
  },
  {
    key: "sent",
    header: "Sent",
    className: "whitespace-nowrap",
    render: (inv) => (
      <div className="text-sm">
        <div className="text-fg-secondary" title={formatDate(inv.sentAt)}>
          {formatRelativeTime(inv.sentAt)}
        </div>
        <div className="text-xs text-fg-muted">
          {inv.status === InviteStatus.EXPIRED ? "Link expired" : `Expires ${formatShortDate(inv.expiresAt)}`}
        </div>
      </div>
    ),
  },
];

/** Bảng lời mời đang chờ. Không có lời mời nào thì không hiện gì. */
export function PendingInvites({ invites }: { invites: Invite[] }) {
  if (invites.length === 0) return null;

  return (
    <section className="card mt-6 overflow-hidden">
      <div className="card-header">
        <h3>Pending invites</h3>
        <Badge>{invites.length}</Badge>
      </div>
      <Table columns={columns} rows={invites} getRowKey={(inv) => inv.id} />
    </section>
  );
}