import { useState } from "react";
import { AlertCircle, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { getApiErrorMessage } from "@/utils";
import { productApi } from "../api/productApi";
import { ProductStatus } from "../types/enums";
import type { Product } from "../types/product";

interface DeleteProductModalProps {
  product: Product;
  onClose: () => void;
  onDeleted: () => void;
  /** Sản phẩm đã có trong đơn → gợi ý "Stop selling instead". */
  onStopSellingInstead: () => void;
}

/**
 * Đã nằm trong đơn hàng → không xoá được (để đơn cũ vẫn hiển thị đúng), gợi ý dừng bán.
 * Chưa có đơn nào → hỏi xác nhận rồi xoá hẳn.
 */
export function DeleteProductModal({ product, onClose, onDeleted, onStopSellingInstead }: DeleteProductModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (product.hasOrders) {
    const canStop = product.status === ProductStatus.ACTIVE;
    return (
      <Modal
        title="Can't delete this product"
        onClose={onClose}
        footer={
          <>
            <Button onClick={onClose}>Close</Button>
            {canStop && (
              <Button variant="primary" onClick={onStopSellingInstead}>
                Stop selling instead
              </Button>
            )}
          </>
        }
      >
        <div className="alert alert-warning mb-0">
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          <span>
            <b>{product.name}</b> is already in at least one order (including cancelled orders). To keep old orders
            correct, you can only stop selling it.
          </span>
        </div>
      </Modal>
    );
  }

  async function handleDelete() {
    setBusy(true);
    setError(null);
    try {
      await productApi.remove(product.id);
      onDeleted();
    } catch (err) {
      setError(getApiErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Delete product?"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger-solid" loading={busy} onClick={() => void handleDelete()}>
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
      <p>
        <b>{product.name}</b> and all {product.variants.length} variant{product.variants.length > 1 ? "s" : ""} will be
        deleted. This can't be undone.
      </p>
    </Modal>
  );
}