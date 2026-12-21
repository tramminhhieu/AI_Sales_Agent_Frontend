import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { AlertCircle, Lock, PackageX, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Loading } from "@/components/ui/Loading";
import { useAuth } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/utils";
import { productApi } from "../api/productApi";
import { CategoryFormModal } from "../components/CategoryFormModal";
import { ImagePicker } from "../components/ImagePicker";
import { OptionEditor } from "../components/OptionEditor";
import { VariantEditor } from "../components/VariantEditor";
import { useCategories } from "../hooks/useCategories";
import { useProduct } from "../hooks/useProduct";
import { useProductForm } from "../hooks/useProductForm";
import type { Product } from "../types/product";

/**
 * /products/new        → thêm mới
 * /products/:id/edit   → sửa (có id = sửa, theo quy ước FE_STRUCTURE)
 * Page này chỉ lo: kiểm tra quyền + tải sản phẩm (khi sửa). Form thật nằm ở <ProductFormBody>.
 */
export default function ProductForm() {
  const { id } = useParams();
  const { user } = useAuth();

  if (!user?.permissions.editProducts) {
    return (
      <div className="card">
        <EmptyState
          icon={Lock}
          title="You can't add or edit products"
          description='Ask the shop owner for the "Edit products" permission.'
          action={
            <Link to="/products" className="btn hover:no-underline">
              Back to products
            </Link>
          }
        />
      </div>
    );
  }

  return id ? <EditLoader id={id} /> : <ProductFormBody product={null} />;
}

/** Sửa: tải sản phẩm xong mới hiện form (để form điền sẵn đúng dữ liệu ngay từ đầu). */
function EditLoader({ id }: { id: string }) {
  const { product, isLoading, notFound, error, reload } = useProduct(id);

  if (notFound) {
    return (
      <div className="card">
        <EmptyState
          icon={PackageX}
          title="Product not found"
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
  // key = id → mở sản phẩm khác thì form được tạo mới hoàn toàn
  return <ProductFormBody key={product.id} product={product} />;
}

function ProductFormBody({ product }: { product: Product | null }) {
  const navigate = useNavigate();
  const form = useProductForm(product);
  const { categories, reload: reloadCategories } = useCategories();
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const backTo = product ? `/products/${product.id}` : "/products";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);
    if (!form.validate()) {
      setSubmitError("Please fix the highlighted fields.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSaving(true);
    try {
      const body = form.toRequest();
      const saved = product
        ? await productApi.update(product.id, body)
        : await productApi.create(body);
      // Trang chi tiết đọc state.notice để hiện thông báo thành công
      navigate(`/products/${saved.id}`, {
        replace: true,
        state: {
          notice: product
            ? "Product saved. The AI uses the new data right away."
            : "Product created.",
        },
      });
    } catch (err) {
      setSubmitError(getApiErrorMessage(err)); // vd: SKU "SH-PAN24" already exists.
      window.scrollTo({ top: 0, behavior: "smooth" });
      setSaving(false);
    }
  }

  return (
    // Modal "Add category" có <form> riêng → phải nằm NGOÀI <form> sản phẩm.
    // Form lồng nhau là HTML sai, và sự kiện submit của form con sẽ nổi bọt lên form cha.
    <>
      <form onSubmit={handleSubmit} noValidate>
        <div className="breadcrumb">
          <Link to="/products">Products</Link>
          {product && (
            <>
              {" / "}
              <Link to={`/products/${product.id}`}>{product.name}</Link>
            </>
          )}
          {" / "}
          {product ? "Edit" : "New product"}
        </div>

        <div className="page-header">
          <h1>{product ? "Edit product" : "Add product"}</h1>
          <div className="ml-auto flex gap-2">
            <Link to={backTo} className="btn hover:no-underline">
              Cancel
            </Link>
            <Button type="submit" variant="primary" loading={saving}>
              {product ? "Save changes" : "Create product"}
            </Button>
          </div>
        </div>

        {submitError && (
          <div className="alert alert-danger" role="alert">
            <AlertCircle className="size-4 shrink-0" aria-hidden />
            <span>{submitError}</span>
          </div>
        )}

        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            {/* ---------- Basic info ---------- */}
            <section className="card">
              <div className="card-header">
                <h3>Basic info</h3>
              </div>
              <div className="card-body">
                <Input
                  label="Product name"
                  required
                  value={form.fields.name}
                  maxLength={150}
                  onChange={(e) => form.setName(e.target.value)}
                  placeholder="e.g. Nồi chiên không dầu Lock&Lock 5.2L"
                  error={form.errors.name}
                  autoFocus={!product}
                />

                <div className="field">
                  <label
                    className="label label-required"
                    htmlFor="product-category"
                  >
                    Category
                  </label>
                  <div className="flex gap-2">
                    <select
                      id="product-category"
                      className={`input ${form.errors.categoryId ? "input-error" : ""}`}
                      value={form.fields.categoryId}
                      onChange={(e) => form.setCategoryId(e.target.value)}
                    >
                      <option value="">Choose a category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <Button onClick={() => setShowNewCategory(true)}>
                      <Plus className="size-4" aria-hidden />
                      New
                    </Button>
                  </div>
                  {form.errors.categoryId && (
                    <p className="field-error">{form.errors.categoryId}</p>
                  )}
                </div>

                <div className="field mb-0">
                  <label className="label" htmlFor="product-description">
                    Description
                  </label>
                  <textarea
                    id="product-description"
                    className="input"
                    rows={4}
                    value={form.fields.description}
                    onChange={(e) => form.setDescription(e.target.value)}
                    placeholder="Material, size, warranty… The AI uses this to answer customers."
                  />
                </div>
              </div>
            </section>

            {/* ---------- Options + Variants ---------- */}
            <OptionEditor {...form} />
            <VariantEditor {...form} />
          </div>

          {/* ---------- Photo ---------- */}
          <ImagePicker
            value={form.fields.imageUrl}
            onChange={form.setImageUrl}
          />
        </div>
      </form>

      {showNewCategory && (
        <CategoryFormModal
          onClose={() => setShowNewCategory(false)}
          onSaved={(c) => {
            setShowNewCategory(false);
            reloadCategories();
            form.setCategoryId(c.id); // chọn luôn danh mục vừa tạo
          }}
        />
      )}
    </>
  );
}
