import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { isAxiosError } from "axios";
import { AlertCircle, AlertTriangle, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { inventoryApi } from "@/features/inventory/api/inventoryApi";
import type {
  StockConflictBody,
  StockMovement,
} from "@/features/inventory/types/inventory";
import { formatRelativeTime, getApiErrorMessage } from "@/utils";
import type { Product, ProductVariant } from "../types/product";

interface CountVariantStockModalProps {
  product: Product;
  variant: ProductVariant;
  onClose: () => void;
  onSaved: (movement: StockMovement) => void;
}

/**
 * Kiểm kê 1 biến thể ngay tại trang chi tiết sản phẩm.
 * Quy tắc chéo feature: catalog KHÔNG import CountStockModal của inventory,
 * mà tự có modal riêng và chỉ gọi `inventoryApi` + dùng `import type`.
 */
export function CountVariantStockModal({
  product,
  variant,
  onClose,
  onSaved,
}: CountVariantStockModalProps) {
  // Số tồn hệ thống "lúc mở form" — gửi kèm để BE phát hiện xung đột (optimistic locking)
  const [system, setSystem] = useState(variant.stock);
  const [actual, setActual] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<{
    from: number;
    to: number;
    last: StockMovement | null;
  } | null>(null);

  const hasActual = actual !== "";
  const diff = hasActual ? Number(actual) - system : null;
  const variantLabel = product.options.length
    ? product.options
        .map((o, i) => `${o.name}: ${variant.optionValues[i]}`)
        .join(" · ")
    : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!hasActual) return setError("Enter the number you counted.");
    setSaving(true);
    setError(null);
    try {
      const movement = await inventoryApi.countStock({
        variantId: variant.id,
        actual: Number(actual),
        expectedBefore: system,
        note: note.trim(),
      });
      onSaved(movement);
    } catch (err) {
      if (
        isAxiosError<StockConflictBody>(err) &&
        err.response?.status === 409 &&
        err.response.data
      ) {
        // Tồn kho vừa đổi ở nơi khác → cập nhật số hệ thống mới, giữ số đã đếm để người dùng kiểm tra lại
        const body = err.response.data;
        setConflict({
          from: system,
          to: body.currentStock,
          last: body.lastMovement,
        });
        setSystem(body.currentStock);
      } else {
        setError(getApiErrorMessage(err));
      }
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Count stock"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="variant-count-form"
            variant={hasActual ? "primary" : "secondary"}
            disabled={!hasActual}
            loading={saving}
          >
            Save count
          </Button>
        </>
      }
    >
      <form id="variant-count-form" onSubmit={handleSubmit} noValidate>
        <div className="mb-4">
          <div className="font-semibold">{product.name}</div>
          <div className="text-sm text-fg-muted">
            {variantLabel && <>{variantLabel} · </>}SKU{" "}
            <code>{variant.sku}</code>
          </div>
        </div>

        {conflict && (
          <div className="alert alert-warning" role="alert">
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            <div>
              <b>System stock changed while you were counting:</b>{" "}
              {conflict.from} → {conflict.to}
              {conflict.last && (
                <div className="text-xs">
                  {conflict.last.reason || "Updated"} by{" "}
                  {conflict.last.createdBy?.name ?? "System"},{" "}
                  {formatRelativeTime(conflict.last.createdAt)}.
                </div>
              )}
              <div className="text-xs">
                Nothing was saved. Please check the actual number again, then
                save.
              </div>
            </div>
          </div>
        )}
        {error && (
          <div className="alert alert-danger" role="alert">
            <AlertCircle className="size-4 shrink-0" aria-hidden />
            <span>{error}</span>
          </div>
        )}

        {/* 3 ô: Hệ thống | Thực đếm | Chênh lệch */}
        <div className="mb-4 grid grid-cols-3 divide-x divide-line rounded-md border border-line">
          <div className="p-3 text-center">
            <div className="text-xs text-fg-muted">System</div>
            <div className="text-2xl font-semibold tabular-nums">{system}</div>
          </div>
          <div className="p-3 text-center">
            <label
              htmlFor="variant-count-actual"
              className="text-xs text-fg-muted"
            >
              Actual (counted)
            </label>
            <input
              id="variant-count-actual"
              className="input mt-1 text-center text-lg font-semibold"
              inputMode="numeric"
              placeholder="0"
              autoFocus
              value={actual}
              onChange={(e) => {
                setActual(e.target.value.replace(/\D/g, ""));
                setError(null);
              }}
            />
          </div>
          <div className="p-3 text-center">
            <div className="text-xs text-fg-muted">Difference</div>
            <div
              className={`text-2xl tabular-nums ${diff === null ? "text-fg-disabled" : diff > 0 ? "diff-pos" : diff < 0 ? "diff-neg" : "font-semibold"}`}
            >
              {diff === null ? "—" : diff > 0 ? `+${diff}` : diff}
            </div>
          </div>
        </div>

        <Input
          label="Note"
          value={note}
          maxLength={200}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional, e.g. monthly count"
        />

        <div className="alert alert-info mb-0">
          <Info className="size-4 shrink-0" aria-hidden />
          <span>
            Saving creates a "Stock count" record.{" "}
            <Link to={`/inventory/history?variantId=${variant.id}`}>
              See this item's history
            </Link>
          </span>
        </div>
      </form>
    </Modal>
  );
}
