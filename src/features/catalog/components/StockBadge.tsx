import { Badge } from "@/components/ui/Badge";
import { StockLevel } from "../types/enums";

interface StockBadgeProps {
  level: StockLevel;
  quantity: number;
}

/** Còn hàng: chỉ hiện số · Sắp hết: badge vàng · Hết hàng: badge đỏ. */
export function StockBadge({ level, quantity }: StockBadgeProps) {
  if (level === StockLevel.OUT) return <Badge tone="danger">Out of stock</Badge>;
  if (level === StockLevel.LOW) return <Badge tone="warning">{quantity} · Low</Badge>;
  return <span className="font-semibold">{quantity}</span>;
}