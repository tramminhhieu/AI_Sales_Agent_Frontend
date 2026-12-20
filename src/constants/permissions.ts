import type { UserPermissions } from "@/features/auth/types/auth";

/**
 * Tên + mô tả của từng quyền. MỘT nguồn duy nhất cho cả:
 * - trang Account settings (xem quyền của mình)
 * - trang Members (owner bật/tắt quyền cho staff)
 * BE thêm quyền mới → thêm field vào UserPermissions và 1 dòng ở đây.
 */
export const PERMISSION_INFO: {
  key: keyof UserPermissions;
  label: string;
  description: string;
}[] = [
  {
    key: "editProducts",
    label: "Edit products",
    description: "Add and edit products, categories and stock.",
  },
  {
    key: "approveOrders",
    label: "Approve orders",
    description: "Approve or reject draft orders.",
  },
];
