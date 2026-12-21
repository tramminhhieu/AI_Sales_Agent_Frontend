/** Loại phiếu kho. Tồn kho CHỈ thay đổi qua 1 trong các loại phiếu này. */
export const MovementType = {
  /** Tồn đầu khi tạo sản phẩm / biến thể mới. */
  OPENING: "OPENING",
  /** Kiểm kê: nhập số thực đếm, hệ thống ghi phần chênh lệch. */
  COUNT: "COUNT",
  /** Nhập kho: nhập hàng, khách trả hàng. */
  IN: "IN",
  /** Xuất kho: hàng hỏng, mất. */
  OUT: "OUT",
  /** Nhập từ file. */
  IMPORT: "IMPORT",
  /** Duyệt đơn → hệ thống tự trừ kho. */
  ORDER_APPROVAL: "ORDER_APPROVAL",
} as const;
export type MovementType = (typeof MovementType)[keyof typeof MovementType];

/** Tên hiển thị của từng loại phiếu (dùng chung cho badge, bộ lọc, câu thông báo). */
export const MOVEMENT_TYPE_LABEL: Record<MovementType, string> = {
  [MovementType.OPENING]: "Opening stock",
  [MovementType.COUNT]: "Stock count",
  [MovementType.IN]: "Stock in",
  [MovementType.OUT]: "Stock out",
  [MovementType.IMPORT]: "Import",
  [MovementType.ORDER_APPROVAL]: "Order approval",
};
