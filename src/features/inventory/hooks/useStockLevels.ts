import { useCallback, useEffect, useState } from "react";
import { isCancel } from "axios";
import { getApiErrorMessage } from "@/utils";
import { inventoryApi } from "../api/inventoryApi";
import type { StockLevelPage, StockLevelQuery } from "../types/inventory";

interface StockLevelsResult {
  key: string;
  data?: StockLevelPage;
  error?: string;
}

/** Tải 1 trang tồn kho. Đổi bộ lọc liên tục → huỷ request cũ (giống useProducts). */
export function useStockLevels(query: StockLevelQuery) {
  const [result, setResult] = useState<StockLevelsResult | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const queryKey = JSON.stringify(query);
  const requestKey = `${queryKey}#${reloadKey}`;
  const isCurrent = result?.key === requestKey;

  useEffect(() => {
    const controller = new AbortController();
    inventoryApi
      .getLevels(JSON.parse(queryKey) as StockLevelQuery, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((err: unknown) => {
        if (isCancel(err)) return;
        setResult({
          key: requestKey,
          error: getApiErrorMessage(err, "Can't load stock levels."),
        });
      });
    return () => controller.abort();
  }, [queryKey, requestKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return {
    data: result?.data ?? null,
    isLoading: !isCurrent,
    error: isCurrent ? (result?.error ?? null) : null,
    reload,
  };
}
