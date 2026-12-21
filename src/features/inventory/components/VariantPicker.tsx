import {
  useEffect,
  useId,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { Loader2, Package, ScanLine } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { inventoryApi } from "../api/inventoryApi";
import type { StockLevelRow } from "../types/inventory";
import { StockQuantity } from "./StockQuantity";

const MAX_SUGGESTIONS = 8;

/** Tìm biến thể đang bán theo tên / SKU / giá trị tuỳ chọn. */
const searchVariants = (
  q: string,
  signal?: AbortSignal,
): Promise<StockLevelRow[]> =>
  inventoryApi
    .getLevels({ q, page: 0, size: MAX_SUGGESTIONS }, signal)
    .then((r) => r.content);

/** Kết quả gợi ý + chữ đã dùng để tìm ra nó (để biết kết quả có còn khớp với chữ đang gõ không). */
interface Suggestions {
  q: string | null;
  rows: StockLevelRow[];
}
const NO_SUGGESTIONS: Suggestions = { q: null, rows: [] };

/** Gõ đúng SKU (hoặc máy quét đọc mã vạch) → chọn luôn biến thể đó. */
function exactSku(rows: StockLevelRow[], text: string) {
  return rows.find((r) => r.sku.toLowerCase() === text.toLowerCase());
}

function variantLabel(row: StockLevelRow) {
  return row.optionValues.length ? row.optionValues.join(" / ") : null;
}

interface VariantPickerProps {
  onPick: (row: StockLevelRow) => void;
  /** Trang cha giữ ref để đưa con trỏ về đây sau khi nhập xong số lượng. */
  inputRef: RefObject<HTMLInputElement | null>;
  disabled?: boolean;
}

/**
 * Ô thêm nhanh (combobox): gõ tên / SKU / giá trị tuỳ chọn → ↑↓ chọn → Enter thêm vào phiếu.
 * Máy quét mã vạch "gõ" SKU rồi tự nhấn Enter, nên dùng được luôn mà không cần code thêm.
 */
export function VariantPicker({
  onPick,
  inputRef,
  disabled,
}: VariantPickerProps) {
  const listId = useId();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [miss, setMiss] = useState<string | null>(null);
  const [searchingNow, setSearchingNow] = useState(false);

  const q = useDebounce(text.trim(), 250);
  const [suggestions, setSuggestions] = useState<Suggestions>(NO_SUGGESTIONS);

  // Gọi API khi chữ (đã debounce) đổi. setState CHỈ nằm trong .then() (bất đồng bộ),
  // không gọi đồng bộ trong thân effect → không vi phạm react-hooks/set-state-in-effect.
  useEffect(() => {
    if (!q) return;
    const controller = new AbortController();
    searchVariants(q, controller.signal).then(
      (rows) => setSuggestions({ q, rows }),
      () => {
        if (!controller.signal.aborted) setSuggestions({ q, rows: [] });
      },
    );
    return () => controller.abort(); // gõ tiếp → huỷ request cũ
  }, [q]);

  // isLoading suy ra từ state, không cần state riêng: có chữ mà kết quả chưa phải của chữ đó → đang tải
  const isLoading = q !== "" && suggestions.q !== q;
  const results =
    q !== "" && suggestions.q === q ? suggestions.rows : NO_SUGGESTIONS.rows;
  // Kết quả đang hiện có đúng là của chữ đang gõ không (debounce chưa xong thì chưa)
  const isFresh = q === text.trim() && !isLoading;

  // Có kết quả mới → đưa dòng được chọn về đầu (điều chỉnh lúc render, không dùng effect).
  // So sánh `suggestions` (giữ nguyên tham chiếu giữa các lần render), KHÔNG so `results`
  // (mảng có thể được tạo mới mỗi lần render → so luôn khác → render vô hạn).
  const [prevSuggestions, setPrevSuggestions] = useState(suggestions);
  if (prevSuggestions !== suggestions) {
    setPrevSuggestions(suggestions);
    setActive(0);
  }

  function pick(row: StockLevelRow) {
    onPick(row);
    setText("");
    setOpen(false);
    setMiss(null);
  }

  /** Enter khi kết quả chưa về kịp (máy quét gõ rất nhanh) → tìm ngay, không chờ debounce. */
  async function pickImmediately(value: string) {
    setSearchingNow(true);
    try {
      const rows = await searchVariants(value);
      const row =
        exactSku(rows, value) ?? (rows.length === 1 ? rows[0] : undefined);
      if (row) pick(row);
      else if (rows.length)
        setOpen(true); // nhiều kết quả → để người dùng chọn
      else setMiss(value);
    } catch {
      setMiss(value);
    } finally {
      setSearchingNow(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!results.length) return;
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault(); // ô này nằm trong <form>: không để Enter lưu cả phiếu
      const value = text.trim();
      if (!value || searchingNow) return;
      if (!isFresh) return void pickImmediately(value);
      const row = exactSku(results, value) ?? results[active];
      if (row) pick(row);
      else setMiss(value);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showList = open && text.trim() !== "";
  const busy = (isLoading && q !== "") || searchingNow;

  return (
    <div className="relative">
      <ScanLine
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
        aria-hidden
      />
      <input
        ref={inputRef}
        className="input pr-9 pl-9"
        placeholder="Type a product name or SKU… or scan a barcode, then press Enter"
        value={text}
        disabled={disabled}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          showList && results[active] ? `${listId}-${active}` : undefined
        }
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          setMiss(null);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
      />
      {busy && (
        <Loader2
          className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-fg-muted"
          aria-hidden
        />
      )}

      {miss && (
        <p className="field-error" role="alert">
          No item on sale matches “{miss}”.
        </p>
      )}

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="menu right-auto left-0 max-h-80 w-full overflow-y-auto"
        >
          {results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-fg-muted">
              {busy || !isFresh ? "Searching…" : "No matching items."}
            </li>
          ) : (
            results.map((r, i) => {
              const label = variantLabel(r);
              return (
                <li
                  key={r.variantId}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className={`menu-item flex items-center gap-3 ${i === active ? "bg-surface-hover" : ""}`}
                  // mousedown (không phải click) + preventDefault: chọn xong ô nhập không bị mất focus
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(r);
                  }}
                  onMouseEnter={() => setActive(i)}
                >
                  <div className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-sm border border-line bg-surface-hover text-fg-muted">
                    {r.imageUrl ? (
                      <img
                        src={r.imageUrl}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      <Package className="size-4" aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{r.productName}</div>
                    <div className="truncate text-xs text-fg-muted">
                      {label && <>{label} · </>}
                      {r.sku}
                    </div>
                  </div>
                  <StockQuantity level={r.stockLevel} quantity={r.stock} />
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
