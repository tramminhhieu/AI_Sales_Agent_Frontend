export const StaffStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
} as const;
export type StaffStatus = (typeof StaffStatus)[keyof typeof StaffStatus];

/**
 * Trạng thái lời mời. BE tự chuyển PENDING → EXPIRED khi quá 7 ngày.
 * ACCEPTED/CANCELLED không hiện trong danh sách "Pending invites".
 */
export const InviteStatus = {
  PENDING: "PENDING",
  EXPIRED: "EXPIRED",
  ACCEPTED: "ACCEPTED",
  CANCELLED: "CANCELLED",
} as const;
export type InviteStatus = (typeof InviteStatus)[keyof typeof InviteStatus];
