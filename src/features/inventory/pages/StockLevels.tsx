import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { AlertCircle, CheckCircle2, ClipboardCheck, Eye, Package, Search, SearchX, X } from "lucide-react";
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

/** Ô KPI bấm được → lọc nhanh theo mức tồn kho. */
function KpiCard({
  label,
  value,
  tone,
  active,
  onClick,
}: {
  label: string;
  value: number;
  tone?: "warning" | "danger";
  active: boolean;
  onClick: () => void;
}) {
  const color = tone === "danger" ? "text-danger-text" : tone === "warning" ? "text-warning-text" : "text-fg";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`kpi cursor-pointer text-left transition-colors hover:bg-surface-subtle ${active ? "border-primary ring-3 ring-focus" : ""}`}
    >
      <div className="text-sm text-fg-muted">{label}</div>
      <div className={`kpi-value ${color}`}>{value}</div>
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
  const level = Object.values(StockLevel).find((l) => l === params.get("stockLevel"));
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

  // Gõ tìm kiếm → cập nhật URL sau 300ms
  useEffect(() => {
    if (debounced !== q) setFilter({ q: debounced || undefined, stockLevel: level });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const { data, isLoading, error, reload } = useStockLevels({ q: q || undefined, stockLevel: level, page, size: PAGE_SIZE });
  const [counting, setCounting] = useState<StockLevelRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const toggleLevel = (l?: StockLevel) => setFilter({ q: q || undefined, stockLevel: level === l ? undefined : l });

  const columns: Column<StockLevelRow>[] = [
    {
      key: "product",
      header: "Product",
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-sm border border-line bg-surface-hover text-fg-muted">
            {r.imageUrl ? <img src={r.imageUrl} alt="" className="size-full object-cover" /> : <Package className="size-4" aria-hidden />}
          </div>
          <div className="min-w-0">
            <Link to={`/products/${r.productId}`} className="font-medium">
              {r.productName}
            </Link>
            {r.optionValues.length > 0 && (
              <div className="text-xs text-fg-muted">
                {r.optionNames.map((n, i) => `${n}: ${r.optionValues[i]}`).join(" · ")}
              </div>
            )}
          </div>
        </div>
      ),
    },
    { key: "sku", header: "SKU", render: (r) => <code>{r.sku}</code> },
    { key: "stock", header: "System stock", numeric: true, render: (r) => <StockQuantity level={r.stockLevel} quantity={r.stock} /> },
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
  ];
  if (canEdit) {
    columns.push({
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-px whitespace-nowrap",
      render: (r) => (
        <Button size="sm" onClick={() => setCounting(r)}>
          <ClipboardCheck className="size-4" aria-hidden />
          Count stock
        </Button>
      ),
    });
  }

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
          title={q || level ? "No items match your search" : "No products on sale yet"}
          action={(q || level) && <Button onClick={() => { setSearch(""); setFilter({}); }}>Clear filters</Button>}
        />
      );
    }
    return (
      <div className={isLoading ? "pointer-events-none opacity-60" : ""} aria-busy={isLoading}>
        <Table columns={columns} rows={data.content} getRowKey={(r) => r.variantId} />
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
            Stock only changes through records: opening stock, stock count, stock in/out, import and order approval.
          </p>
        </div>
      </div>

      {!canEdit && (
        <div className="alert alert-info">
          <Eye className="size-4 shrink-0" aria-hidden />
          <span>View only. You need the "Edit products" permission to count stock.</span>
        </div>
      )}
      {notice && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI: bấm để lọc nhanh */}
      {data && (
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <KpiCard label="Items on sale" value={data.summary.totalVariants} active={!level} onClick={() => toggleLevel(undefined)} />
          <KpiCard label="Low stock" value={data.summary.lowCount} tone="warning" active={level === StockLevel.LOW} onClick={() => toggleLevel(StockLevel.LOW)} />
          <KpiCard label="Out of stock" value={data.summary.outCount} tone="danger" active={level === StockLevel.OUT} onClick={() => toggleLevel(StockLevel.OUT)} />
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="toolbar">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
            <input
              className="input pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product, option or SKU"
              aria-label="Search stock"
            />
          </div>
          {(q || level) && (
            <Button variant="ghost" onClick={() => { setSearch(""); setFilter({}); }}>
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
            setNotice(`Stock saved for ${m.productName}${m.variantLabel ? ` – ${m.variantLabel}` : ""}: ${m.before} → ${m.after}.`);
            reload();
          }}
        />
      )}
    </>
  );
}