import { formatCurrency } from "@/utils";
import type { ProductVariant } from "../types/product";
import { StockBadge } from "./StockBadge";

/** Sản phẩm KHÔNG có tuỳ chọn: chỉ 1 biến thể → hiện gọn SKU, giá, tồn kho thay vì bảng. */
export function SingleVariantCard({ variant }: { variant: ProductVariant }) {
  return (
    <section className="card">
      <div className="card-header">
        <h3>Price &amp; stock</h3>
      </div>
      <dl className="grid grid-cols-3 divide-x divide-line">
        <div className="p-4">
          <dt className="mb-1 text-xs text-fg-muted">SKU</dt>
          <dd>
            <code>{variant.sku}</code>
          </dd>
        </div>
        <div className="p-4">
          <dt className="mb-1 text-xs text-fg-muted">Price</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatCurrency(variant.price)}</dd>
        </div>
        <div className="p-4">
          <dt className="mb-1 text-xs text-fg-muted">Stock</dt>
          <dd className="text-lg">
            <StockBadge level={variant.stockLevel} quantity={variant.stock} />
          </dd>
        </div>
      </dl>
    </section>
  );
}