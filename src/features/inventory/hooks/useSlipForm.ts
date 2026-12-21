import { useState } from "react";
import {
  MovementType,
  REASONS_BY_SLIP_TYPE,
  SlipReason,
  type SlipType,
} from "../types/enums";
import type { StockLevelRow, StockSlipRequest } from "../types/inventory";

/** 1 dòng trên phiếu. quantity giữ dạng chuỗi để ô nhập có thể tạm thời rỗng. */
export interface SlipLine {
  row: StockLevelRow;
  quantity: string;
}

export interface SlipErrors {
  /** Lỗi chung của phần danh sách (vd chưa có dòng nào). */
  lines?: string;
  note?: string;
  /** Lỗi theo từng dòng, key = variantId. */
  byLine: Record<string, string>;
}

const NO_ERRORS: SlipErrors = { byLine: {} };
const MAX_LINES = 200;

/** Tồn kho sau khi lưu dòng này (có thể âm với phiếu xuất → báo lỗi). */
export function stockAfter(type: SlipType, line: SlipLine): number | null {
  const qty = Number(line.quantity);
  if (line.quantity === "" || !Number.isFinite(qty)) return null;
  return type === MovementType.IN ? line.row.stock + qty : line.row.stock - qty;
}

/**
 * Toàn bộ state + kiểm tra của form phiếu nhập/xuất (giống cách tách useProductForm).
 * Không có useEffect nào ở đây: mọi thay đổi đều xảy ra trong event handler.
 */
export function useSlipForm() {
  const [type, setTypeState] = useState<SlipType>(MovementType.IN);
  const [reason, setReason] = useState<SlipReason>(SlipReason.RESTOCK);
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<SlipLine[]>([]);
  const [errors, setErrors] = useState<SlipErrors>(NO_ERRORS);

  /** Đổi loại phiếu: lý do quay về mặc định của loại mới, giữ nguyên các dòng. */
  function setType(next: SlipType) {
    setTypeState(next);
    setReason(REASONS_BY_SLIP_TYPE[next][0]);
    setErrors(NO_ERRORS);
  }

  /** Thêm 1 biến thể. Đã có trên phiếu → cộng thêm 1 (quét mã vạch 3 lần = 3 cái). */
  function addRow(row: StockLevelRow): "added" | "incremented" | "full" {
    const existing = lines.find((l) => l.row.variantId === row.variantId);
    if (!existing && lines.length >= MAX_LINES) return "full";
    setLines((prev) =>
      existing
        ? prev.map((l) =>
            l.row.variantId === row.variantId
              ? { ...l, quantity: String((Number(l.quantity) || 0) + 1) }
              : l,
          )
        : [...prev, { row, quantity: "1" }],
    );
    setErrors((prev) => ({ ...prev, lines: undefined }));
    return existing ? "incremented" : "added";
  }

  function setQuantity(variantId: string, quantity: string) {
    setLines((prev) =>
      prev.map((l) => (l.row.variantId === variantId ? { ...l, quantity } : l)),
    );
    clearLineError(variantId);
  }

  function removeLine(variantId: string) {
    setLines((prev) => prev.filter((l) => l.row.variantId !== variantId));
    clearLineError(variantId);
  }

  function clearLineError(variantId: string) {
    setErrors((prev) => {
      if (!prev.byLine[variantId]) return prev;
      const byLine = { ...prev.byLine };
      delete byLine[variantId];
      return { ...prev, byLine };
    });
  }

  function changeNote(value: string) {
    setNote(value);
    if (errors.note) setErrors((prev) => ({ ...prev, note: undefined }));
  }

  function changeReason(value: SlipReason) {
    setReason(value);
    if (errors.note) setErrors((prev) => ({ ...prev, note: undefined }));
  }

  /** Kiểm tra ở FE cho nhanh; BE vẫn kiểm tra lại (nhất là "đủ hàng để xuất"). */
  function validate(): boolean {
    const next: SlipErrors = { byLine: {} };
    if (lines.length === 0) next.lines = "Add at least 1 item.";
    if (reason === SlipReason.OTHER && !note.trim())
      next.note = 'Please add a note when the reason is "Other".';
    for (const line of lines) {
      const qty = Number(line.quantity);
      if (line.quantity === "" || !Number.isInteger(qty) || qty <= 0) {
        next.byLine[line.row.variantId] =
          "Enter a whole number greater than 0.";
      } else if (type === MovementType.OUT && qty > line.row.stock) {
        next.byLine[line.row.variantId] = `Only ${line.row.stock} in stock.`;
      }
    }
    setErrors(next);
    return !next.lines && !next.note && Object.keys(next.byLine).length === 0;
  }

  /**
   * BE báo phiếu xuất thiếu hàng (409): cập nhật tồn kho mới nhất cho các dòng đó
   * và hiện lỗi ngay dưới dòng. Giữ nguyên số lượng người dùng đã nhập để họ tự sửa.
   */
  function applyShortage(
    items: { variantId: string; message: string; currentStock: number }[],
  ) {
    const byId = new Map(items.map((x) => [x.variantId, x]));
    setLines((prev) =>
      prev.map((l) => {
        const s = byId.get(l.row.variantId);
        return s ? { ...l, row: { ...l.row, stock: s.currentStock } } : l;
      }),
    );
    setErrors({
      byLine: Object.fromEntries(items.map((x) => [x.variantId, x.message])),
    });
  }

  function reset() {
    setLines([]);
    setNote("");
    setReason(REASONS_BY_SLIP_TYPE[type][0]);
    setErrors(NO_ERRORS);
  }

  function toRequest(): StockSlipRequest {
    return {
      type,
      reason,
      note: note.trim(),
      items: lines.map((l) => ({
        variantId: l.row.variantId,
        quantity: Number(l.quantity),
      })),
    };
  }

  const totalUnits = lines.reduce(
    (sum, l) => sum + (Number(l.quantity) > 0 ? Number(l.quantity) : 0),
    0,
  );

  return {
    type,
    reason,
    note,
    lines,
    errors,
    totalUnits,
    setType,
    changeReason,
    changeNote,
    addRow,
    setQuantity,
    removeLine,
    validate,
    applyShortage,
    reset,
    toRequest,
  };
}
