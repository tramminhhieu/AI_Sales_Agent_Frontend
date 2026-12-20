import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FolderTree,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Loading } from "@/components/ui/Loading";
import { Table, type Column } from "@/components/ui/Table";
import { useAuth } from "@/hooks/useAuth";
import { CategoryFormModal } from "../components/CategoryFormModal";
import { DeleteCategoryModal } from "../components/DeleteCategoryModal";
import { useCategories } from "../hooks/useCategories";
import type { Category } from "../types/category";

/** Đang mở modal nào: thêm mới, đổi tên 1 danh mục, xoá 1 danh mục, hay không mở gì. */
type ModalState =
  | { kind: "add" }
  | { kind: "rename"; category: Category }
  | { kind: "delete"; category: Category }
  | null;

export default function CategoryList() {
  const { user } = useAuth();
  // Cùng quyền với sản phẩm: không có "Edit products" → không thêm/sửa/xoá danh mục
  const canEdit = Boolean(user?.permissions.editProducts);

  const { categories, isLoading, error, reload } = useCategories();
  const [modal, setModal] = useState<ModalState>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Thông báo thành công tự ẩn sau 4 giây
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  function done(message: string) {
    setModal(null);
    setNotice(message);
    reload();
  }

  const columns: Column<Category>[] = [
    {
      key: "name",
      header: "Name",
      render: (c) => <span className="font-medium">{c.name}</span>,
    },
    {
      key: "products",
      header: "Products",
      numeric: true,
      render: (c) =>
        c.productCount === 0 ? (
          <span className="text-fg-muted">0</span>
        ) : (
          <>
            <Link to={`/products?categoryId=${c.id}`}>{c.productCount}</Link>
            {c.hiddenProductCount > 0 && (
              <span className="ml-1 text-sm text-fg-muted">
                ({c.hiddenProductCount} hidden)
              </span>
            )}
          </>
        ),
    },
  ];

  if (canEdit) {
    columns.push({
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-px whitespace-nowrap text-right",
      render: (c) => (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            onClick={() => setModal({ kind: "rename", category: c })}
          >
            <Pencil className="size-4" aria-hidden />
            Rename
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => setModal({ kind: "delete", category: c })}
          >
            <Trash2 className="size-4" aria-hidden />
            Delete
          </Button>
        </div>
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
    if (isLoading && categories.length === 0)
      return <Loading label="Loading categories…" />;
    if (categories.length === 0) {
      return (
        <EmptyState
          icon={FolderTree}
          title="No categories yet"
          description="Categories help you and the AI group similar products."
          action={
            canEdit && (
              <Button onClick={() => setModal({ kind: "add" })}>
                Add category
              </Button>
            )
          }
        />
      );
    }
    return (
      <div
        className={isLoading ? "pointer-events-none opacity-60" : ""}
        aria-busy={isLoading}
      >
        <Table columns={columns} rows={categories} getRowKey={(c) => c.id} />
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Categories</h1>
          <p className="mt-1 text-sm text-fg-muted">
            One level only. Each product is in exactly one category.
          </p>
        </div>
        {canEdit && (
          <Button
            variant="primary"
            className="ml-auto"
            onClick={() => setModal({ kind: "add" })}
          >
            <Plus className="size-4" aria-hidden />
            Add category
          </Button>
        )}
      </div>

      {!canEdit && (
        <div className="alert alert-info">
          <Eye className="size-4 shrink-0" aria-hidden />
          <span>
            View only. Ask the shop owner for the "Edit products" right to
            change categories.
          </span>
        </div>
      )}

      {notice && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden />
          <span>{notice}</span>
        </div>
      )}

      <div className="card overflow-hidden">{renderBody()}</div>

      {modal?.kind === "add" && (
        <CategoryFormModal
          onClose={() => setModal(null)}
          onSaved={(c) => done(`Category "${c.name}" added.`)}
        />
      )}
      {modal?.kind === "rename" && (
        <CategoryFormModal
          category={modal.category}
          onClose={() => setModal(null)}
          onSaved={(c) => done(`Category renamed to "${c.name}".`)}
        />
      )}
      {modal?.kind === "delete" && (
        <DeleteCategoryModal
          category={modal.category}
          onClose={() => setModal(null)}
          onDeleted={(c) => done(`Category "${c.name}" deleted.`)}
        />
      )}
    </>
  );
}
