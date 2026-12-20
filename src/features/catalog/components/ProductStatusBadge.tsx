import { Badge } from "@/components/ui/Badge";
import { ProductStatus } from "../types/enums";

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return status === ProductStatus.ACTIVE ? (
    <Badge tone="success" dot>
      Selling
    </Badge>
  ) : (
    <Badge dot>Hidden</Badge>
  );
}
