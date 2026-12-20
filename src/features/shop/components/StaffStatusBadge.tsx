import { Badge } from "@/components/ui/Badge";
import { StaffStatus } from "../types/enums";

/** Active: xanh lá · Turned off: xám (theo bảng "TRẠNG THÁI → BADGE" trong index.css). */
export function StaffStatusBadge({ status }: { status: StaffStatus }) {
  return status === StaffStatus.ACTIVE ? (
    <Badge tone="success" dot>
      Active
    </Badge>
  ) : (
    <Badge dot>Turned off</Badge>
  );
}