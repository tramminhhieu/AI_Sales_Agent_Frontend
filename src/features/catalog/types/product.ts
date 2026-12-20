import type { PageParams } from "@/lib/apiTypes";
import type { ProductStatus, StockLevel } from "./enums";

/** 1 biến thể = 1 SKU (vd: Chảo 24 cm). Sản phẩm không có biến thể vẫn có đúng 1 variant. */
export interface ProductVariant {
  id: string;
  sku: string;
  /** Giá trị biến thể, vd "24 cm". null nếu sản phẩm không có biến thể. */
  optionValue: string | null;
  price: number;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  /** Tên loại biến thể, vd "Size", "Capacity". null nếu không có biến thể. */
  optionName: string | null;
  variants: ProductVariant[];
  status: ProductStatus;
  imageUrl: string | null;
  updatedAt: string;
  // ---- Các field tổng hợp do BE tính sẵn, FE chỉ hiển thị ----
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  stockLevel: StockLevel;
}

/** Bộ lọc trên trang danh sách. Field nào không có = không lọc theo field đó. */
export interface ProductFilter {
  q?: string;
  categoryId?: string;
  status?: ProductStatus;
  stockLevel?: StockLevel;
}

export type ProductQuery = ProductFilter & PageParams;