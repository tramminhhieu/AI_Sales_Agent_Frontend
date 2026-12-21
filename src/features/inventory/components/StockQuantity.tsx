import { Badge } from "@/components/ui/Badge";
import { StockLevel } from "@/features/catalog/types/enums";

/**
 * Số tồn kho + màu theo mức: còn hàng = số đậm · sắp hết = badge vàng · hết = badge đỏ.
 * (Không import StockBadge của catalog vì quy tắc cấm dùng chéo component giữa các feature.)
 */
export function StockQuantity({ level, quantity }: { level: StockLevel; quantity: number }) {
  if (level === StockLevel.OUT) return <Badge tone="danger">0 · Out</Badge>;
  if (level === StockLevel.LOW) return <Badge tone="warning">{quantity} · Low</Badge>;
  return <span className="font-semibold tabular-nums">{quantity}</span>;
}