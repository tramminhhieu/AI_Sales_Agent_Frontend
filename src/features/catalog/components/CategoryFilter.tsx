import { useCategories } from "../hooks/useCategories";

interface CategoryFilterProps {
  /** "" = tất cả danh mục */
  value: string;
  onChange: (categoryId: string) => void;
}

/** Dropdown lọc danh mục. Tự tải danh sách danh mục từ API. */
export function CategoryFilter({ value, onChange }: CategoryFilterProps) {
  const { categories } = useCategories();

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
