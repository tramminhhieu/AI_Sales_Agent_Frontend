import axiosClient from "@/lib/axiosClient";
import { API } from "@/constants/apiEndpoints";
import type { PageResponse } from "@/lib/apiTypes";
import type { Product, ProductQuery } from "../types/product";

export const productApi = {
  /**
   * GET /catalog/products?q=&categoryId=&status=&stockLevel=&page=0&size=10
   * `signal` để huỷ request cũ khi người dùng đổi bộ lọc liên tục.
   */
  async getAll(query: ProductQuery, signal?: AbortSignal): Promise<PageResponse<Product>> {
    // Bỏ các field rỗng để URL gọn: không gửi "q=" hay "status=undefined"
    const params = Object.fromEntries(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== ""),
    );
    const { data } = await axiosClient.get<PageResponse<Product>>(API.CATALOG.PRODUCTS, {
      params,
      signal,
    });
    return data;
  },

  async getById(id: string): Promise<Product> {
    const { data } = await axiosClient.get<Product>(API.CATALOG.PRODUCT(id));
    return data;
  },
};