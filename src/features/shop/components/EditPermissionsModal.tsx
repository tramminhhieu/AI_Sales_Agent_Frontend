import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PERMISSION_INFO } from "@/constants/permissions";
import type { UserPermissions } from "@/features/auth/types/auth";
import { getApiErrorMessage } from "@/utils";
import { staffApi } from "../api/staffApi";
import type { StaffMember } from "../types/staff";

interface EditPermissionsModalProps {
  member: StaffMember;
  onClose: () => void;
  onSaved: (updated: StaffMember) => void;
}

/** Owner bật/tắt từng quyền cho 1 staff. */
export function EditPermissionsModal({ member, onClose, onSaved }: EditPermissionsModalProps) {
  const [permissions, setPermissions] = useState<UserPermissions>(member.permissions);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isChanged = PERMISSION_INFO.some(({ key }) => permissions[key] !== member.permissions[key]);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      onSaved(await staffApi.updatePermissions(member.id, permissions));
    } catch (err) {
      setError(getApiErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Edit permissions"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            variant={isChanged ? "primary" : "secondary"}
            disabled={!isChanged}
            loading={saving}
            onClick={() => void handleSave()}
          >
            Save
          </Button>
        </>
      }
    >
      <p className="mb-4 text-fg-secondary">
        <b className="text-fg">{member.name}</b> · {member.email}
      </p>

      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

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
                  checked={permissions[key]}
                  disabled={saving}
                  onChange={(e) => setPermissions((p) => ({ ...p, [key]: e.target.checked }))}
                />
                <span />
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="hint">Changes apply right away. They don't need to log in again.</p>
    </Modal>
  );
}