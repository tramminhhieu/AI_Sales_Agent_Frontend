import type { RoleType } from "./enums";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: RoleType;
  shopId: string;
  shopName: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: CurrentUser;
}
