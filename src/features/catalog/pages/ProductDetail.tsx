import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router";
import {
  AlertCircle,
  CheckCircle2,
  EyeOff,
  Package,
  PackageX,
  Pencil,
  Play,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Loading } from "@/components/ui/Loading";
import { useAuth } from "@/hooks/useAuth";
import {
  formatCurrency,
  formatDate,
  formatRelativeTime,
  getApiErrorMessage,
} from "@/utils";
import { productApi } from "../api/productApi";
import { DeleteProductModal } from "../components/DeleteProductModal";
import { ProductStatusBadge } from "../components/ProductStatusBadge";
import { StockBadge } from "../components/StockBadge";
import { StopSellingModal } from "../components/StopSellingModal";
import { VariantTable } from "../components/VariantTable";
import { useProduct } from "../hooks/useProduct";
import { ProductStatus } from "../types/enums";
import { CountVariantStockModal } from "../components/CountVariantStockModal";
import type { ProductVariant } from "../types/product";

type ModalState = "stop" | "delete" | null;

/** /products/:id – chi tiết 1 sản phẩm và các biến thể của nó. */
export default function ProductDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canEdit = Boolean(user?.permissions.editProducts);

  const { product, isLoading, notFound, error, reload, setProduct } =
    useProduct(id);
  const [modal, setModal] = useState<ModalState>(null);
  /** Biến thể đang kiểm kê (null = đóng modal). */
  const [counting, setCounting] = useState<ProductVariant | null>(null);
  const location = useLocation();
  // Form thêm/sửa chuyển sang đây kèm state.notice → hiện thông báo "đã lưu"
  const [notice, setNotice] = useState<string | null>(
    () => (location.state as { notice?: string } | null)?.notice ?? null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [reselling, setReselling] = useState(false);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  if (notFound) {
    return (
      <div className="card">
        <EmptyState
          icon={PackageX}
          title="Product not found"
          description="It may have been deleted."
          action={
            <Link to="/products" className="btn hover:no-underline">
              Back to products
            </Link>
          }
        />
      </div>
    );
  }
  if (error) {
    return (
      <div className="alert alert-danger" role="alert">
        <AlertCircle className="size-4 shrink-0" aria-hidden />
        <span>{error}</span>
        <Button size="sm" className="ml-auto" onClick={reload}>
          Try again
        </Button>
      </div>
    );
  }
  if (isLoading || !product) return <Loading label="Loading product…" />;

  const isActive = product.status === ProductStatus.ACTIVE;
  const hasOptions = product.options.length > 0;
  const priceText =
    product.minPrice === product.maxPrice
      ? formatCurrency(product.minPrice)
      : `${formatCurrency(product.minPrice)} – ${formatCurrency(product.maxPrice)}`;

  /** Bán lại: không cần hỏi xác nhận (không có gì nguy hiểm). */
  async function sellAgain() {
    if (!product) return;
    setReselling(true);
    setActionError(null);
    try {
      setProduct(
        await productApi.updateStatus(product.id, ProductStatus.ACTIVE),
      );
      setNotice("Product is on sale again. The AI can offer it to customers.");
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setReselling(false);
    }
  }

  return (
    <>
      <div className="breadcrumb">
        <Link to="/products">Products</Link> / {product.name}
      </div>

      <div className="page-header flex-wrap">
        <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-surface-hover text-fg-muted">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt=""
              className="size-full object-cover"
            />
          ) : (
            <Package className="size-5" aria-hidden />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1>{product.name}</h1>
            <ProductStatusBadge status={product.status} />
          </div>
          <p className="mt-1 text-sm text-fg-muted">
            {product.categoryName} · Updated{" "}
            <span title={formatDate(product.updatedAt)}>
              {formatRelativeTime(product.updatedAt)}
            </span>
          </p>
        </div>

        {canEdit && (
          <div className="ml-auto flex flex-wrap gap-2">
            {isActive ? (
              <Button onClick={() => setModal("stop")}>
                <EyeOff className="size-4" aria-hidden />
                Stop selling
              </Button>
            ) : (
              <Button loading={reselling} onClick={() => void sellAgain()}>
                <Play className="size-4" aria-hidden />
                Sell again
              </Button>
            )}
            <Button variant="danger" onClick={() => setModal("delete")}>
              <Trash2 className="size-4" aria-hidden />
              Delete
            </Button>
            {/* Form sửa sản phẩm làm sau → hiện đang rơi vào trang 404 */}
            <Link
              to={`/products/${product.id}/edit`}
              className="btn btn-primary hover:no-underline"
            >
              <Pencil className="size-4" aria-hidden />
              Edit
            </Link>
          </div>
        )}
      </div>

      {!isActive && (
        <div className="alert alert-warning">
          <EyeOff className="size-4 shrink-0" aria-hidden />
          <span>
            This product is hidden. The AI doesn't offer it to customers. Old
            orders still show it correctly.
          </span>
        </div>
      )}
      {notice && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden />
          <span>{notice}</span>
        </div>
      )}
      {actionError && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          <span>{actionError}</span>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <VariantTable
            product={product}
            canCount={canEdit}
            onCount={setCounting}
          />
        </div>

        <section className="card">
          <div className="card-header">
            <h3>Details</h3>
          </div>
          <div className="card-body">
            <dl className="flex flex-col gap-3 text-sm">
              <div>
                <dt className="text-xs text-fg-muted">Description</dt>
                <dd className="mt-0.5">
                  {product.description || (
                    <span className="text-fg-disabled">No description</span>
                  )}
                </dd>
              </div>
              {hasOptions && (
                <div>
                  <dt className="text-xs text-fg-muted">Options</dt>
                  <dd className="mt-0.5">
                    {product.options
                      .map((o) => `${o.name} (${o.values.length})`)
                      .join(" × ")}{" "}
                    = {product.variants.length} variants
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-fg-muted">Price</dt>
                <dd className="mt-0.5 font-medium tabular-nums">{priceText}</dd>
              </div>
              <div>
                <dt className="text-xs text-fg-muted">Total stock</dt>
                <dd className="mt-0.5">
                  <StockBadge
                    level={product.stockLevel}
                    quantity={product.totalStock}
                  />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-fg-muted">Used in orders</dt>
                <dd className="mt-0.5">
                  {product.hasOrders
                    ? "Yes · can't be deleted"
                    : "Not yet · can be deleted"}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>

      {modal === "stop" && (
        <StopSellingModal
          product={product}
          onClose={() => setModal(null)}
          onDone={(updated) => {
            setProduct(updated);
            setModal(null);
            setNotice("Product stopped. The AI no longer offers it.");
          }}
        />
      )}
      {modal === "delete" && (
        <DeleteProductModal
          product={product}
          onClose={() => setModal(null)}
          onDeleted={() => navigate("/products", { replace: true })}
          onStopSellingInstead={() => setModal("stop")}
        />
      )}
      {counting && (
        <CountVariantStockModal
          product={product}
          variant={counting}
          onClose={() => setCounting(null)}
          onSaved={(movement) => {
            setCounting(null);
            setNotice(
              `Stock count saved: ${movement.before} → ${movement.after}.`,
            );
            // Lấy lại sản phẩm từ BE để có tồn kho + mức "sắp hết" mới (FE không tự tính stockLevel).
            // Gọi trong event handler, không dùng reload() để trang không nháy "Loading…".
            productApi.getById(product.id).then(setProduct, reload);
          }}
        />
      )}
    </>
  );
}
