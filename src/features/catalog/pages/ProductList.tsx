import { Link, useSearchParams, useNavigate } from "react-router";
import { AlertCircle, Eye, Package, Plus, SearchX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Loading } from "@/components/ui/Loading";
import { Pagination } from "@/components/ui/Pagination";
import { Table, type Column } from "@/components/ui/Table";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency, formatDate, formatRelativeTime } from "@/utils";
import { ProductFilters } from "../components/ProductFilters";
import { ProductStatusBadge } from "../components/ProductStatusBadge";
import { StockBadge } from "../components/StockBadge";
import { useProducts } from "../hooks/useProducts";
import { ProductStatus, StockLevel } from "../types/enums";
import type { Product, ProductFilter } from "../types/product";

const PAGE_SIZE = 10;

/** Chỉ nhận giá trị hợp lệ từ URL (người dùng có thể tự sửa URL thành ?status=abc). */
function pick<T extends string>(
  value: string | null,
  allowed: Record<string, T>,
): T | undefined {
  return Object.values(allowed).includes(value as T) ? (value as T) : undefined;
}

/**
 * Bộ lọc + số trang nằm trên URL (?q=noi&status=ACTIVE&page=1)
 * → F5 hay gửi link cho đồng nghiệp vẫn giữ nguyên kết quả đang xem.
 */
function useProductSearchParams() {
  const [params, setParams] = useSearchParams();

  const filter: ProductFilter = {
    q: params.get("q") || undefined,
    categoryId: params.get("categoryId") || undefined,
    status: pick(params.get("status"), ProductStatus),
    stockLevel: pick(params.get("stockLevel"), StockLevel),
  };
  // URL đếm từ 1, API đếm từ 0. "?page=abc" hay "?page=-3" → trang đầu
  const rawPage = Number(params.get("page"));
  const page = Number.isInteger(rawPage) && rawPage > 1 ? rawPage - 1 : 0;

  function setFilter(next: ProductFilter) {
    const sp = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => v && sp.set(k, v));
    setParams(sp, { replace: true }); // đổi bộ lọc → về trang 1
  }

  function setPage(nextPage: number) {
    const sp = new URLSearchParams(params);
    if (nextPage === 0) sp.delete("page");
    else sp.set("page", String(nextPage + 1));
    setParams(sp);
  }

  return { filter, page, setFilter, setPage };
}

const columns: Column<Product>[] = [
  {
    key: "product",
    header: "Product",
    render: (p) => (
      <div className="flex items-center gap-3">
        <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-sm border border-line bg-surface-hover text-fg-muted">
          {p.imageUrl ? (
            <img src={p.imageUrl} alt="" className="size-full object-cover" />
          ) : (
            <Package className="size-4" aria-hidden />
          )}
        </div>
        <div className="min-w-0">
          <div className="font-medium">{p.name}</div>
          <div className="text-xs text-fg-muted">
            {p.options.length > 0
              ? `${p.variants.length} variants · ${p.options.map((o) => o.name).join(", ")}`
              : p.variants[0]?.sku}
          </div>
        </div>
      </div>
    ),
  },
  { key: "category", header: "Category", render: (p) => p.categoryName },
  {
    key: "price",
    header: "Price",
    numeric: true,
    className: "whitespace-nowrap",
    render: (p) =>
      p.minPrice === p.maxPrice
        ? formatCurrency(p.minPrice)
        : `${formatCurrency(p.minPrice)} – ${formatCurrency(p.maxPrice)}`,
  },
  {
    key: "stock",
    header: "Stock",
    numeric: true,
    render: (p) => <StockBadge level={p.stockLevel} quantity={p.totalStock} />,
  },
  {
    key: "status",
    header: "Status",
    render: (p) => <ProductStatusBadge status={p.status} />,
  },
  {
    key: "updated",
    header: "Last updated",
    className: "whitespace-nowrap",
    render: (p) => (
      <span className="text-sm text-fg-muted" title={formatDate(p.updatedAt)}>
        {formatRelativeTime(p.updatedAt)}
      </span>
    ),
  },
];

export default function ProductList() {
  const { user } = useAuth();
  const canEdit = Boolean(user?.permissions.editProducts);
  const navigate = useNavigate();

  const { filter, page, setFilter, setPage } = useProductSearchParams();
  const { data, isLoading, error, reload } = useProducts({
    ...filter,
    page,
    size: PAGE_SIZE,
  });
  const hasFilter = Boolean(
    filter.q || filter.categoryId || filter.status || filter.stockLevel,
  );

  function renderBody() {
    if (error) {
      return (
        <div className="p-4">
          <div className="alert alert-danger mb-0" role="alert">
            <AlertCircle className="size-4 shrink-0" aria-hidden />
            <span>{error}</span>
            <Button size="sm" className="ml-auto" onClick={reload}>
              Try again
            </Button>
          </div>
        </div>
      );
    }
    // Lần tải đầu: chưa có gì để hiện
    if (!data) return <Loading label="Loading products…" />;

    if (data.content.length === 0) {
      // Có sản phẩm nhưng số trang trên URL vượt quá tổng số trang
      if (data.totalElements > 0) {
        return (
          <EmptyState
            icon={SearchX}
            title="This page is empty"
            action={
              <Button onClick={() => setPage(0)}>Go to first page</Button>
            }
          />
        );
      }
      return hasFilter ? (
        <EmptyState
          icon={SearchX}
          title="No products match your search"
          description="Try another name, SKU or filter."
          action={<Button onClick={() => setFilter({})}>Clear filters</Button>}
        />
      ) : (
        <EmptyState
          icon={Package}
          title="No products yet"
          description="Add your first product so the AI can answer customers."
          action={
            canEdit && (
              <Link to="/products/new" className="btn hover:no-underline">
                <Plus className="size-4" aria-hidden />
                Add product
              </Link>
            )
          }
        />
      );
    }

    // Đã có dữ liệu cũ mà đang tải trang/bộ lọc mới → làm mờ thay vì nháy trắng
    return (
      <div
        className={`transition-opacity ${isLoading ? "pointer-events-none opacity-60" : ""}`}
        aria-busy={isLoading}
      >
        <Table
          columns={columns}
          rows={data.content}
          getRowKey={(p) => p.id}
          onRowClick={(p) => navigate(`/products/${p.id}`)}
        />{" "}
        <Pagination
          page={data.page}
          size={data.size}
          totalElements={data.totalElements}
          totalPages={data.totalPages}
          onChange={setPage}
        />
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p className="mt-1 text-sm text-fg-muted">
            The AI answers customers using this data.
          </p>
        </div>
        {canEdit && (
          <Link
            to="/products/new"
            className="btn btn-primary ml-auto hover:no-underline"
          >
            <Plus className="size-4" aria-hidden />
            Add product
          </Link>
        )}
      </div>

      {!canEdit && (
        <div className="alert alert-info">
          <Eye className="size-4 shrink-0" aria-hidden />
          <span>
            View only. Ask the shop owner for the "Edit products" right to add
            or change products.
          </span>
        </div>
      )}

      <div className="card overflow-hidden">
        <ProductFilters filter={filter} onChange={setFilter} />
        {renderBody()}
      </div>
    </>
  );
}
