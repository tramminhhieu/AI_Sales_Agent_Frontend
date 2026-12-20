import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PERMISSION_INFO } from "@/constants/permissions";
import type { UserPermissions } from "@/features/auth/types/auth";
import { getApiErrorMessage } from "@/utils";
import { staffApi } from "../api/staffApi";
import type { StaffMember } from "../types/staff";
import { PermissionSwitches } from "./PermissionSwitches";

interface EditPermissionsModalProps {
  member: StaffMember;
  onClose: () => void;
  onSaved: (updated: StaffMember) => void;
}

/** Owner bật/tắt từng quyền cho 1 staff. */
export function EditPermissionsModal({
  member,
  onClose,
  onSaved,
}: EditPermissionsModalProps) {
  const [permissions, setPermissions] = useState<UserPermissions>(
    member.permissions,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isChanged = PERMISSION_INFO.some(
    ({ key }) => permissions[key] !== member.permissions[key],
  );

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
      <PermissionSwitches
        value={permissions}
        onChange={setPermissions}
        disabled={saving}
      />
      <p className="hint">
        Changes apply right away. They don't need to log in again.
      </p>
    </Modal>
  );
}
