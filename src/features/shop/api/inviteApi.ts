import axiosClient from "@/lib/axiosClient";
import { API } from "@/constants/apiEndpoints";
import type { CreateInviteRequest, Invite } from "../types/invite";

/** CHỈ OWNER. Việc gửi mail chứa link do BE làm sau khi tạo lời mời. */
export const inviteApi = {
  /** GET /shop/invites – các lời mời chưa được nhận (PENDING, EXPIRED). */
  async getPending(): Promise<Invite[]> {
    const { data } = await axiosClient.get<Invite[]>(API.SHOP.INVITES);
    return data;
  },

  /**
   * POST /shop/invites → BE tạo lời mời + gửi mail.
   * Lỗi 400: email không hợp lệ · 409: đã là thành viên / đã có lời mời đang chờ / thuộc shop khác.
   */
  async create(body: CreateInviteRequest): Promise<Invite> {
    const { data } = await axiosClient.post<Invite>(API.SHOP.INVITES, body);
    return data;
  },
};
