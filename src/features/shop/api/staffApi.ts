import axiosClient from "@/lib/axiosClient";
import { API } from "@/constants/apiEndpoints";
import type { StaffMember, UpdateStaffPermissionsRequest, UpdateStaffStatusRequest } from "../types/staff";

/** Toàn bộ API ở đây CHỈ OWNER gọi được — BE trả 403 với STAFF. */
export const staffApi = {
  /** GET /shop/staff */
  async getAll(): Promise<StaffMember[]> {
    const { data } = await axiosClient.get<StaffMember[]>(API.SHOP.STAFF);
    return data;
  },

  /** PUT /shop/staff/{id}/status – tắt/bật tài khoản. Tự tắt chính mình → 400. */
  async updateStatus(id: string, body: UpdateStaffStatusRequest): Promise<StaffMember> {
    const { data } = await axiosClient.put<StaffMember>(API.SHOP.STAFF_STATUS(id), body);
    return data;
  },

  /** PUT /shop/staff/{id}/permissions – chỉ áp dụng cho STAFF. */
  async updatePermissions(id: string, body: UpdateStaffPermissionsRequest): Promise<StaffMember> {
    const { data } = await axiosClient.put<StaffMember>(API.SHOP.STAFF_PERMISSIONS(id), body);
    return data;
  },
};