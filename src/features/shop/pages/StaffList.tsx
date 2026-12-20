import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Power,
  Search,
  SearchX,
  SlidersHorizontal,
  Users,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Loading } from "@/components/ui/Loading";
import { Table, type Column } from "@/components/ui/Table";
import { useAuth } from "@/hooks/useAuth";
import { RoleType } from "@/features/auth/types/enums";
import { formatShortDate } from "@/utils";
import { EditPermissionsModal } from "../components/EditPermissionsModal";
import { PermissionList } from "../components/PermissionList";
import { StaffStatusBadge } from "../components/StaffStatusBadge";
import { ToggleStatusModal } from "../components/ToggleStatusModal";
import { useStaffList } from "../hooks/useStaffList";
import { StaffStatus } from "../types/enums";
import type { StaffMember } from "../types/staff";
import { InviteMemberModal } from "../components/InviteMemberModal";
import { PendingInvites } from "../components/PendingInvites";
import { useInvites } from "../hooks/useInvites";

type ModalState =
  | { kind: "invite" }
  | { kind: "permissions"; member: StaffMember }
  | { kind: "status"; member: StaffMember }
  | null;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** Bỏ dấu để tìm "hoa le" vẫn ra "Hoà Lê". */
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase();

/**
 * Trang Members. CHỈ OWNER vào được (AppRouter bọc RoleRoute, BE cũng trả 403 với staff).
 * Danh sách ít người nên tìm kiếm/lọc ngay trên FE, không cần gọi lại API.
 */
export default function StaffList() {
  const { user } = useAuth();
  const { members, isLoading, error, reload, updateMember } = useStaffList();
  const { invites, reload: reloadInvites } = useInvites();
  const [modal, setModal] = useState<ModalState>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleType | "">("");
  const [statusFilter, setStatusFilter] = useState<StaffStatus | "">("");

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => {
    const q = normalize(search.trim());
    return members.filter(
      (m) =>
        (!q ||
          normalize(m.name).includes(q) ||
          m.email.toLowerCase().includes(q)) &&
        (!roleFilter || m.role === roleFilter) &&
        (!statusFilter || m.status === statusFilter),
    );
  }, [members, search, roleFilter, statusFilter]);

  const activeCount = members.filter(
    (m) => m.status === StaffStatus.ACTIVE,
  ).length;
  const hasFilter = Boolean(search || roleFilter || statusFilter);

  function done(updated: StaffMember, message: string) {
    updateMember(updated);
    setModal(null);
    setNotice(message);
  }

  const columns: Column<StaffMember>[] = [
    {
      key: "member",
      header: "Member",
      render: (m) => {
        const isMe = m.id === user?.id;
        const isOff = m.status === StaffStatus.INACTIVE;
        return (
          <div className="flex items-center gap-3">
            <span
              className={`avatar ${isOff ? "bg-surface-hover text-fg-muted" : ""}`}
            >
              {initials(m.name)}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-medium">
                <span className={isOff ? "text-fg-secondary" : ""}>
                  {m.name}
                </span>
                {isMe && <Badge tone="info">You</Badge>}
              </div>
              <div className="text-xs text-fg-muted">{m.email}</div>
            </div>
          </div>
        );
      },
    },
    {
      key: "role",
      header: "Role",
      render: (m) => (
        <Badge tone={m.role === RoleType.OWNER ? "info" : "neutral"}>
          {m.role === RoleType.OWNER ? "Owner" : "Staff"}
        </Badge>
      ),
    },
    {
      key: "permissions",
      header: "Permissions",
      render: (m) => (
        <PermissionList role={m.role} permissions={m.permissions} />
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (m) => <StaffStatusBadge status={m.status} />,
    },
    {
      key: "joined",
      header: "Joined",
      className: "whitespace-nowrap",
      render: (m) => (
        <span className="text-sm text-fg-muted">
          {formatShortDate(m.joinedAt)}
        </span>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-px whitespace-nowrap",
      render: (m) => {
        const isMe = m.id === user?.id;
        const isStaff = m.role === RoleType.STAFF;
        const isActive = m.status === StaffStatus.ACTIVE;
        return (
          <div className="flex justify-end gap-2">
            {isStaff && (
              <Button
                size="sm"
                onClick={() => setModal({ kind: "permissions", member: m })}
              >
                <SlidersHorizontal className="size-4" aria-hidden />
                Permissions
              </Button>
            )}
            {/* Quy tắc: không ai tự tắt tài khoản của chính mình → ẩn nút ở dòng "You" */}
            {!isMe &&
              (isActive ? (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setModal({ kind: "status", member: m })}
                >
                  <Power className="size-4" aria-hidden />
                  Turn off
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="success"
                  onClick={() => setModal({ kind: "status", member: m })}
                >
                  <Power className="size-4" aria-hidden />
                  Turn on
                </Button>
              ))}
          </div>
        );
      },
    },
  ];

  function renderBody() {
    if (error) {
      return (
        <div className="p-4">
          <div className="alert alert-danger mb-0" role="alert">
            <AlertCircle className="size-4 shrink-0" aria-hidden />
            <span>{error}</span>
            <Button size="sm" className="ml-auto" onClick={reload}>
              Try again
            </Button>
          </div>
        </div>
      );
    }
    if (isLoading && members.length === 0)
      return <Loading label="Loading members…" />;
    if (filtered.length === 0) {
      return hasFilter ? (
        <EmptyState
          icon={SearchX}
          title="No members match your search"
          action={
            <Button
              onClick={() => {
                setSearch("");
                setRoleFilter("");
                setStatusFilter("");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <EmptyState icon={Users} title="No members yet" />
      );
    }
    return <Table columns={columns} rows={filtered} getRowKey={(m) => m.id} />;
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Members</h1>
          <p className="mt-1 text-sm text-fg-muted">
            {members.length > 0
              ? `${members.length} members · ${activeCount} active. Owners have every permission; staff only get what you turn on.`
              : "Who can use this dashboard and what they can do."}
          </p>
        </div>
        <Button
          variant="primary"
          className="ml-auto"
          onClick={() => setModal({ kind: "invite" })}
        >
          <Plus className="size-4" aria-hidden />
          Invite member
        </Button>
      </div>

      {notice && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden />
          <span>{notice}</span>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="toolbar">
          <div className="relative min-w-56 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
              aria-hidden
            />
            <input
              className="input pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email"
              aria-label="Search members"
            />
          </div>
          <select
            className="input w-36"
            aria-label="Role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as RoleType | "")}
          >
            <option value="">All roles</option>
            <option value={RoleType.OWNER}>Owner</option>
            <option value={RoleType.STAFF}>Staff</option>
          </select>
          <select
            className="input w-36"
            aria-label="Status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as StaffStatus | "")
            }
          >
            <option value="">All status</option>
            <option value={StaffStatus.ACTIVE}>Active</option>
            <option value={StaffStatus.INACTIVE}>Turned off</option>
          </select>
        </div>
        {renderBody()}
      </div>

      <p className="mt-3 text-sm text-fg-muted">
        Accounts are never deleted, only turned off, so their chats and orders
        stay. You can't turn off your own account.
      </p>
      <PendingInvites invites={invites} />

      {modal?.kind === "invite" && (
        <InviteMemberModal
          onClose={() => setModal(null)}
          onInvited={(inv) => {
            setModal(null);
            setNotice(`Invite sent to ${inv.email}.`);
            reloadInvites();
          }}
        />
      )}

      {modal?.kind === "permissions" && (
        <EditPermissionsModal
          member={modal.member}
          onClose={() => setModal(null)}
          onSaved={(m) => done(m, `Permissions updated for ${m.name}.`)}
        />
      )}
      {modal?.kind === "status" && (
        <ToggleStatusModal
          member={modal.member}
          onClose={() => setModal(null)}
          onDone={(m) =>
            done(
              m,
              m.status === StaffStatus.ACTIVE
                ? `${m.name}'s account is back on.`
                : `${m.name}'s account is turned off.`,
            )
          }
        />
      )}
    </>
  );
}
