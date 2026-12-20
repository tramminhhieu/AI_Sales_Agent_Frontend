import type { UserPermissions } from "@/features/auth/types/auth";
import type { RoleType } from "@/features/auth/types/enums";
import type { StaffStatus } from "./enums";

/** 1 thành viên trong shop (owner hoặc staff). */
export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: RoleType;
  status: StaffStatus;
  /** OWNER: BE luôn trả về true hết. STAFF: theo những gì owner đã bật. */
  permissions: UserPermissions;
  joinedAt: string;
}

export interface UpdateStaffStatusRequest {
  status: StaffStatus;
}

export type UpdateStaffPermissionsRequest = UserPermissions;
