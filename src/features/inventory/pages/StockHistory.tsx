import { Fragment, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { AlertCircle, Bot, History, Search, SearchX, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Loading } from "@/components/ui/Loading";
import { Pagination } from "@/components/ui/Pagination";
import { useDebounce } from "@/hooks/useDebounce";
import { formatDate } from "@/utils";
import { MovementTypeBadge } from "../components/MovementTypeBadge";
import { useStockHistory } from "../hooks/useStockHistory";
import { MOVEMENT_TYPE_LABEL, MovementType } from "../types/enums";
import type { StockMovement } from "../types/inventory";

const PAGE_SIZE = 20;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

/** "Today" · "Yesterday" · "Fri, 18 Dec 2026" */
function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (sameDay(d, today)) return "Today";
  if (sameDay(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Gom các phiếu (đã sắp mới → cũ) thành từng nhóm theo ngày. */
function groupByDay(list: StockMovement[]) {
  const groups: { label: string; items: StockMovement[] }[] = [];
  list.forEach((m) => {
    const label = dayLabel(m.createdAt);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(m);
    else groups.push({ label, items: [m] });
  });
  return groups;
}

/** Ô "Change": số chênh lệch to (xanh/đỏ) + "trước → sau" nhỏ bên dưới. */
function ChangeCell({ before, after }: { before: number; after: number }) {
  const d = after - before;
  return (
    <div className="text-right">
      <div
        className={`text-lg tabular-nums ${d > 0 ? "diff-pos" : d < 0 ? "diff-neg" : "font-semibold text-fg-muted"}`}
      >
        {d > 0 ? `+${d}` : d}
      </div>
      <div className="text-xs whitespace-nowrap text-fg-muted tabular-nums">
        {before} → <b className="text-fg-secondary">{after}</b>
      </div>
    </div>
  );
}

/** /inventory/history – mọi phiếu kho, nhóm theo ngày. Chỉ đọc. */
export default function StockHistory() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const type = Object.values(MovementType).find(
    (t) => t === params.get("type"),
  );
  const variantId = params.get("variantId") ?? undefined;
  const rawPage = Number(params.get("page"));
  const page = Number.isInteger(rawPage) && rawPage > 1 ? rawPage - 1 : 0;

  const [search, setSearch] = useState(q);
  const debounced = useDebounce(search.trim(), 300);

  function setFilter(next: {
    q?: string;
    type?: MovementType;
    variantId?: string;
  }) {
    const sp = new URLSearchParams();
    if (next.q) sp.set("q", next.q);
    if (next.type) sp.set("type", next.type);
    if (next.variantId) sp.set("variantId", next.variantId);
    setParams(sp, { replace: true });
  }

  useEffect(() => {
    if (debounced !== q)
      setFilter({ q: debounced || undefined, type, variantId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const { data, isLoading, error, reload } = useStockHistory({
    q: q || undefined,
    type,
    variantId,
    page,
    size: PAGE_SIZE,
  });
  const hasFilter = Boolean(q || type || variantId);

  function clearAll() {
    setSearch("");
    setFilter({});
  }

  // Tên biến thể đang lọc: lấy từ dòng đầu tiên (mọi dòng đều cùng biến thể)
  const variantName =
    variantId && data?.content[0]
      ? `${data.content[0].productName}${data.content[0].variantLabel ? ` – ${data.content[0].variantLabel}` : ""}`
      : "this variant";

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
    if (!data) return <Loading label="Loading history…" />;
    if (data.content.length === 0) {
      return hasFilter ? (
        <EmptyState
          icon={SearchX}
          title="No records match your filters"
          action={<Button onClick={clearAll}>Clear filters</Button>}
        />
      ) : (
        <EmptyState icon={History} title="No stock records yet" />
      );
    }

    return (
      <div
        className={isLoading ? "pointer-events-none opacity-60" : ""}
        aria-busy={isLoading}
      >
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="w-16">Time</th>
                <th>Product</th>
                <th>Type</th>
                <th className="num">Change</th>
                <th>By</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {groupByDay(data.content).map((group) => (
                <Fragment key={group.label}>
                  {/* Dòng tiêu đề ngày */}
                  <tr>
                    <td
                      colSpan={6}
                      className="bg-surface-subtle py-1.5 text-xs font-semibold tracking-wide text-fg-muted uppercase"
                    >
                      {group.label} · {group.items.length} record
                      {group.items.length > 1 ? "s" : ""}
                    </td>
                  </tr>
                  {group.items.map((m) => (
                    <tr key={m.id}>
                      <td
                        className="text-sm whitespace-nowrap text-fg-muted tabular-nums"
                        title={formatDate(m.createdAt)}
                      >
                        {timeOf(m.createdAt)}
                      </td>
                      <td>
                        <Link
                          to={`/products/${m.productId}`}
                          className="font-medium"
                        >
                          {m.productName}
                        </Link>
                        <div className="text-xs text-fg-muted">
                          {m.variantLabel && <>{m.variantLabel} · </>}
                          <code>{m.sku}</code>
                        </div>
                      </td>
                      <td>
                        <MovementTypeBadge type={m.type} />
                        {m.reason && (
                          <div className="mt-1 text-xs text-fg-muted">
                            {m.reason}
                          </div>
                        )}
                      </td>
                      <td className="num">
                        <ChangeCell before={m.before} after={m.after} />
                      </td>
                      <td>
                        {m.createdBy ? (
                          <span className="flex items-center gap-2 text-sm whitespace-nowrap">
                            <span className="avatar">
                              {initials(m.createdBy.name)}
                            </span>
                            {m.createdBy.name}
                          </span>
                        ) : (
                          <span className="flex items-center gap-2 text-sm whitespace-nowrap text-fg-secondary">
                            <span className="avatar bg-surface-hover text-fg-muted">
                              <Bot className="size-4" aria-hidden />
                            </span>
                            System
                          </span>
                        )}
                      </td>
                      <td className="max-w-56 text-sm text-fg-secondary">
                        {m.note || <span className="text-fg-disabled">—</span>}
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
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
          <h1>Stock history</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Every stock change, who made it and why. Records can't be edited or
            deleted.
          </p>
        </div>
      </div>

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
              aria-label="Search history"
            />
          </div>
          <select
            className="input w-48"
            aria-label="Record type"
            value={type ?? ""}
            onChange={(e) =>
              setFilter({
                q: q || undefined,
                type: (e.target.value || undefined) as MovementType | undefined,
                variantId,
              })
            }
          >
            <option value="">All types</option>
            {Object.values(MovementType).map((t) => (
              <option key={t} value={t}>
                {MOVEMENT_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
          {hasFilter && (
            <Button variant="ghost" onClick={clearAll}>
              <X className="size-4" aria-hidden />
              Clear
            </Button>
          )}
        </div>

        {/* Đang xem lịch sử của 1 biến thể (mở từ nút History ở Stock levels) */}
        {variantId && (
          <div className="flex items-center gap-2 border-b border-line bg-primary-subtle px-4 py-2 text-sm text-primary-text">
            <History className="size-4" aria-hidden />
            Showing history of <b>{variantName}</b>
            <Button
              size="sm"
              variant="ghost"
              className="ml-auto"
              onClick={() => setFilter({ q: q || undefined, type })}
            >
              <X className="size-4" aria-hidden />
              Show all
            </Button>
          </div>
        )}

        {renderBody()}
      </div>
    </>
  );
}
