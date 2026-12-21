import type { StockLevel } from "@/features/catalog/types/enums";
import type { PageParams, PageResponse } from "@/lib/apiTypes";
import type { MovementType } from "./enums";

/** 1 dòng ở trang Stock levels = 1 biến thể của 1 sản phẩm đang bán. BE ghép sẵn tên sản phẩm. */
export interface StockLevelRow {
  variantId: string;
  productId: string;
  productName: string;
  imageUrl: string | null;
  /** vd ["Capacity", "Color"] — [] nếu sản phẩm không có tuỳ chọn. */
  optionNames: string[];
  /** vd ["500 ml", "Blue"] — cùng thứ tự với optionNames. */
  optionValues: string[];
  sku: string;
  stock: number;
  stockLevel: StockLevel;
  /** Lần cuối tồn kho của biến thể này thay đổi. */
  updatedAt: string;
}

/** Số liệu tổng (không phụ thuộc trang đang xem) cho các ô KPI. */
export interface StockSummary {
  totalVariants: number;
  lowCount: number;
  outCount: number;
}

/** Response của GET /inventory/levels: 1 trang dữ liệu + số liệu tổng. */
export type StockLevelPage = PageResponse<StockLevelRow> & {
  summary: StockSummary;
};

export interface StockLevelFilter {
  q?: string;
  stockLevel?: StockLevel;
}
export type StockLevelQuery = StockLevelFilter & PageParams;

/** Người tạo phiếu. null = hệ thống (vd tự trừ kho khi duyệt đơn). */
export interface MovementActor {
  id: string;
  name: string;
}

/** 1 phiếu kho. Không sửa, không xoá được. */
export interface StockMovement {
  id: string;
  variantId: string;
  productId: string;
  productName: string;
  /** vd "500 ml / Blue"; null nếu sản phẩm không có tuỳ chọn. */
  variantLabel: string | null;
  sku: string;
  type: MovementType;
  before: number;
  after: number;
  reason: string;
  note: string;
  createdBy: MovementActor | null;
  createdAt: string;
}

/** Bộ lọc trang Stock history. */
export interface MovementFilter {
  /** Tìm theo tên sản phẩm, biến thể hoặc SKU. */
  q?: string;
  type?: MovementType;
  /** Xem lịch sử của đúng 1 biến thể (từ nút "History" ở trang Stock levels). */
  variantId?: string;
}
export type MovementQuery = MovementFilter & PageParams;

/** Body của POST /inventory/counts. */
export interface StockCountRequest {
  variantId: string;
  /** Số thực đếm được. */
  actual: number;
  /**
   * Số tồn hệ thống LÚC MỞ FORM. BE so với số hiện tại:
   * khác nhau → có ai/cái gì vừa đổi tồn kho → trả 409, không lưu (optimistic locking).
   */
  expectedBefore: number;
  note: string;
}

/** Body lỗi 409 khi kiểm kê bị xung đột. */
export interface StockConflictBody {
  message: string;
  currentStock: number;
  lastMovement: StockMovement | null;
}
