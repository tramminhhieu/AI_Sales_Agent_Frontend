import { useState } from "react";
import { Link } from "react-router";
import { AlertCircle, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { getApiErrorMessage } from "@/utils";
import { categoryApi } from "../api/categoryApi";
import type { Category } from "../types/category";

interface DeleteCategoryModalProps {
  category: Category;
  onClose: () => void;
  onDeleted: (deleted: Category) => void;
}

/**
 * Còn sản phẩm → báo không xoá được + link xem sản phẩm.
 * Không còn sản phẩm → hỏi xác nhận rồi mới xoá.
 */
export function DeleteCategoryModal({ category, onClose, onDeleted }: DeleteCategoryModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (category.productCount > 0) {
    const n = category.productCount;
    return (
      <Modal
        title={`Can't delete "${category.name}"`}
        onClose={onClose}
        footer={
          <>
            <Button onClick={onClose}>Close</Button>
            <Link to={`/products?categoryId=${category.id}`} className="btn btn-primary hover:no-underline">
              View products
            </Link>
          </>
        }
      >
        <div className="alert alert-warning mb-0">
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          <span>
            This category still has {n} product{n > 1 ? "s" : ""} (including hidden products). Move them to
            another category first.
          </span>
        </div>
      </Modal>
    );
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      await categoryApi.remove(category.id);
      onDeleted(category);
    } catch (err) {
      // vd: người khác vừa thêm sản phẩm vào danh mục này → BE trả 409
      setError(getApiErrorMessage(err));
      setDeleting(false);
    }
  }

  return (
    <Modal
      title={`Delete "${category.name}"?`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger-solid" loading={deleting} onClick={() => void handleDelete()}>
            Delete
          </Button>
        </>
      }
    >
      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}
      <p>This can't be undone.</p>
    </Modal>
  );
}