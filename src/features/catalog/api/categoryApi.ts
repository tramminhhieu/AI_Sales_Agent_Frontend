import axiosClient from "@/lib/axiosClient";
import { API } from "@/constants/apiEndpoints";
import type { Category, CategoryRequest } from "../types/category";

export const categoryApi = {
  /** GET /catalog/categories – sắp xếp theo tên, kèm số sản phẩm. */
  async getAll(): Promise<Category[]> {
    const { data } = await axiosClient.get<Category[]>(API.CATALOG.CATEGORIES);
    return data;
  },
  /** POST /catalog/categories – trùng tên → 409. */
  async create(body: CategoryRequest): Promise<Category> {
    const { data } = await axiosClient.post<Category>(
      API.CATALOG.CATEGORIES,
      body,
    );
    return data;
  },

  /** PUT /catalog/categories/{id} – đổi tên. Trùng tên → 409. */
  async rename(id: string, body: CategoryRequest): Promise<Category> {
    const { data } = await axiosClient.put<Category>(
      API.CATALOG.CATEGORY(id),
      body,
    );
    return data;
  },

  /** DELETE /catalog/categories/{id} – còn sản phẩm → 409. */
  async remove(id: string): Promise<void> {
    await axiosClient.delete(API.CATALOG.CATEGORY(id));
  },
};
