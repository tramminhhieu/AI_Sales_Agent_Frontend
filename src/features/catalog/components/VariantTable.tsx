import { useMemo, useState } from "react";
import { Link } from "react-router";
import { SearchX, ClipboardCheck, History } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table, type Column } from "@/components/ui/Table";
import { formatCurrency } from "@/utils";
import type { Product, ProductVariant } from "../types/product";
import { StockBadge } from "./StockBadge";

interface VariantTableProps {
  product: Product;
  /** Có quyền editProducts → hiện nút "Count" ở mỗi dòng. */
  canCount?: boolean;
  onCount?: (variant: ProductVariant) => void;
}

export function VariantTable({
  product,
  canCount = false,
  onCount,
}: VariantTableProps) {
  const { options, variants } = product;
  // selected[i] = giá trị đang chọn của tuỳ chọn thứ i; null = không lọc theo tuỳ chọn đó
  const [selected, setSelected] = useState<(string | null)[]>(() =>
    options.map(() => null),
  );

  const filtered = useMemo(
    () =>
      variants.filter((v) =>
        selected.every(
          (value, i) => value === null || v.optionValues[i] === value,
        ),
      ),
    [variants, selected],
  );
  const isFiltered = selected.some((value) => value !== null);
  const hasOptions = options.length > 0;

  /** Bấm chip đang chọn → bỏ chọn; bấm chip khác → chọn chip đó. */
  function toggle(optionIndex: number, value: string) {
    setSelected((prev) =>
      prev.map((cur, i) =>
        i === optionIndex ? (cur === value ? null : value) : cur,
      ),
    );
  }

  const columns: Column<ProductVariant>[] = [
    ...options.map(
      (opt, i): Column<ProductVariant> => ({
        key: `option-${i}`,
        header: opt.name,
        render: (v) => <span className="font-medium">{v.optionValues[i]}</span>,
      }),
    ),
    { key: "sku", header: "SKU", render: (v) => <code>{v.sku}</code> },
    {
      key: "price",
      header: "Price",
      numeric: true,
      className: "whitespace-nowrap",
      render: (v) => formatCurrency(v.price),
    },
    {
      key: "stock",
      header: "Stock",
      numeric: true,
      render: (v) => <StockBadge level={v.stockLevel} quantity={v.stock} />,
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-px whitespace-nowrap",
      render: (v) => (
        <div className="flex justify-end gap-1">
          {canCount && onCount && (
            <Button size="sm" onClick={() => onCount(v)}>
              <ClipboardCheck className="size-4" aria-hidden />
              Count
            </Button>
          )}
          <Link
            to={`/inventory/history?variantId=${v.id}`}
            className="btn btn-sm hover:no-underline"
            title="Stock history of this variant"
          >
            <History className="size-4" aria-hidden />
            History
          </Link>
        </div>
      ),
    },
  ];

  return (
    <section className="card overflow-hidden">
      <div className="card-header">
        <h3>{hasOptions ? "Variants" : "Price & stock"}</h3>
        {hasOptions && <Badge>{variants.length}</Badge>}
        {isFiltered && (
          <div className="ml-auto flex items-center gap-2">
            <span className="text-sm text-fg-muted">
              Showing {filtered.length} of {variants.length}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelected(options.map(() => null))}
            >
              Clear
            </Button>
          </div>
        )}
      </div>

      {/* Chip lọc: mỗi loại tuỳ chọn 1 hàng */}
      {hasOptions && (
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3">
          {options.map((opt, i) => (
            <div key={opt.name} className="flex flex-wrap items-center gap-2">
              <span className="w-20 shrink-0 text-sm font-medium text-fg-secondary">
                {opt.name}
              </span>
              {opt.values.map((value) => {
                const active = selected[i] === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggle(i, value)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors ${
                      active
                        ? "border-primary bg-primary-subtle text-primary-text"
                        : "border-line-strong bg-surface text-fg hover:bg-surface-hover"
                    }`}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {filtered.length > 0 ? (
        <Table columns={columns} rows={filtered} getRowKey={(v) => v.id} />
      ) : (
        <EmptyState icon={SearchX} title="No variant has this combination" />
      )}
    </section>
  );
}
