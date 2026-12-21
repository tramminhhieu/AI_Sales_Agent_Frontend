import axiosClient from "@/lib/axiosClient";
import { API } from "@/constants/apiEndpoints";
import type { StockCountRequest, StockLevelPage, StockLevelQuery, StockMovement } from "../types/inventory";

export const inventoryApi = {
  /** GET /inventory/levels?q=&stockLevel=&page=0&size=20 – chỉ biến thể của sản phẩm đang bán. */
  async getLevels(query: StockLevelQuery, signal?: AbortSignal): Promise<StockLevelPage> {
    const params = Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== ""));
    const { data } = await axiosClient.get<StockLevelPage>(API.INVENTORY.LEVELS, { params, signal });
    return data;
  },

  /**
   * POST /inventory/counts – lưu 1 phiếu kiểm kê.
   * 409 + StockConflictBody: tồn kho đã đổi trong lúc đang đếm → không lưu, cần đếm lại.
   */
  async countStock(body: StockCountRequest): Promise<StockMovement> {
    const { data } = await axiosClient.post<StockMovement>(API.INVENTORY.COUNTS, body);
    return data;
  },
};