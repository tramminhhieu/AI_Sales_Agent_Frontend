import { MovementType } from "@/features/inventory/types/enums";
import type { MovementActor, StockMovement } from "@/features/inventory/types/inventory";
import { mockProducts, type MockProductRow, type MockVariantRow } from "./products";

/**
 * "Sổ phiếu kho" giả lập. Số tồn hiện tại vẫn nằm ở mockProducts[].variants[].stock
 * (dùng chung với mock catalog) — sổ này ghi lại MỌI lần số đó thay đổi.
 */
export const mockMovements: StockMovement[] = [];

const DAY = 86_400_000;
let seq = 0;

export const variantLabelOf = (v: MockVariantRow) => (v.optionValues.length ? v.optionValues.join(" / ") : null);

/** Ghi 1 phiếu + cập nhật tồn kho. Mọi thay đổi tồn kho trong mock PHẢI đi qua hàm này. */
export function recordMovement(
  product: MockProductRow,
  variant: MockVariantRow,
  input: { type: MovementType; after: number; reason?: string; note?: string; by: MovementActor | null; at?: number },
): StockMovement {
  const movement: StockMovement = {
    id: `m${++seq}`,
    variantId: variant.id,
    productId: product.id,
    productName: product.name, // lưu tên lúc ghi phiếu (snapshot), đổi tên sản phẩm sau này không ảnh hưởng
    variantLabel: variantLabelOf(variant),
    sku: variant.sku,
    type: input.type,
    before: variant.stock,
    after: input.after,
    reason: input.reason ?? "",
    note: input.note ?? "",
    createdBy: input.by,
    createdAt: new Date(input.at ?? Date.now()).toISOString(),
  };
  variant.stock = input.after;
  mockMovements.push(movement);
  return movement;
}

/** Phiếu mới nhất của 1 biến thể (dùng cho thông báo xung đột và cột "Updated"). */
export function lastMovementOf(variantId: string): StockMovement | null {
  for (let i = mockMovements.length - 1; i >= 0; i--) if (mockMovements[i].variantId === variantId) return mockMovements[i];
  return null;
}

// ---------------- Dữ liệu mẫu ----------------
// Mỗi biến thể: 1 phiếu tồn đầu cách đây 30 ngày; sản phẩm đã có đơn thì thêm 1 phiếu duyệt đơn (-2) cách đây 3 ngày.
const owner: MovementActor = { id: "u1", name: "Admin" };
const now = Date.now();
mockProducts.forEach((p) =>
  p.variants.forEach((v) => {
    const current = v.stock;
    const sold = p.hasOrders ? 2 : 0;
    v.stock = 0;
    recordMovement(p, v, { type: MovementType.OPENING, after: current + sold, by: owner, at: now - 30 * DAY });
    if (sold) {
      recordMovement(p, v, {
        type: MovementType.ORDER_APPROVAL,
        after: current,
        reason: `Order #DH-${1000 + seq}`,
        by: null,
        at: now - 3 * DAY - seq * 60_000,
      });
    }
  }),
);