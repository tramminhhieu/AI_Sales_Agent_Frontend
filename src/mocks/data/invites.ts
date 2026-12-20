import type { Invite } from "@/features/shop/types/invite";
import { RoleType } from "@/features/auth/types/enums";
import { InviteStatus } from "@/features/shop/types/enums";

export const INVITE_VALID_DAYS = 7;
const DAY = 86_400_000;
const sent = (daysAgo: number) => {
  const at = Date.now() - daysAgo * DAY;
  return {
    sentAt: new Date(at).toISOString(),
    expiresAt: new Date(at + INVITE_VALID_DAYS * DAY).toISOString(),
  };
};

/** Lưu "trong database". Trạng thái EXPIRED do handler tính theo expiresAt, như BE thật. */
export const mockInvites: Invite[] = [
  {
    id: "i1",
    email: "newstaff@gmail.com",
    role: RoleType.STAFF,
    permissions: { editProducts: true, approveOrders: false },
    status: InviteStatus.PENDING,
    ...sent(2),
  },
  {
    id: "i2",
    email: "late@gmail.com",
    role: RoleType.STAFF,
    permissions: { editProducts: false, approveOrders: false },
    status: InviteStatus.PENDING,
    ...sent(9),
  },
  {
    id: "i3",
    email: "linh.nguyen@gmail.com",
    role: RoleType.STAFF,
    permissions: { editProducts: true, approveOrders: true },
    status: InviteStatus.PENDING,
    ...sent(0.05),
  },
  {
    id: "i4",
    email: "partner@gmail.com",
    role: RoleType.OWNER,
    permissions: { editProducts: true, approveOrders: true },
    status: InviteStatus.PENDING,
    ...sent(1),
  },
  {
    id: "i5",
    email: "duc.vo@gmail.com",
    role: RoleType.STAFF,
    permissions: { editProducts: false, approveOrders: true },
    status: InviteStatus.PENDING,
    ...sent(6),
  },
  {
    id: "i6",
    email: "old.staff@gmail.com",
    role: RoleType.STAFF,
    permissions: { editProducts: false, approveOrders: false },
    status: InviteStatus.PENDING,
    ...sent(15),
  },
];

/** Email đã thuộc shop khác → không mời được (để test lỗi). */
export const OTHER_SHOP_EMAILS = ["seller@othershop.vn"];
