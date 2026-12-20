import type { CurrentUser } from "@/features/auth/types/auth";
import { RoleType, UserStatus } from "@/features/auth/types/enums";

/** User giả lập. Mật khẩu chỉ có ở mock, BE thật không bao giờ trả về. */
export interface MockUser extends CurrentUser {
  password: string;
  status: UserStatus;
  joinedAt: string;
}

/** Mật khẩu chung cho mọi tài khoản mock. */
export const MOCK_PASSWORD = "123456";

const SHOP = { shopId: "shop_1", shopName: "Gia Dụng An Phát" };
const daysAgo = (n: number) =>
  new Date(Date.now() - n * 86_400_000).toISOString();

export const mockUsers: MockUser[] = [
  // Chủ shop – có mọi quyền
  {
    id: "u1",
    name: "Admin",
    email: "admin@gmail.com",
    role: RoleType.OWNER,
    status: UserStatus.ACTIVE,
    password: MOCK_PASSWORD,
    permissions: { editProducts: true, approveOrders: true },
    joinedAt: daysAgo(120),
    ...SHOP,
  },
  // Nhân viên bình thường – owner CHƯA bật quyền sửa sản phẩm → chỉ xem.
  // Đổi editProducts thành true để test trường hợp staff được uỷ quyền.
  {
    id: "u2",
    name: "Staff",
    email: "staff@gmail.com",
    role: RoleType.STAFF,
    status: UserStatus.ACTIVE,
    password: MOCK_PASSWORD,
    permissions: { editProducts: false, approveOrders: true },
    joinedAt: daysAgo(45),
    ...SHOP,
  },
  // Nhân viên đã bị tắt – luôn báo "Email or password is incorrect."
  {
    id: "u3",
    name: "Inactive Staff",
    email: "inactive@gmail.com",
    role: RoleType.STAFF,
    status: UserStatus.INACTIVE,
    password: MOCK_PASSWORD,
    permissions: { editProducts: false, approveOrders: false },
    joinedAt: daysAgo(30),
    ...SHOP,
  },
  // ---- Thêm cho trang Members đủ đa dạng (vẫn đăng nhập được với 123456) ----
  {
    id: "u4",
    name: "Minh Tran",
    email: "coowner@gmail.com",
    role: RoleType.OWNER,
    status: UserStatus.ACTIVE,
    password: MOCK_PASSWORD,
    permissions: { editProducts: true, approveOrders: true },
    joinedAt: daysAgo(90),
    ...SHOP,
  },
  {
    id: "u5",
    name: "Hoa Le",
    email: "hoa.le@gmail.com",
    role: RoleType.STAFF,
    status: UserStatus.ACTIVE,
    password: MOCK_PASSWORD,
    permissions: { editProducts: true, approveOrders: true },
    joinedAt: daysAgo(30),
    ...SHOP,
  },
  {
    id: "u6",
    name: "Tuan Pham",
    email: "tuan.pham@gmail.com",
    role: RoleType.STAFF,
    status: UserStatus.ACTIVE,
    password: MOCK_PASSWORD,
    permissions: { editProducts: false, approveOrders: false },
    joinedAt: daysAgo(7),
    ...SHOP,
  },
];

/** Bỏ password/status trước khi trả về FE — giống BE thật. */
export function toCurrentUser(u: MockUser): CurrentUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    shopId: u.shopId,
    shopName: u.shopName,
    permissions: u.permissions,
  };
}
