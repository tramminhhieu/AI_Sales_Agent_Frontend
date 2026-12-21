import axiosClient from "@/lib/axiosClient";
import { API } from "@/constants/apiEndpoints";
import type { PageResponse } from "@/lib/apiTypes";
import type { Product, ProductQuery, ProductRequest } from "../types/product";
import type { ProductStatus } from "../types/enums";

export const productApi = {
  /**
   * GET /catalog/products?q=&categoryId=&status=&stockLevel=&page=0&size=10
   * `signal` để huỷ request cũ khi người dùng đổi bộ lọc liên tục.
   */
  async getAll(
    query: ProductQuery,
    signal?: AbortSignal,
  ): Promise<PageResponse<Product>> {
    // Bỏ các field rỗng để URL gọn: không gửi "q=" hay "status=undefined"
    const params = Object.fromEntries(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== ""),
    );
    const { data } = await axiosClient.get<PageResponse<Product>>(
      API.CATALOG.PRODUCTS,
      {
        params,
        signal,
      },
    );
    return data;
  },

  async getById(id: string): Promise<Product> {
    const { data } = await axiosClient.get<Product>(API.CATALOG.PRODUCT(id));
    return data;
  },

  /** PUT /catalog/products/{id}/status – dừng bán (HIDDEN) hoặc bán lại (ACTIVE). */
  async updateStatus(id: string, status: ProductStatus): Promise<Product> {
    const { data } = await axiosClient.put<Product>(
      API.CATALOG.PRODUCT_STATUS(id),
      { status },
    );
    return data;
  },

  /** POST /catalog/products – trả về sản phẩm vừa tạo (có id). SKU trùng → 409. */
  async create(body: ProductRequest): Promise<Product> {
    const { data } = await axiosClient.post<Product>(
      API.CATALOG.PRODUCTS,
      body,
    );
    return data;
  },

  /** PUT /catalog/products/{id} – sản phẩm đã có đơn mà xoá biến thể cũ → 409. */
  async update(id: string, body: ProductRequest): Promise<Product> {
    const { data } = await axiosClient.put<Product>(
      API.CATALOG.PRODUCT(id),
      body,
    );
    return data;
  },

  /** DELETE /catalog/products/{id} – đã có trong đơn → 409. */
  async remove(id: string): Promise<void> {
    await axiosClient.delete(API.CATALOG.PRODUCT(id));
  },
};
