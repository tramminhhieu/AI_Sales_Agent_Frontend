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

/** Phiếu nhập/xuất chỉ có 2 loại (là 1 phần của MovementType). */
export type SlipType = typeof MovementType.IN | typeof MovementType.OUT;

/** Lý do của phiếu nhập/xuất. Chọn OTHER thì bắt buộc ghi chú. */
export const SlipReason = {
  RESTOCK: "RESTOCK",
  CUSTOMER_RETURN: "CUSTOMER_RETURN",
  DAMAGED: "DAMAGED",
  LOST: "LOST",
  OTHER: "OTHER",
} as const;
export type SlipReason = (typeof SlipReason)[keyof typeof SlipReason];

export const SLIP_REASON_LABEL: Record<SlipReason, string> = {
  [SlipReason.RESTOCK]: "Restock",
  [SlipReason.CUSTOMER_RETURN]: "Customer return",
  [SlipReason.DAMAGED]: "Damaged",
  [SlipReason.LOST]: "Lost",
  [SlipReason.OTHER]: "Other",
};

/** Lý do nào dùng cho loại phiếu nào. Phần tử đầu tiên là mặc định. */
export const REASONS_BY_SLIP_TYPE: Record<SlipType, SlipReason[]> = {
  [MovementType.IN]: [
    SlipReason.RESTOCK,
    SlipReason.CUSTOMER_RETURN,
    SlipReason.OTHER,
  ],
  [MovementType.OUT]: [SlipReason.DAMAGED, SlipReason.LOST, SlipReason.OTHER],
};
