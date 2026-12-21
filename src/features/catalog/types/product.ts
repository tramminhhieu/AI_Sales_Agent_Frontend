import type { PageParams } from "@/lib/apiTypes";
import type { ProductStatus, StockLevel } from "./enums";

/** Tối đa 2 loại tuỳ chọn mỗi sản phẩm (giống "phân loại hàng" 2 tầng của Shopee). */
export const MAX_PRODUCT_OPTIONS = 2;

/**
 * 1 loại tuỳ chọn, vd { name: "Capacity", values: ["350 ml", "500 ml"] }.
 * Tên tự do (Capacity, Weight, Size, Color...), giá trị là chữ kèm đơn vị.
 */
export interface ProductOption {
  name: string;
  values: string[];
}

/**
 * 1 biến thể = 1 tổ hợp tuỳ chọn = 1 SKU (vd: Bình 500 ml màu Blue).
 * Sản phẩm không có tuỳ chọn vẫn có đúng 1 variant với optionValues = [].
 */
export interface ProductVariant {
  id: string;
  sku: string;
  /** Cùng thứ tự với product.options, vd ["500 ml", "Blue"]. */
  optionValues: string[];
  price: number;
  stock: number;
  /** BE tính theo ngưỡng "sắp hết", FE chỉ hiển thị. */
  stockLevel: StockLevel;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  /** [] = sản phẩm không có biến thể. */
  options: ProductOption[];
  variants: ProductVariant[];
  status: ProductStatus;
  imageUrl: string | null;
  updatedAt: string;
  // ---- Các field tổng hợp do BE tính sẵn, FE chỉ hiển thị ----
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  stockLevel: StockLevel;
  /** Đã nằm trong ít nhất 1 đơn (kể cả đơn đã huỷ) → chỉ được dừng bán, không được xoá. */
  hasOrders: boolean;
}

/** Bộ lọc trên trang danh sách. Field nào không có = không lọc theo field đó. */
export interface ProductFilter {
  q?: string;
  categoryId?: string;
  status?: ProductStatus;
  stockLevel?: StockLevel;
}

export type ProductQuery = ProductFilter & PageParams;

// ---------------- Gửi lên khi thêm / sửa ----------------

/** 1 biến thể trong form. */
export interface ProductVariantInput {
  /** Có = biến thể cũ (BE giữ nguyên tồn kho); không có = biến thể mới. */
  id?: string;
  optionValues: string[];
  /** "" = để BE tự sinh SKU. */
  sku: string;
  price: number;
  /**
   * CHỈ dùng cho biến thể MỚI: tồn đầu → BE ghi phiếu "Opening stock".
   * Biến thể cũ không gửi field này — tồn kho chỉ đổi qua kiểm kho / nhập xuất kho.
   */
  openingStock?: number;
}

/** Body của POST /catalog/products và PUT /catalog/products/{id}. */
export interface ProductRequest {
  name: string;
  description: string;
  categoryId: string;
  imageUrl: string | null;
  options: ProductOption[];
  variants: ProductVariantInput[];
}
