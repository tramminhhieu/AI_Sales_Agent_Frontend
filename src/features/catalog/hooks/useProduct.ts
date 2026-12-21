import { useCallback, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { getApiErrorMessage } from "@/utils";
import { productApi } from "../api/productApi";
import type { Product } from "../types/product";

interface UseProductResult {
  product: Product | null;
  isLoading: boolean;
  /** true khi BE trả 404 → trang hiện "không tìm thấy" thay vì báo lỗi chung. */
  notFound: boolean;
  error: string | null;
  reload: () => void;
  /** Thay bằng bản mới BE trả về (vd sau khi dừng bán) → không cần gọi lại API. */
  setProduct: (product: Product) => void;
}

/** Tải 1 sản phẩm theo id. Đổi id (bấm sang sản phẩm khác) → tự tải lại. */
export function useProduct(id: string): UseProductResult {
  const [product, setProduct] = useState<Product | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Kết quả của lần tải gần nhất, gắn với (id, reloadKey) đã sinh ra nó
  const requestKey = `${id}#${reloadKey}`;
  const [outcome, setOutcome] = useState<{
    key: string;
    notFound: boolean;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    productApi
      .getById(id)
      .then((p) => {
        if (cancelled) return;
        setProduct(p);
        setOutcome({ key: requestKey, notFound: false, error: null });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isAxiosError(err) && err.response?.status === 404)
          setOutcome({ key: requestKey, notFound: true, error: null });
        else
          setOutcome({
            key: requestKey,
            notFound: false,
            error: getApiErrorMessage(err, "Can't load this product."),
          });
      });
    return () => {
      cancelled = true;
    };
  }, [id, requestKey]);

  const isCurrent = outcome?.key === requestKey;
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return {
    product,
    isLoading: !isCurrent,
    notFound: isCurrent && outcome.notFound,
    error: isCurrent ? outcome.error : null,
    reload,
    setProduct,
  };
}
