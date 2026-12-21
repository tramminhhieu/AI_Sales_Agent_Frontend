import axiosClient from "@/lib/axiosClient";
import { API } from "@/constants/apiEndpoints";
import type {
  StockCountRequest,
  StockLevelPage,
  StockLevelQuery,
  StockMovement,
  MovementQuery,
  StockSlipRequest,
  StockSlipResult,
} from "../types/inventory";
import type { PageResponse } from "@/lib/apiTypes";

export const inventoryApi = {
  /** GET /inventory/levels?q=&stockLevel=&page=0&size=20 – chỉ biến thể của sản phẩm đang bán. */
  async getLevels(
    query: StockLevelQuery,
    signal?: AbortSignal,
  ): Promise<StockLevelPage> {
    const params = Object.fromEntries(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== ""),
    );
    const { data } = await axiosClient.get<StockLevelPage>(
      API.INVENTORY.LEVELS,
      { params, signal },
    );
    return data;
  },

  /** GET /inventory/movements?q=&type=&variantId=&page=0&size=20 – mới nhất lên đầu. */
  async getHistory(
    query: MovementQuery,
    signal?: AbortSignal,
  ): Promise<PageResponse<StockMovement>> {
    const params = Object.fromEntries(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== ""),
    );
    const { data } = await axiosClient.get<PageResponse<StockMovement>>(
      API.INVENTORY.MOVEMENTS,
      { params, signal },
    );
    return data;
  },

  /**
   * POST /inventory/counts – lưu 1 phiếu kiểm kê.
   * 409 + StockConflictBody: tồn kho đã đổi trong lúc đang đếm → không lưu, cần đếm lại.
   */
  async countStock(body: StockCountRequest): Promise<StockMovement> {
    const { data } = await axiosClient.post<StockMovement>(
      API.INVENTORY.COUNTS,
      body,
    );
    return data;
  },

  /**
   * POST /inventory/slips – lưu 1 phiếu nhập/xuất (tất cả dòng cùng lúc, không có bản nháp).
   * 409 + StockSlipErrorBody: phiếu xuất có dòng không đủ hàng → không lưu dòng nào.
   */
  async createSlip(body: StockSlipRequest): Promise<StockSlipResult> {
    const { data } = await axiosClient.post<StockSlipResult>(
      API.INVENTORY.SLIPS,
      body,
    );
    return data;
  },
};
