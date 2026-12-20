import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import type { UserPermissions } from "@/features/auth/types/auth";
import { RoleType } from "@/features/auth/types/enums";
import { getApiErrorMessage } from "@/utils";
import { inviteApi } from "../api/inviteApi";
import type { Invite } from "../types/invite";
import { PermissionSwitches } from "./PermissionSwitches";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NO_PERMISSIONS: UserPermissions = {
  editProducts: false,
  approveOrders: false,
};

const ROLE_OPTIONS = [
  {
    value: RoleType.STAFF,
    label: "Staff",
    hint: "Staff can chat with customers and see orders. Turn on extra permissions below.",
  },
  {
    value: RoleType.OWNER,
    label: "Co-owner",
    hint: "Co-owners have every permission, including managing members.",
  },
];

interface InviteMemberModalProps {
  onClose: () => void;
  onInvited: (invite: Invite) => void;
}

/**
 * Form mời thành viên. FE chỉ gửi email + role + quyền lên BE;
 * BE kiểm tra, tạo lời mời và gửi mail chứa link đặt mật khẩu.
 */
export function InviteMemberModal({
  onClose,
  onInvited,
}: InviteMemberModalProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<RoleType>(RoleType.STAFF);
  const [permissions, setPermissions] =
    useState<UserPermissions>(NO_PERMISSIONS);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const trimmed = email.trim().toLowerCase();
  const isStaff = role === RoleType.STAFF;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Kiểm tra nhanh ở FE; các lỗi cần dữ liệu (đã là thành viên, đã mời...) do BE trả về
    if (!EMAIL_PATTERN.test(trimmed))
      return setError("Please enter a valid email.");

    setSending(true);
    setError(null);
    try {
      const invite = await inviteApi.create({
        email: trimmed,
        role,
        permissions: isStaff
          ? permissions
          : { editProducts: true, approveOrders: true },
      });
      onInvited(invite);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setSending(false);
    }
  }

  return (
    <Modal
      title="Invite member"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="invite-form"
            variant={trimmed ? "primary" : "secondary"}
            disabled={!trimmed}
            loading={sending}
          >
            Send invite
          </Button>
        </>
      }
    >
      <form id="invite-form" onSubmit={handleSubmit} noValidate>
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
          placeholder="name@example.com"
          autoComplete="off"
          autoFocus
          disabled={sending}
          error={error ?? undefined}
          hint={
            error
              ? undefined
              : "We'll email them a link to set their password. The link works for 7 days."
          }
        />

        <div className="field">
          <span className="label">Role</span>
          <div className="segmented" role="radiogroup" aria-label="Role">
            {ROLE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={role === opt.value}
                className={role === opt.value ? "is-active" : ""}
                onClick={() => setRole(opt.value)}
                disabled={sending}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="hint">
            {ROLE_OPTIONS.find((o) => o.value === role)?.hint}
          </p>
        </div>

        {/* Co-owner luôn có mọi quyền → chỉ staff mới cần chọn */}
        {isStaff && (
          <div className="field mb-0">
            <span className="label">Permissions</span>
            <PermissionSwitches
              value={permissions}
              onChange={setPermissions}
              disabled={sending}
            />
            <p className="hint">
              All permissions are off by default. You can change them any time.
            </p>
          </div>
        )}
      </form>
    </Modal>
  );
}
