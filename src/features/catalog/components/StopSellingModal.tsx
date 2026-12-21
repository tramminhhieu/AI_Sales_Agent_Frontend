import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { getApiErrorMessage } from "@/utils";
import { productApi } from "../api/productApi";
import { ProductStatus } from "../types/enums";
import type { Product } from "../types/product";

interface StopSellingModalProps {
  product: Product;
  onClose: () => void;
  onDone: (updated: Product) => void;
}

/** Xác nhận trước khi dừng bán (ẩn sản phẩm khỏi AI). Bán lại thì không cần xác nhận. */
export function StopSellingModal({ product, onClose, onDone }: StopSellingModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      onDone(await productApi.updateStatus(product.id, ProductStatus.HIDDEN));
    } catch (err) {
      setError(getApiErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Stop selling this product?"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} onClick={() => void handleConfirm()}>
            Stop selling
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
        The AI will stop offering <b>{product.name}</b> to customers. Old orders still show it correctly. You can sell
        it again any time.
      </p>
    </Modal>
  );
}