import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { isAxiosError } from "axios";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  History,
  Lock,
  PackagePlus,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/utils";
import { inventoryApi } from "../api/inventoryApi";
import { SlipLinesTable } from "../components/SlipLinesTable";
import { VariantPicker } from "../components/VariantPicker";
import { useSlipForm } from "../hooks/useSlipForm";
import {
  MovementType,
  REASONS_BY_SLIP_TYPE,
  SLIP_REASON_LABEL,
  SlipReason,
  type SlipType,
} from "../types/enums";
import type { StockLevelRow, StockSlipErrorBody } from "../types/inventory";

const SLIP_TYPES: {
  value: SlipType;
  label: string;
  icon: typeof ArrowDownToLine;
}[] = [
  { value: MovementType.IN, label: "Stock in", icon: ArrowDownToLine },
  { value: MovementType.OUT, label: "Stock out", icon: ArrowUpFromLine },
];

interface SavedNotice {
  type: SlipType;
  items: number;
  units: number;
}

/**
 * Phiếu nhập/xuất kho nhiều dòng. Lưu 1 lần = mỗi dòng thành 1 phiếu kho trong Stock history.
 * Cần quyền "Edit products".
 */
export default function StockSlip() {
  const { user } = useAuth();
  const canEdit = Boolean(user?.permissions.editProducts);
  const form = useSlipForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedNotice | null>(null);

  const pickerRef = useRef<HTMLInputElement>(null);
  const qtyRefs = useRef(new Map<string, HTMLInputElement>());
  /** variantId của dòng cần focus sau lần render tới (ref, không phải state → effect không setState). */
  const focusQtyOf = useRef<string | null>(null);

  // Vừa thêm 1 dòng → nhảy vào ô số lượng của dòng đó và bôi đen để gõ đè
  useEffect(() => {
    const id = focusQtyOf.current;
    if (!id) return;
    focusQtyOf.current = null;
    const input = qtyRefs.current.get(id);
    input?.focus();
    input?.select();
  }, [form.lines]);

  if (!canEdit) {
    return (
      <>
        <div className="page-header">
          <h1>Stock in / out</h1>
        </div>
        <div className="card">
          <EmptyState
            icon={Lock}
            title="You can't record stock in / out"
            description='Ask the shop owner for the "Edit products" permission.'
            action={
              <Link to="/inventory" className="btn hover:no-underline">
                Back to stock levels
              </Link>
            }
          />
        </div>
      </>
    );
  }

  function handlePick(row: StockLevelRow) {
    const result = form.addRow(row);
    if (result === "full")
      return setError(
        "A slip can have at most 200 items. Save this one and start a new slip.",
      );
    focusQtyOf.current = row.variantId;
    setSaved(null);
    setError(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(null);
    if (!form.validate()) return;

    setSaving(true);
    try {
      await inventoryApi.createSlip(form.toRequest());
      setSaved({
        type: form.type,
        items: form.lines.length,
        units: form.totalUnits,
      });
      form.reset();
      pickerRef.current?.focus();
    } catch (err) {
      if (
        isAxiosError<StockSlipErrorBody>(err) &&
        err.response?.status === 409 &&
        err.response.data?.items
      ) {
        // Trong lúc soạn phiếu, tồn kho đã giảm (vd vừa duyệt đơn) → không đủ để xuất
        form.applyShortage(err.response.data.items);
        setError(err.response.data.message);
      } else {
        setError(getApiErrorMessage(err, "Can't save the slip."));
      }
    } finally {
      setSaving(false);
    }
  }

  const isIn = form.type === MovementType.IN;
  const hasLines = form.lines.length > 0;
  const noteRequired = form.reason === SlipReason.OTHER;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Stock in / out</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Record goods coming in or going out. Each item on the slip becomes a
            record in Stock history.
          </p>
        </div>
      </div>

      {saved && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden />
          <span>
            Saved {saved.type === MovementType.IN ? "stock in" : "stock out"}:{" "}
            {saved.items} {saved.items === 1 ? "item" : "items"},{" "}
            {saved.type === MovementType.IN ? "+" : "−"}
            {saved.units} {saved.units === 1 ? "unit" : "units"}.
          </span>
          <Link
            to={`/inventory/history?type=${saved.type}`}
            className="ml-auto font-medium"
          >
            View in history
          </Link>
        </div>
      )}
      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {/* --- Thông tin phiếu --- */}
        <div className="card mb-4">
          <div className="card-body grid gap-4 md:grid-cols-[auto_220px_1fr] md:items-start">
            <div className="field mb-0">
              <span className="label">Type</span>
              <div
                className="segmented"
                role="radiogroup"
                aria-label="Slip type"
              >
                {SLIP_TYPES.map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={form.type === value}
                    className={`inline-flex items-center gap-2 ${form.type === value ? "is-active" : ""}`}
                    disabled={saving}
                    onClick={() => form.setType(value)}
                  >
                    <Icon className="size-4" aria-hidden />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field mb-0">
              <label htmlFor="slip-reason" className="label label-required">
                Reason
              </label>
              <select
                id="slip-reason"
                className="input"
                value={form.reason}
                disabled={saving}
                onChange={(e) =>
                  form.changeReason(e.target.value as SlipReason)
                }
              >
                {REASONS_BY_SLIP_TYPE[form.type].map((r) => (
                  <option key={r} value={r}>
                    {SLIP_REASON_LABEL[r]}
                  </option>
                ))}
              </select>
            </div>

            <div className="field mb-0">
              <label
                htmlFor="slip-note"
                className={`label ${noteRequired ? "label-required" : ""}`}
              >
                Note
              </label>
              <input
                id="slip-note"
                className={`input ${form.errors.note ? "input-error" : ""}`}
                placeholder={
                  isIn
                    ? "e.g. Supplier invoice #HD-1024"
                    : "e.g. Broken during delivery"
                }
                maxLength={200}
                value={form.note}
                disabled={saving}
                aria-invalid={Boolean(form.errors.note)}
                onChange={(e) => form.changeNote(e.target.value)}
              />
              {form.errors.note ? (
                <p className="field-error">{form.errors.note}</p>
              ) : (
                <p className="hint">
                  {noteRequired
                    ? 'Required when the reason is "Other".'
                    : "Optional."}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* --- Các dòng --- */}
        <div className="card">
          <div className="card-header flex items-center gap-2">
            <h2 className="text-base font-semibold">Items</h2>
            {hasLines && (
              <span className="text-sm text-fg-muted">
                {form.lines.length} {form.lines.length === 1 ? "item" : "items"}{" "}
                · {form.totalUnits} {form.totalUnits === 1 ? "unit" : "units"}
              </span>
            )}
          </div>
          <div className="toolbar">
            <div className="flex-1">
              <VariantPicker
                inputRef={pickerRef}
                onPick={handlePick}
                disabled={saving}
              />
              <p className="hint">
                ↑↓ to choose · Enter to add, then Enter again after the
                quantity. Adding the same item again adds +1.
              </p>
            </div>
          </div>

          {hasLines ? (
            <SlipLinesTable
              type={form.type}
              lines={form.lines}
              errors={form.errors.byLine}
              qtyRefs={qtyRefs}
              disabled={saving}
              onQuantityChange={form.setQuantity}
              onRemove={form.removeLine}
              onQuantityEnter={() => pickerRef.current?.focus()}
            />
          ) : (
            <EmptyState
              icon={PackagePlus}
              title="No items yet"
              description={
                form.errors.lines ?? "Search above to add the first item."
              }
            />
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line p-4">
            {hasLines && (
              <Button variant="ghost" disabled={saving} onClick={form.reset}>
                Clear slip
              </Button>
            )}
            <Button
              type="submit"
              variant={hasLines ? "primary" : "secondary"}
              disabled={!hasLines}
              loading={saving}
            >
              {isIn ? (
                <ArrowDownToLine className="size-4" aria-hidden />
              ) : (
                <ArrowUpFromLine className="size-4" aria-hidden />
              )}
              {isIn ? "Save stock in" : "Save stock out"}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}
