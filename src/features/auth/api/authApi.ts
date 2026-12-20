import axiosClient from "@/lib/axiosClient";
import { API } from "@/constants/apiEndpoints";
import type { AuthResponse, CurrentUser, LoginRequest, UpdateProfileRequest, ChangePasswordRequest } from "../types/auth";

export const authApi = {
  async login(body: LoginRequest): Promise<AuthResponse> {
    const { data } = await axiosClient.post<AuthResponse>(API.AUTH.LOGIN, body);
    return data;
  },

  async logout(): Promise<void> {
    await axiosClient.post(API.AUTH.LOGOUT);
  },

  async getMe(): Promise<CurrentUser> {
    const { data } = await axiosClient.get<CurrentUser>(API.AUTH.ME);
    return data;
  },

  /** PUT /auth/me – đổi tên. Trả về user đã cập nhật. */
  async updateProfile(body: UpdateProfileRequest): Promise<CurrentUser> {
    const { data } = await axiosClient.put<CurrentUser>(API.AUTH.ME, body);
    return data;
  },

  /** PUT /auth/me/password – sai mật khẩu hiện tại → 400. */
  async changePassword(body: ChangePasswordRequest): Promise<void> {
    await axiosClient.put(API.AUTH.CHANGE_PASSWORD, body);
  },
};
