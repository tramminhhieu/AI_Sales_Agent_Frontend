import type { UserPermissions } from "@/features/auth/types/auth";
import type { RoleType } from "@/features/auth/types/enums";
import type { InviteStatus } from "./enums";

/** 1 lời mời đã gửi. Token trong link mail chỉ BE và người nhận biết, FE không nhận về. */
export interface Invite {
  id: string;
  email: string;
  role: RoleType;
  permissions: UserPermissions;
  status: InviteStatus;
  sentAt: string;
  expiresAt: string;
}

export interface CreateInviteRequest {
  email: string;
  role: RoleType;
  /** Chỉ có ý nghĩa với STAFF. Mời OWNER thì BE tự bật hết. */
  permissions: UserPermissions;
}