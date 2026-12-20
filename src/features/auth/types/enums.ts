export const RoleType = {
  OWNER: "OWNER",
  STAFF: "STAFF",
} as const;
export type RoleType = (typeof RoleType)[keyof typeof RoleType];

export const UserStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];