import type { RoleType } from "./enums";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserPermissions {
  editProducts: boolean;
  approveOrders: boolean;
}

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: RoleType;
  shopId: string;
  shopName: string;
  permissions: UserPermissions;
}

export interface UpdateProfileRequest {
  name: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: CurrentUser;
}
