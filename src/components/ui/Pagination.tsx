import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

interface PaginationProps {
  /** Trang hiện tại, đếm từ 0 (giống PageResponse của BE). */
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  onChange: (page: number) => void;
}

/** "Showing 11–14 of 14" + nút Trước/Sau + số trang. */
export function Pagination({ page, size, totalElements, totalPages, onChange }: PaginationProps) {
  if (totalElements === 0) return null;

  const from = page * size + 1;
  const to = Math.min(totalElements, (page + 1) * size);

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2">
      <span className="text-sm text-fg-muted">
        Showing <b className="text-fg-secondary">{from}–{to}</b> of{" "}
        <b className="text-fg-secondary">{totalElements}</b>
      </span>
      {totalPages > 1 && (
        <nav className="ml-auto flex items-center gap-1" aria-label="Pagination">
          <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => onChange(page - 1)} aria-label="Previous page">
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          {Array.from({ length: totalPages }, (_, i) => (
            <Button
              key={i}
              size="sm"
              variant="ghost"
              className={i === page ? "bg-primary-subtle text-primary-text" : ""}
              aria-current={i === page ? "page" : undefined}
              onClick={() => onChange(i)}
            >
              {i + 1}
            </Button>
          ))}
          <Button size="sm" variant="ghost" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)} aria-label="Next page">
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </nav>
      )}
    </div>
  );
}