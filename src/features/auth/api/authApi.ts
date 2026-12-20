import axiosClient from "@/lib/axiosClient";
import { API } from "@/constants/apiEndpoints";
import type { AuthResponse, CurrentUser, LoginRequest } from "../types/auth";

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
};
