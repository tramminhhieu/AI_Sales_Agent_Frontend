import axiosClient from "@/lib/axiosClient";
import { API } from "@/constants/apiEndpoints";
import type { Category } from "../types/category";

export const categoryApi = {
  async getAll(): Promise<Category[]> {
    const { data } = await axiosClient.get<Category[]>(API.CATALOG.CATEGORIES);
    return data;
  },
};