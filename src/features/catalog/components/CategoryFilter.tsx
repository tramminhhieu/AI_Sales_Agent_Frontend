import { useEffect, useState } from "react";
import { categoryApi } from "../api/categoryApi";
import type { Category } from "../types/category";

interface CategoryFilterProps {
  /** "" = tất cả danh mục */
  value: string;
  onChange: (categoryId: string) => void;
}

/** Dropdown lọc danh mục. Tự tải danh sách danh mục từ API. */
export function CategoryFilter({ value, onChange }: CategoryFilterProps) {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let cancelled = false;
    categoryApi
      .getAll()
      .then((list) => !cancelled && setCategories(list))
      .catch(() => {
        /* lỗi thì dropdown chỉ còn "All categories", danh sách sản phẩm vẫn dùng được */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <select
      className="input w-48"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Category"
    >
      <option value="">All categories</option>
      {categories.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
