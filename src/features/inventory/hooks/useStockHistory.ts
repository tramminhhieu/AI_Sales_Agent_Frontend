import { useCallback, useEffect, useState } from "react";
import { isCancel } from "axios";
import type { PageResponse } from "@/lib/apiTypes";
import { getApiErrorMessage } from "@/utils";
import { inventoryApi } from "../api/inventoryApi";
import type { MovementQuery, StockMovement } from "../types/inventory";

interface Result {
  /** Kết quả này thuộc về yêu cầu nào. Khác requestKey hiện tại = đang tải. */
  key: string;
  data: PageResponse<StockMovement> | null;
  error: string | null;
}

/** Tải 1 trang lịch sử kho theo bộ lọc. */
export function useStockHistory(query: MovementQuery) {
  const [reloadCount, setReloadCount] = useState(0);
  const queryKey = JSON.stringify(query);
  const requestKey = `${reloadCount}|${queryKey}`;

  // KHÔNG có isLoading riêng: chỉ lưu "kết quả của yêu cầu nào"
  const [result, setResult] = useState<Result>({
    key: "",
    data: null,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    inventoryApi
      .getHistory(JSON.parse(queryKey) as MovementQuery, controller.signal)
      .then((data) => {
        // setState trong .then() → hợp lệ (không phải "đồng bộ trong effect")
        setResult({ key: requestKey, data, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isCancel(err)) return;
        setResult((prev) => ({
          key: requestKey,
          data: prev.data, // giữ dữ liệu cũ để trang không trắng xoá
          error: getApiErrorMessage(err, "Can't load stock history."),
        }));
      });
    return () => controller.abort();
  }, [queryKey, requestKey]);

  const reload = useCallback(() => setReloadCount((n) => n + 1), []);

  return {
    data: result.data,
    // TÍNH ra, không lưu: kết quả đang giữ thuộc yêu cầu cũ → đang tải
    isLoading: result.key !== requestKey,
    error: result.key === requestKey ? result.error : null,
    reload,
  };
}
