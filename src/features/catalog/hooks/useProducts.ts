import { useCallback, useEffect, useState } from "react";
import { isCancel } from "axios";
import type { PageResponse } from "@/lib/apiTypes";
import { getApiErrorMessage } from "@/utils";
import { productApi } from "../api/productApi";
import type { Product, ProductQuery } from "../types/product";

interface UseProductsResult {
  data: PageResponse<Product> | null;
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

interface ProductsResult {
  key: string;
  data?: PageResponse<Product>;
  error?: string;
}

/**
 * Tải danh sách sản phẩm mỗi khi query đổi.
 * Đổi bộ lọc liên tục → huỷ request cũ (AbortController) để kết quả cũ không đè kết quả mới.
 */
export function useProducts(query: ProductQuery): UseProductsResult {
  const [result, setResult] = useState<ProductsResult | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Gộp query thành 1 chuỗi để useEffect so sánh theo giá trị, không theo object mới mỗi lần render
  const queryKey = JSON.stringify(query);
  const requestKey = `${queryKey}#${reloadKey}`;
  const isCurrent = result?.key === requestKey;

  useEffect(() => {
    const controller = new AbortController();

    productApi
      .getAll(JSON.parse(queryKey) as ProductQuery, controller.signal)
      .then((res) => setResult({ key: requestKey, data: res }))
      .catch((err: unknown) => {
        if (isCancel(err)) return; // request bị huỷ do query mới → bỏ qua
        setResult({
          key: requestKey,
          error: getApiErrorMessage(
            err,
            "Can't load products. Please try again.",
          ),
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
