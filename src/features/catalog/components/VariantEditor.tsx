import { useState } from "react";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Table, type Column } from "@/components/ui/Table";
import type { ProductFormState, VariantDraft } from "../hooks/useProductForm";

type Props = Pick<
  ProductFormState,
  "options" | "variants" | "updateVariant" | "applyToAll" | "applyToNewOnly" | "errors" | "isEdit"
>;

/** Ô tồn kho: biến thể cũ → khoá (chỉ xem), biến thể mới → nhập tồn đầu. */
function StockCell({ variant, error, onChange }: { variant: VariantDraft; error?: string; onChange: (v: string) => void }) {
  if (variant.existingStock !== null) {
    return (
      <span
        className="inline-flex items-center gap-1 text-fg-secondary"
        title="Change stock with Stock count or Stock in/out"
      >
        <Lock className="size-4 text-fg-muted" aria-hidden />
        <span className="tabular-nums">{variant.existingStock}</span>
      </span>
    );
  }
  return (
    <>
      <input
        className={`input w-24 text-right ${error ? "input-error" : ""}`}
        inputMode="numeric"
        placeholder="0"
        value={variant.openingStock}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Opening stock"
      />
      {error && <p className="field-error">{error}</p>}
    </>
  );
}

/**
 * Card "Variants" (có tuỳ chọn): bảng tổ hợp tự sinh, mỗi dòng nhập SKU / giá / tồn đầu.
 * Card "Price & stock" (không tuỳ chọn): 3 ô nhập đơn giản.
 */
export function VariantEditor({ options, variants, updateVariant, applyToAll, applyToNewOnly, errors, isEdit }: Props) {
  const usedOptions = options.filter((o) => o.values.length > 0);
  const hasOptions = usedOptions.length > 0;
  const [bulkPrice, setBulkPrice] = useState("");
  const [bulkStock, setBulkStock] = useState("");
  const hasNewVariants = variants.some((v) => v.existingStock === null);

  const stockHint = isEdit
    ? "Existing stock is locked here. Change it with Stock count or Stock in/out. New variants need opening stock."
    : 'Opening stock is saved as an "Opening stock" record in stock history.';

  // ---------- Không có tuỳ chọn: 1 biến thể duy nhất ----------
  if (!hasOptions) {
    const v = variants[0];
    const ve = errors.variants?.[v.key];
    return (
      <section className="card">
        <div className="card-header">
          <h3>Price &amp; stock</h3>
        </div>
        <div className="card-body">
          <div className="grid gap-x-4 sm:grid-cols-3">
            <Input
              label="Price (₫)"
              required
              inputMode="numeric"
              placeholder="e.g. 450000"
              value={v.price}
              onChange={(e) => updateVariant(v.key, "price", e.target.value)}
              error={ve?.price}
            />
            <Input
              label="SKU"
              placeholder="Auto if empty"
              value={v.sku}
              onChange={(e) => updateVariant(v.key, "sku", e.target.value)}
              error={ve?.sku}
            />
            {v.existingStock !== null ? (
              <div className="field">
                <span className="label">Stock</span>
                <div className="flex h-9 items-center">
                  <StockCell variant={v} onChange={() => undefined} />
                </div>
              </div>
            ) : (
              <Input
                label="Opening stock"
                inputMode="numeric"
                placeholder="0"
                value={v.openingStock}
                onChange={(e) => updateVariant(v.key, "openingStock", e.target.value)}
              />
            )}
          </div>
          <p className="hint -mt-2">{stockHint}</p>
        </div>
      </section>
    );
  }

  // ---------- Có tuỳ chọn: bảng tổ hợp ----------
  const columns: Column<VariantDraft>[] = [
    ...usedOptions.map(
      (o, i): Column<VariantDraft> => ({
        key: `opt-${o.uid}`,
        header: o.name || `Option ${i + 1}`,
        className: "whitespace-nowrap",
        render: (v) => (
          <span className="inline-flex items-center gap-2 font-medium">
            {v.optionValues[i]}
            {i === usedOptions.length - 1 && v.existingStock === null && isEdit && <Badge tone="info">New</Badge>}
          </span>
        ),
      }),
    ),
    {
      key: "sku",
      header: "SKU",
      render: (v) => {
        const err = errors.variants?.[v.key]?.sku;
        return (
          <>
            <input
              className={`input min-w-32 ${err ? "input-error" : ""}`}
              placeholder="Auto"
              value={v.sku}
              onChange={(e) => updateVariant(v.key, "sku", e.target.value)}
              aria-label={`SKU for ${v.optionValues.join(" / ")}`}
            />
            {err && <p className="field-error">{err}</p>}
          </>
        );
      },
    },
    {
      key: "price",
      header: "Price (₫)",
      numeric: true,
      render: (v) => {
        const err = errors.variants?.[v.key]?.price;
        return (
          <>
            <input
              className={`input w-32 text-right ${err ? "input-error" : ""}`}
              inputMode="numeric"
              placeholder="0"
              value={v.price}
              onChange={(e) => updateVariant(v.key, "price", e.target.value)}
              aria-label={`Price for ${v.optionValues.join(" / ")}`}
            />
            {err && <p className="field-error">{err}</p>}
          </>
        );
      },
    },
    {
      key: "stock",
      header: isEdit ? "Stock" : "Opening stock",
      numeric: true,
      render: (v) => (
        <StockCell
          variant={v}
          error={errors.variants?.[v.key]?.openingStock}
          onChange={(val) => updateVariant(v.key, "openingStock", val)}
        />
      ),
    },
  ];

  return (
    <section className="card overflow-hidden">
      <div className="card-header">
        <h3>Variants</h3>
        <Badge>{variants.length}</Badge>
        <span className="ml-auto text-xs text-fg-muted">One row per combination</span>
      </div>

      {/* Điền nhanh 1 lần cho mọi dòng */}
      {variants.length > 1 && (
        <div className="flex flex-wrap items-end gap-2 border-b border-line bg-surface-subtle px-4 py-3">
          <div>
            <label className="label" htmlFor="bulk-price">
              {applyToNewOnly ? "Price for new variants (₫)" : "Price for all (₫)"}
            </label>
            <input
              id="bulk-price"
              className="input w-36"
              inputMode="numeric"
              placeholder="e.g. 259000"
              value={bulkPrice}
              onChange={(e) => setBulkPrice(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          {hasNewVariants && (
            <div>
              <label className="label" htmlFor="bulk-stock">
                {applyToNewOnly ? "Opening stock for new variants" : "Opening stock for all"}
              </label>
              <input
                id="bulk-stock"
                className="input w-36"
                inputMode="numeric"
                placeholder="e.g. 10"
                value={bulkStock}
                onChange={(e) => setBulkStock(e.target.value.replace(/\D/g, ""))}
              />
            </div>
          )}
          <Button
            disabled={!bulkPrice && !bulkStock}
            onClick={() => {
              applyToAll(bulkPrice, bulkStock);
              setBulkPrice("");
              setBulkStock("");
            }}
          >
            {applyToNewOnly ? "Apply to new" : "Apply to all"}
          </Button>
        </div>
      )}

      <Table columns={columns} rows={variants} getRowKey={(v) => v.key} />
      <p className="border-t border-line px-4 py-2 text-xs text-fg-muted">{stockHint}</p>
    </section>
  );
}