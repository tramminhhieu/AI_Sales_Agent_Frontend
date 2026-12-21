import type { KeyboardEvent, RefObject } from "react";
import { ArrowRight, Package, Trash2 } from "lucide-react";
import { MovementType, type SlipType } from "../types/enums";
import { stockAfter, type SlipLine } from "../hooks/useSlipForm";

interface SlipLinesTableProps {
  type: SlipType;
  lines: SlipLine[];
  errors: Record<string, string>;
  /** Trang cha giữ ref các ô số lượng để focus đúng dòng vừa thêm. */
  qtyRefs: RefObject<Map<string, HTMLInputElement>>;
  onQuantityChange: (variantId: string, quantity: string) => void;
  onRemove: (variantId: string) => void;
  /** Enter ở ô số lượng → quay lại ô tìm để thêm món tiếp theo. */
  onQuantityEnter: () => void;
  disabled?: boolean;
}

/** Các dòng của phiếu: sản phẩm | tồn hiện tại | số lượng | tồn sau khi lưu | xoá. */
export function SlipLinesTable({
  type,
  lines,
  errors,
  qtyRefs,
  onQuantityChange,
  onRemove,
  onQuantityEnter,
  disabled,
}: SlipLinesTableProps) {
  const isIn = type === MovementType.IN;

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault(); // không lưu phiếu khi đang nhập dở
      onQuantityEnter();
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>Item</th>
            <th className="num">In stock</th>
            <th className="num w-36">
              {isIn ? "Quantity in" : "Quantity out"}
            </th>
            <th className="num">After saving</th>
            <th className="w-12">
              <span className="sr-only">Remove</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => {
            const { row } = line;
            const after = stockAfter(type, line);
            const error = errors[row.variantId];
            const label = row.optionValues.length
              ? row.optionValues.join(" / ")
              : null;
            return (
              <tr
                key={row.variantId}
                className={error ? "is-error" : undefined}
              >
                <td>
                  <div className="flex items-center gap-3">
                    <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-sm border border-line bg-surface-hover text-fg-muted">
                      {row.imageUrl ? (
                        <img
                          src={row.imageUrl}
                          alt=""
                          className="size-full object-cover"
                        />
                      ) : (
                        <Package className="size-4" aria-hidden />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium">{row.productName}</div>
                      <div className="text-sm text-fg-muted">
                        {label && <>{label} · </>}
                        {row.sku}
                      </div>
                      {error && (
                        <div className="field-error mt-0.5" role="alert">
                          {error}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="num tabular-nums">{row.stock}</td>
                <td className="num">
                  <input
                    ref={(el) => {
                      if (el) qtyRefs.current.set(row.variantId, el);
                      else qtyRefs.current.delete(row.variantId);
                    }}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    className={`input w-28 text-right tabular-nums ${error ? "input-error" : ""}`}
                    aria-label={`Quantity for ${row.productName}${label ? ` ${label}` : ""}`}
                    aria-invalid={Boolean(error)}
                    value={line.quantity}
                    disabled={disabled}
                    onChange={(e) =>
                      onQuantityChange(row.variantId, e.target.value)
                    }
                    onKeyDown={handleKeyDown}
                  />
                </td>
                <td className="num">
                  {after === null ? (
                    <span className="text-fg-muted">—</span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <span className="text-fg-muted">{row.stock}</span>
                      <ArrowRight
                        className="size-3.5 text-fg-muted"
                        aria-hidden
                      />
                      <span
                        className={`font-semibold ${after < 0 ? "text-danger-text" : isIn ? "text-success-text" : ""}`}
                      >
                        {after}
                      </span>
                    </span>
                  )}
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    title="Remove"
                    aria-label={`Remove ${row.productName}`}
                    disabled={disabled}
                    onClick={() => onRemove(row.variantId)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
