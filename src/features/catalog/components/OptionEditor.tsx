import { useState, type KeyboardEvent } from "react";
import { Lock, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MAX_PRODUCT_OPTIONS } from "../types/product";
import type { OptionDraft, ProductFormState } from "../hooks/useProductForm";

/** Gợi ý tên tuỳ chọn hay dùng (vẫn gõ tên khác được). */
const NAME_SUGGESTIONS = [
  "Size",
  "Color",
  "Capacity",
  "Weight",
  "Scent",
  "Material",
  "Type",
];

type Props = Pick<
  ProductFormState,
  | "options"
  | "canAddOption"
  | "onlyAdd"
  | "addOption"
  | "removeOption"
  | "renameOption"
  | "addValue"
  | "removeValue"
  | "errors"
>;

/** Card "Options": tối đa 2 loại tuỳ chọn, mỗi loại có danh sách giá trị dạng chip. */
export function OptionEditor(props: Props) {
  const { options, canAddOption, onlyAdd, addOption, errors } = props;

  return (
    <section className="card">
      <div className="card-header">
        <h3>Options</h3>
        <span className="ml-auto text-xs text-fg-muted">
          Up to {MAX_PRODUCT_OPTIONS}
        </span>
      </div>
      <div className="card-body flex flex-col gap-4">
        {options.length === 0 && (
          <p className="text-sm text-fg-secondary">
            No options — this product has one price and one stock. Add an option
            if it comes in different sizes, colors, capacities…
          </p>
        )}

        {onlyAdd && (
          <div className="alert alert-info mb-0">
            <Lock className="size-4 shrink-0" aria-hidden />
            <span>
              This product is already in orders, so its{" "}
              <b>existing options and values are locked</b> to keep old orders
              correct. You can still add new values, and change the name, price,
              SKU and description.
            </span>
          </div>
        )}

        {options.map((option, index) => (
          <OptionRow
            key={option.uid}
            option={option}
            index={index}
            error={errors.options?.[option.uid]}
            {...props}
          />
        ))}

        {canAddOption && (
          <div>
            <Button size="sm" onClick={addOption}>
              <Plus className="size-4" aria-hidden />
              {options.length === 0
                ? "Add option (e.g. Size, Color)"
                : "Add another option"}
            </Button>
          </div>
        )}
      </div>

      <datalist id="option-name-suggestions">
        {NAME_SUGGESTIONS.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
    </section>
  );
}

function OptionRow({
  option,
  index,
  error,
  removeOption,
  renameOption,
  addValue,
  removeValue,
}: Props & { option: OptionDraft; index: number; error?: string }) {
  const [draft, setDraft] = useState("");
  const [valueError, setValueError] = useState<string | null>(null);

  function commit() {
    const err = addValue(option.uid, draft);
    if (err) setValueError(err);
    else {
      setDraft("");
      setValueError(null);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    // Enter hoặc dấu phẩy → thêm giá trị. Backspace khi ô trống → xoá giá trị cuối (nếu không bị khoá).
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit();
    } else if (e.key === "Backspace" && !draft && option.values.length > 0) {
      removeValue(option.uid, option.values[option.values.length - 1]);
    }
  }

  const message = error || valueError;

  return (
    <div
      className={`rounded-md border p-3 ${message ? "border-danger-border" : "border-line"}`}
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="text-xs font-medium tracking-wide text-fg-muted uppercase">
          Option {index + 1}
        </span>
        {option.locked ? (
          <Lock className="ml-auto size-4 text-fg-muted" aria-label="Locked" />
        ) : (
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto text-danger-text"
            onClick={() => removeOption(option.uid)}
            aria-label={`Remove option ${option.name || index + 1}`}
          >
            <Trash2 className="size-4" aria-hidden />
            Remove
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
        <div>
          <label className="label" htmlFor={`${option.uid}-name`}>
            Name
          </label>
          <input
            id={`${option.uid}-name`}
            className="input"
            list="option-name-suggestions"
            value={option.name}
            readOnly={option.locked}
            onChange={(e) => renameOption(option.uid, e.target.value)}
            placeholder="e.g. Size"
          />
        </div>

        <div>
          <label className="label" htmlFor={`${option.uid}-values`}>
            Values
          </label>
          {/* Trông như 1 ô input chứa các chip; bấm vào đâu cũng focus ô gõ */}
          <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2 py-1.5 focus-within:border-primary focus-within:ring-3 focus-within:ring-focus">
            {option.values.map((value) => {
              const locked = option.lockedValues.includes(value);
              return (
                <span
                  key={value}
                  className="inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-sm text-primary-text"
                >
                  {value}
                  {!locked && (
                    <button
                      type="button"
                      className="cursor-pointer rounded-full hover:bg-surface"
                      onClick={() => removeValue(option.uid, value)}
                      aria-label={`Remove ${value}`}
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  )}
                </span>
              );
            })}
            <input
              id={`${option.uid}-values`}
              className="min-w-32 flex-1 border-0 bg-transparent px-1 text-base outline-none focus-visible:ring-0"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setValueError(null);
              }}
              onKeyDown={handleKeyDown}
              onBlur={() => draft.trim() && commit()}
              placeholder={
                option.values.length ? "Add value…" : "e.g. 350 ml, then Enter"
              }
            />
          </div>
          {message ? (
            <p className="field-error">{message}</p>
          ) : (
            <p className="hint">
              Press Enter or comma after each value. Include the unit, e.g. "500
              ml", "1 kg".
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
