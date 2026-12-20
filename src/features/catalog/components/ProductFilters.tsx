import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useDebounce } from "@/hooks/useDebounce";
import { ProductStatus, StockLevel } from "../types/enums";
import type { ProductFilter } from "../types/product";
import { CategoryFilter } from "./CategoryFilter";

interface ProductFiltersProps {
  filter: ProductFilter;
  onChange: (next: ProductFilter) => void;
}

/** Thanh công cụ: tìm kiếm + lọc danh mục, trạng thái, tồn kho. */
export function ProductFilters({ filter, onChange }: ProductFiltersProps) {
  // Ô tìm kiếm giữ giá trị riêng để gõ mượt; chỉ báo ra ngoài sau 300ms ngừng gõ
  const [search, setSearch] = useState(filter.q ?? "");
  const debouncedSearch = useDebounce(search.trim(), 300);

  useEffect(() => {
    if (debouncedSearch !== (filter.q ?? "")) {
      onChange({ ...filter, q: debouncedSearch || undefined });
    }
    // Chỉ chạy khi chữ đã debounce thay đổi, không chạy lại khi filter khác đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Bộ lọc bị đổi từ bên ngoài (nút Clear của trang, nút Back của trình duyệt)
  // → cập nhật ô tìm kiếm cho khớp URL
  const currentQ = filter.q ?? "";
  const [prevQ, setPrevQ] = useState(currentQ);
  if (currentQ !== prevQ) {
    setPrevQ(currentQ);
    if (currentQ !== debouncedSearch) setSearch(currentQ);
  }

  const hasFilter = Boolean(
    filter.q || filter.categoryId || filter.status || filter.stockLevel,
  );

  function clearAll() {
    setSearch("");
    onChange({});
  }

  return (
    <div className="toolbar">
      <div className="relative min-w-56 flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
          aria-hidden
        />
        <input
          className="input pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by product name or SKU"
          aria-label="Search products"
        />
      </div>

      <CategoryFilter
        value={filter.categoryId ?? ""}
        onChange={(categoryId) =>
          onChange({ ...filter, categoryId: categoryId || undefined })
        }
      />

      <select
        className="input w-36"
        aria-label="Status"
        value={filter.status ?? ""}
        onChange={(e) =>
          onChange({
            ...filter,
            status: (e.target.value || undefined) as ProductStatus | undefined,
          })
        }
      >
        <option value="">All status</option>
        <option value={ProductStatus.ACTIVE}>Selling</option>
        <option value={ProductStatus.HIDDEN}>Hidden</option>
      </select>

      <select
        className="input w-36"
        aria-label="Stock"
        value={filter.stockLevel ?? ""}
        onChange={(e) =>
          onChange({
            ...filter,
            stockLevel: (e.target.value || undefined) as StockLevel | undefined,
          })
        }
      >
        <option value="">All stock</option>
        <option value={StockLevel.IN_STOCK}>In stock</option>
        <option value={StockLevel.LOW}>Low stock</option>
        <option value={StockLevel.OUT}>Out of stock</option>
      </select>

      {hasFilter && (
        <Button variant="ghost" onClick={clearAll}>
          <X className="size-4" aria-hidden />
          Clear
        </Button>
      )}
    </div>
  );
}
