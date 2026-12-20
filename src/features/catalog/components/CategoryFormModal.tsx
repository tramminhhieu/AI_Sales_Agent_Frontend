import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { getApiErrorMessage } from "@/utils";
import { categoryApi } from "../api/categoryApi";
import type { Category } from "../types/category";

const MAX_NAME_LENGTH = 50;

interface CategoryFormModalProps {
  /** Có = đổi tên danh mục này; không có = thêm mới. */
  category?: Category;
  onClose: () => void;
  onSaved: (saved: Category) => void;
}

/** Thêm mới & đổi tên dùng chung 1 modal (giống quy ước "có id = sửa"). */
export function CategoryFormModal({ category, onClose, onSaved }: CategoryFormModalProps) {
  const isEdit = Boolean(category);
  const [name, setName] = useState(category?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = name.trim();

    // Kiểm tra nhanh ở FE cho đỡ phải gọi API; BE vẫn kiểm tra lại (kể cả trùng tên)
    if (!trimmed) return setError("Category name is required.");
    if (trimmed.length > MAX_NAME_LENGTH) return setError(`Use ${MAX_NAME_LENGTH} characters or less.`);
    if (isEdit && trimmed === category?.name) return onClose(); // không đổi gì

    setSaving(true);
    setError(null);
    try {
      const saved = category
        ? await categoryApi.rename(category.id, { name: trimmed })
        : await categoryApi.create({ name: trimmed });
      onSaved(saved);
    } catch (err) {
      setError(getApiErrorMessage(err)); // vd "A category with this name already exists."
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEdit ? "Rename category" : "Add category"}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="category-form" variant="primary" loading={saving}>
            {isEdit ? "Save" : "Add category"}
          </Button>
        </>
      }
    >
      {/* Nút Save nằm ở footer, ngoài <form> → nối với form qua thuộc tính form="category-form" */}
      <form id="category-form" onSubmit={handleSubmit} noValidate>
        <Input
          label="Name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Kitchen appliances"
          maxLength={MAX_NAME_LENGTH}
          error={error ?? undefined}
          hint={error ? undefined : "One level only. Each product belongs to exactly one category."}
          autoFocus
          disabled={saving}
        />
      </form>
    </Modal>
  );
}