import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { getApiErrorMessage } from "@/utils";
import { staffApi } from "../api/staffApi";
import { StaffStatus } from "../types/enums";
import type { StaffMember } from "../types/staff";

interface ToggleStatusModalProps {
  member: StaffMember;
  onClose: () => void;
  onDone: (updated: StaffMember) => void;
}

/** Xác nhận trước khi tắt hoặc bật lại tài khoản. */
export function ToggleStatusModal({ member, onClose, onDone }: ToggleStatusModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const turningOff = member.status === StaffStatus.ACTIVE;

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      const updated = await staffApi.updateStatus(member.id, {
        status: turningOff ? StaffStatus.INACTIVE : StaffStatus.ACTIVE,
      });
      onDone(updated);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      title={turningOff ? `Turn off ${member.name}'s account?` : `Turn ${member.name}'s account back on?`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant={turningOff ? "danger-solid" : "primary"} loading={busy} onClick={() => void handleConfirm()}>
            {turningOff ? "Turn off" : "Turn on"}
          </Button>
        </>
      }
    >
      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}
      {turningOff ? (
        <p>
          They will be logged out right away and can't log in. Their chats, orders and history stay. You can turn
          the account back on later.
        </p>
      ) : (
        <p>They can log in again with their old password. Their role and permissions stay the same as before.</p>
      )}
    </Modal>
  );
}