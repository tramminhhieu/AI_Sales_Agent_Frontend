import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ClipboardCheck,
  FileUp,
  PackagePlus,
  ShoppingCart,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { MOVEMENT_TYPE_LABEL, MovementType } from "../types/enums";

const ICON: Record<MovementType, LucideIcon> = {
  [MovementType.OPENING]: PackagePlus,
  [MovementType.COUNT]: ClipboardCheck,
  [MovementType.IN]: ArrowDownToLine,
  [MovementType.OUT]: ArrowUpFromLine,
  [MovementType.IMPORT]: FileUp,
  [MovementType.ORDER_APPROVAL]: ShoppingCart,
};

/**
 * Badge loại phiếu. Theo index.css: loại giao dịch kho dùng badge XÁM;
 * tăng / giảm thể hiện bằng màu của con số (diff-pos / diff-neg), không bằng màu badge.
 * Icon giúp phân biệt nhanh các loại.
 */
export function MovementTypeBadge({ type }: { type: MovementType }) {
  const Icon = ICON[type];
  return (
    <Badge>
      <Icon className="size-4" aria-hidden />
      {MOVEMENT_TYPE_LABEL[type]}
    </Badge>
  );
}