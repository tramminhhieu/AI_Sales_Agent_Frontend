export const ProductStatus = {
  /** Đang bán – AI được giới thiệu cho khách. */
  ACTIVE: "ACTIVE",
  /** Đã ẩn – AI không giới thiệu, đơn cũ vẫn hiển thị đúng. */
  HIDDEN: "HIDDEN",
} as const;
export type ProductStatus = (typeof ProductStatus)[keyof typeof ProductStatus];

/** Mức tồn kho do BE tính (FE không tự tính ngưỡng "sắp hết"). */
export const StockLevel = {
  IN_STOCK: "IN_STOCK",
  LOW: "LOW",
  OUT: "OUT",
} as const;
export type StockLevel = (typeof StockLevel)[keyof typeof StockLevel];
