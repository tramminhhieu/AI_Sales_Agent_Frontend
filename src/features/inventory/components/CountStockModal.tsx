import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { AlertCircle, AlertTriangle, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { formatRelativeTime, getApiErrorMessage } from "@/utils";
import { inventoryApi } from "../api/inventoryApi";
import type { StockConflictBody, StockLevelRow, StockMovement } from "../types/inventory";
import { MovementType } from "../types/enums";

/** Tên hiển thị của loại phiếu, dùng trong câu báo xung đột. */
const TYPE_LABEL: Record<MovementType, string> = {
  [MovementType.OPENING]: "Opening stock",
  [MovementType.COUNT]: "Stock count",
  [MovementType.IN]: "Stock in",
  [MovementType.OUT]: "Stock out",
  [MovementType.IMPORT]: "Import",
  [MovementType.ORDER_APPROVAL]: "Order approval",
};

interface CountStockModalProps {
  row: StockLevelRow;
  onClose: () => void;
  onSaved: (movement: StockMovement) => void;
}

/**
 * Kiểm kê 1 biến thể: Hệ thống | Thực đếm | Chênh lệch.
 * Lưu = tạo phiếu "Stock count", không ghi đè lịch sử.
 */
export function CountStockModal({ row, onClose, onSaved }: CountStockModalProps) {
  // Số tồn hệ thống "lúc mở form" — gửi kèm để BE phát hiện xung đột
  const [system, setSystem] = useState(row.stock);
  const [actual, setActual] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<{ from: number; to: number; last: StockMovement | null } | null>(null);

  const hasActual = actual !== "";
  const diff = hasActual ? Number(actual) - system : null;
  const variantLabel = row.optionValues.length
    ? row.optionNames.map((n, i) => `${n}: ${row.optionValues[i]}`).join(" · ")
    : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!hasActual) return setError("Enter the number you counted.");
    setSaving(true);
    setError(null);
    try {
      const movement = await inventoryApi.countStock({
        variantId: row.variantId,
        actual: Number(actual),
        expectedBefore: system,
        note: note.trim(),
      });
      onSaved(movement);
    } catch (err) {
      if (isAxiosError<StockConflictBody>(err) && err.response?.status === 409 && err.response.data) {
        // Ai đó / đơn hàng vừa đổi tồn kho → cập nhật số hệ thống mới, giữ số đã đếm để người dùng kiểm tra lại
        const body = err.response.data;
        setConflict({ from: system, to: body.currentStock, last: body.lastMovement });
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
            form="count-form"
            variant={hasActual ? "primary" : "secondary"}
            disabled={!hasActual}
            loading={saving}
          >
            Save count
          </Button>
        </>
      }
    >
      <form id="count-form" onSubmit={handleSubmit} noValidate>
        <div className="mb-4">
          <div className="font-semibold">{row.productName}</div>
          <div className="text-sm text-fg-muted">
            {variantLabel && <>{variantLabel} · </>}SKU <code>{row.sku}</code>
          </div>
        </div>

        {conflict && (
          <div className="alert alert-warning" role="alert">
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            <div>
              <b>System stock changed while you were counting:</b> {conflict.from} → {conflict.to}
              {conflict.last && (
                <div className="text-xs">
                  {TYPE_LABEL[conflict.last.type]}
                  {conflict.last.reason && ` (${conflict.last.reason})`} by {conflict.last.createdBy?.name ?? "System"},{" "}
                  {formatRelativeTime(conflict.last.createdAt)}.
                </div>
              )}
              <div className="text-xs">Nothing was saved. Please check the actual number again, then save.</div>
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
            <label htmlFor="count-actual" className="text-xs text-fg-muted">
              Actual (counted)
            </label>
            <input
              id="count-actual"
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
          <span>Saving creates a "Stock count" record. It doesn't overwrite stock history.</span>
        </div>
      </form>
    </Modal>
  );
}