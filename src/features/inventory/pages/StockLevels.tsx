import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  History,
  Package,
  PackageX,
  Search,
  SearchX,
  X,
  ArrowLeftRight,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Loading } from "@/components/ui/Loading";
import { Pagination } from "@/components/ui/Pagination";
import { Table, type Column } from "@/components/ui/Table";
import { StockLevel } from "@/features/catalog/types/enums";
import { useAuth } from "@/hooks/useAuth";
import { useDebounce } from "@/hooks/useDebounce";
import { formatDate, formatRelativeTime } from "@/utils";
import { CountStockModal } from "../components/CountStockModal";
import { StockQuantity } from "../components/StockQuantity";
import { useStockLevels } from "../hooks/useStockLevels";
import type { StockLevelRow } from "../types/inventory";

const PAGE_SIZE = 20;

/** Dòng trong bảng + cờ "dòng đầu tiên của sản phẩm" để chỉ hiện tên sản phẩm 1 lần. */
type Row = StockLevelRow & { isFirstOfProduct: boolean };

const TONE = {
  neutral: { icon: "bg-surface-hover text-fg-secondary", value: "text-fg" },
  warning: {
    icon: "bg-warning-bg text-warning-text",
    value: "text-warning-text",
  },
  danger: { icon: "bg-danger-bg text-danger-text", value: "text-danger-text" },
};

/** Ô KPI có icon, bấm được → lọc nhanh theo mức tồn kho. */
function KpiCard({
  label,
  value,
  icon: Icon,
  tone,
  active,
  onClick,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: keyof typeof TONE;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`kpi flex cursor-pointer items-center gap-4 text-left transition-colors hover:bg-surface-subtle ${
        active ? "border-primary ring-3 ring-focus" : ""
      }`}
    >
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-full ${TONE[tone].icon}`}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block text-sm text-fg-muted">{label}</span>
        <span className={`kpi-value block ${TONE[tone].value}`}>{value}</span>
      </span>
    </button>
  );
}

/** /inventory – tồn kho từng biến thể của sản phẩm đang bán + kiểm kê. */
export default function StockLevels() {
  const { user } = useAuth();
  const canEdit = Boolean(user?.permissions.editProducts);

  // Bộ lọc nằm trên URL (giống trang Products): F5 vẫn giữ
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const level = Object.values(StockLevel).find(
    (l) => l === params.get("stockLevel"),
  );
  const rawPage = Number(params.get("page"));
  const page = Number.isInteger(rawPage) && rawPage > 1 ? rawPage - 1 : 0;

  const [search, setSearch] = useState(q);
  const debounced = useDebounce(search.trim(), 300);

  function setFilter(next: { q?: string; stockLevel?: StockLevel }) {
    const sp = new URLSearchParams();
    if (next.q) sp.set("q", next.q);
    if (next.stockLevel) sp.set("stockLevel", next.stockLevel);
    setParams(sp, { replace: true }); // đổi bộ lọc → về trang 1
  }

  // Gõ tìm kiếm → cập nhật URL sau 300ms (setParams là của router, không phải setState của component)
  useEffect(() => {
    if (debounced !== q)
      setFilter({ q: debounced || undefined, stockLevel: level });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const { data, isLoading, error, reload } = useStockLevels({
    q: q || undefined,
    stockLevel: level,
    page,
    size: PAGE_SIZE,
  });
  const [counting, setCounting] = useState<StockLevelRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const hasFilter = Boolean(q || level);
  const toggleLevel = (l?: StockLevel) =>
    setFilter({ q: q || undefined, stockLevel: level === l ? undefined : l });
  function clearAll() {
    setSearch("");
    setFilter({});
  }

  const rows: Row[] = (data?.content ?? []).map((r, i, arr) => ({
    ...r,
    isFirstOfProduct: i === 0 || arr[i - 1].productId !== r.productId,
  }));

  const columns: Column<Row>[] = [
    {
      key: "product",
      header: "Product",
      render: (r) => {
        const variant = r.optionValues.length
          ? r.optionNames
              .map((n, i) => `${n}: ${r.optionValues[i]}`)
              .join(" · ")
          : null;
        // Biến thể thứ 2 trở đi của cùng sản phẩm: chỉ hiện tên biến thể, thụt vào cho dễ nhìn
        if (!r.isFirstOfProduct) {
          return (
            <div className="pl-12 text-sm text-fg-secondary">{variant}</div>
          );
        }
        return (
          <div className="flex items-center gap-3">
            <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-sm border border-line bg-surface-hover text-fg-muted">
              {r.imageUrl ? (
                <img
                  src={r.imageUrl}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <Package className="size-4" aria-hidden />
              )}
            </div>
            <div className="min-w-0">
              <Link to={`/products/${r.productId}`} className="font-medium">
                {r.productName}
              </Link>
              {variant && (
                <div className="text-sm text-fg-secondary">{variant}</div>
              )}
            </div>
          </div>
        );
      },
    },
    { key: "sku", header: "SKU", render: (r) => <code>{r.sku}</code> },
    {
      key: "stock",
      header: "In stock",
      numeric: true,
      render: (r) => <StockQuantity level={r.stockLevel} quantity={r.stock} />,
    },
    {
      key: "updated",
      header: "Last change",
      className: "whitespace-nowrap",
      render: (r) => (
        <span className="text-sm text-fg-muted" title={formatDate(r.updatedAt)}>
          {formatRelativeTime(r.updatedAt)}
        </span>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-px whitespace-nowrap",
      render: (r) => (
        <div className="flex justify-end gap-1">
          <Link
            to={`/inventory/history?variantId=${r.variantId}`}
            className="btn btn-ghost btn-sm hover:no-underline"
            title="See every change of this item"
          >
            <History className="size-4" aria-hidden />
            History
          </Link>
          {canEdit && (
            <Button size="sm" onClick={() => setCounting(r)}>
              <ClipboardCheck className="size-4" aria-hidden />
              Count
            </Button>
          )}
        </div>
      ),
    },
  ];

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
    if (!data) return <Loading label="Loading stock…" />;
    if (data.content.length === 0) {
      return (
        <EmptyState
          icon={SearchX}
          title={
            hasFilter ? "No items match your search" : "No products on sale yet"
          }
          action={
            hasFilter && <Button onClick={clearAll}>Clear filters</Button>
          }
        />
      );
    }
    return (
      <div
        className={isLoading ? "pointer-events-none opacity-60" : ""}
        aria-busy={isLoading}
      >
        <Table columns={columns} rows={rows} getRowKey={(r) => r.variantId} />
        <Pagination
          page={data.page}
          size={data.size}
          totalElements={data.totalElements}
          totalPages={data.totalPages}
          onChange={(p) => {
            const sp = new URLSearchParams(params);
            if (p === 0) sp.delete("page");
            else sp.set("page", String(p + 1));
            setParams(sp);
          }}
        />
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Stock levels</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Stock only changes through records: opening stock, stock count,
            stock in/out, import and order approval.
          </p>
        </div>
        <div className="ml-auto flex gap-2">
          <Link to="/inventory/history" className="btn hover:no-underline">
            <History className="size-4" aria-hidden />
            Stock history
          </Link>
          {canEdit && (
            <Link
              to="/inventory/slip"
              className="btn btn-primary hover:no-underline"
            >
              <ArrowLeftRight className="size-4" aria-hidden />
              Stock in / out
            </Link>
          )}
        </div>
      </div>

      {!canEdit && (
        <div className="alert alert-info">
          <Eye className="size-4 shrink-0" aria-hidden />
          <span>
            View only. You need the "Edit products" permission to count stock.
          </span>
        </div>
      )}
      {notice && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI: bấm để lọc nhanh, bấm lại để bỏ lọc */}
      {data && (
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <KpiCard
            label="Items on sale"
            value={data.summary.totalVariants}
            icon={Package}
            tone="neutral"
            active={!level}
            onClick={() => toggleLevel(undefined)}
          />
          <KpiCard
            label="Low stock"
            value={data.summary.lowCount}
            icon={AlertTriangle}
            tone="warning"
            active={level === StockLevel.LOW}
            onClick={() => toggleLevel(StockLevel.LOW)}
          />
          <KpiCard
            label="Out of stock"
            value={data.summary.outCount}
            icon={PackageX}
            tone="danger"
            active={level === StockLevel.OUT}
            onClick={() => toggleLevel(StockLevel.OUT)}
          />
        </div>
      )}

      <div className="card overflow-hidden">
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
              placeholder="Search by product, option or SKU"
              aria-label="Search stock"
            />
          </div>
          {hasFilter && (
            <Button variant="ghost" onClick={clearAll}>
              <X className="size-4" aria-hidden />
              Clear
            </Button>
          )}
        </div>
        {renderBody()}
      </div>

      {counting && (
        <CountStockModal
          row={counting}
          onClose={() => setCounting(null)}
          onSaved={(m) => {
            setCounting(null);
            setNotice(
              `Stock saved for ${m.productName}${m.variantLabel ? ` – ${m.variantLabel}` : ""}: ${m.before} → ${m.after}.`,
            );
            reload();
          }}
        />
      )}
    </>
  );
}
