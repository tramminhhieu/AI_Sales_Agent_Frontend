export const StaffStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
} as const;
export type StaffStatus = (typeof StaffStatus)[keyof typeof StaffStatus];
