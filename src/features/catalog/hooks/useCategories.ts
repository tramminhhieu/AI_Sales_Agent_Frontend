import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "@/utils";
import { categoryApi } from "../api/categoryApi";
import type { Category } from "../types/category";

interface UseCategoriesResult {
  categories: Category[];
  isLoading: boolean;
  error: string | null;
  /** Gọi lại API, vd sau khi thêm/sửa/xoá. */
  reload: () => void;
}

interface CategoriesResult {
  key: number;
  categories?: Category[];
  error?: string;
}

/** Tải danh sách danh mục. Dùng cho trang Categories và dropdown lọc ở trang Products. */
export function useCategories(): UseCategoriesResult {
  const [result, setResult] = useState<CategoriesResult | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const isCurrent = result?.key === reloadKey;

  useEffect(() => {
    let cancelled = false;
    categoryApi
      .getAll()
      .then((list) => {
        if (!cancelled) setResult({ key: reloadKey, categories: list });
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setResult({
            key: reloadKey,
            error: getApiErrorMessage(err, "Can't load categories."),
          });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return {
    categories: result?.categories ?? [],
    isLoading: !isCurrent,
    error: isCurrent ? (result?.error ?? null) : null,
    reload,
  };
}
