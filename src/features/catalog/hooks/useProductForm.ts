import { useMemo, useState } from "react";
import { MAX_PRODUCT_OPTIONS, type Product, type ProductRequest } from "../types/product";

// ======================================================================
// Kiểu dữ liệu "nháp" trong form (khác kiểu gửi lên BE: số còn là chuỗi vì người dùng đang gõ)
// ======================================================================

export interface OptionDraft {
  /** Khoá React tạm thời, không gửi lên BE. */
  uid: string;
  name: string;
  values: string[];
  /** Tuỳ chọn có sẵn của sản phẩm ĐÃ có đơn → không đổi tên / không xoá được. */
  locked: boolean;
  /** Các giá trị có sẵn không được xoá (chỉ khi locked). */
  lockedValues: string[];
}

export interface VariantDraft {
  /** = JSON.stringify(optionValues), vd '["500 ml","Blue"]'. Dùng để giữ lại dữ liệu đã nhập khi đổi tuỳ chọn. */
  key: string;
  /** Có = biến thể cũ. */
  id?: string;
  optionValues: string[];
  sku: string;
  price: string;
  /** Chỉ biến thể mới nhập được. */
  openingStock: string;
  /** Tồn kho hiện tại của biến thể cũ (chỉ xem). null = biến thể mới. */
  existingStock: number | null;
}

export interface VariantErrors {
  sku?: string;
  price?: string;
  openingStock?: string;
}

export interface FormErrors {
  name?: string;
  categoryId?: string;
  /** Theo uid của tuỳ chọn. */
  options?: Record<string, string>;
  /** Theo key của biến thể. */
  variants?: Record<string, VariantErrors>;
}

export const MAX_OPTION_VALUES = 20;
const MAX_VALUE_LENGTH = 30;

const keyOf = (values: string[]) => JSON.stringify(values);
let uidCounter = 0;
const nextUid = () => `opt-${++uidCounter}`;

/** Tạo tất cả tổ hợp: [["350 ml","500 ml"],["Black","Blue"]] → 4 tổ hợp. Không có tuỳ chọn → [[]] (1 biến thể). */
function combinations(valueLists: string[][]): string[][] {
  return valueLists.reduce<string[][]>(
    (acc, values) => acc.flatMap((combo) => values.map((v) => [...combo, v])),
    [[]],
  );
}

function blankVariant(optionValues: string[]): VariantDraft {
  return { key: keyOf(optionValues), optionValues, sku: "", price: "", openingStock: "", existingStock: null };
}

// ======================================================================
// Hook
// ======================================================================

/**
 * Toàn bộ logic của form thêm/sửa sản phẩm. Page chỉ lo hiển thị.
 * @param product có = đang sửa (điền sẵn), null = thêm mới.
 */
export function useProductForm(product: Product | null) {
  const isEdit = Boolean(product);
  /** Sản phẩm đã có đơn → chỉ được THÊM giá trị tuỳ chọn mới. */
  const onlyAdd = Boolean(product?.hasOrders);

  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(product?.imageUrl ?? null);

  const [options, setOptions] = useState<OptionDraft[]>(() =>
    (product?.options ?? []).map((o) => ({
      uid: nextUid(),
      name: o.name,
      values: [...o.values],
      locked: onlyAdd,
      lockedValues: onlyAdd ? [...o.values] : [],
    })),
  );

  /**
   * Dữ liệu đã nhập cho từng tổ hợp, lưu theo key.
   * Bỏ 1 giá trị rồi thêm lại → giá/SKU đã nhập trước đó vẫn còn.
   */
  const [variantMap, setVariantMap] = useState<Record<string, VariantDraft>>(() => {
    const map: Record<string, VariantDraft> = {};
    product?.variants.forEach((v) => {
      map[keyOf(v.optionValues)] = {
        key: keyOf(v.optionValues),
        id: v.id,
        optionValues: v.optionValues,
        sku: v.sku,
        price: String(v.price),
        openingStock: "",
        existingStock: v.stock,
      };
    });
    return map;
  });

  const [errors, setErrors] = useState<FormErrors>({});

  /** Danh sách biến thể hiện tại = mọi tổ hợp của các tuỳ chọn (bỏ qua tuỳ chọn chưa có giá trị). */
  const variants: VariantDraft[] = useMemo(() => {
    const lists = options.filter((o) => o.values.length > 0).map((o) => o.values);
    return combinations(lists).map((combo) => variantMap[keyOf(combo)] ?? blankVariant(combo));
  }, [options, variantMap]);

  // ------------------------------------------------------------------
  // Thao tác với tuỳ chọn
  // ------------------------------------------------------------------

  const canAddOption = options.length < MAX_PRODUCT_OPTIONS && !onlyAdd;

  function addOption() {
    if (!canAddOption) return;
    setOptions((list) => [...list, { uid: nextUid(), name: "", values: [], locked: false, lockedValues: [] }]);
  }

  function removeOption(uid: string) {
    setOptions((list) => list.filter((o) => o.uid !== uid || o.locked));
  }

  function renameOption(uid: string, newName: string) {
    setOptions((list) => list.map((o) => (o.uid === uid && !o.locked ? { ...o, name: newName } : o)));
    clearOptionError(uid);
  }

  /** Trả về câu lỗi nếu không thêm được, null nếu thêm thành công. */
  function addValue(uid: string, raw: string): string | null {
    const value = raw.trim();
    if (!value) return null;
    const option = options.find((o) => o.uid === uid);
    if (!option) return null;
    if (value.length > MAX_VALUE_LENGTH) return `Use ${MAX_VALUE_LENGTH} characters or less.`;
    if (option.values.some((v) => v.toLowerCase() === value.toLowerCase())) return `"${value}" is already added.`;
    if (option.values.length >= MAX_OPTION_VALUES) return `Up to ${MAX_OPTION_VALUES} values per option.`;
    setOptions((list) => list.map((o) => (o.uid === uid ? { ...o, values: [...o.values, value] } : o)));
    clearOptionError(uid);
    return null;
  }

  function removeValue(uid: string, value: string) {
    setOptions((list) =>
      list.map((o) =>
        o.uid === uid && !o.lockedValues.includes(value) ? { ...o, values: o.values.filter((v) => v !== value) } : o,
      ),
    );
  }

  // ------------------------------------------------------------------
  // Thao tác với biến thể
  // ------------------------------------------------------------------

  function updateVariant(key: string, field: "sku" | "price" | "openingStock", value: string) {
    // Giá và tồn kho chỉ nhận chữ số (gõ "450.000" → "450000")
    const clean = field === "sku" ? value : value.replace(/\D/g, "");
    setVariantMap((map) => {
      const current = map[key] ?? variants.find((v) => v.key === key) ?? blankVariant(JSON.parse(key) as string[]);
      return { ...map, [key]: { ...current, [field]: clean } };
    });
    setErrors((e) => {
      if (!e.variants?.[key]) return e;
      return { ...e, variants: { ...e.variants, [key]: { ...e.variants[key], [field]: undefined } } };
    });
  }

  /**
   * Khi SỬA mà có biến thể mới → "Apply" chỉ điền cho biến thể mới (tránh ghi đè nhầm giá cũ).
   * Các trường hợp khác → điền cho tất cả.
   */
  const applyToNewOnly = isEdit && variants.some((v) => v.existingStock === null);

  /** "Apply to all": điền cùng giá / tồn đầu (tồn đầu luôn chỉ áp cho biến thể mới). */
  function applyToAll(price: string, openingStock: string) {
    const p = price.replace(/\D/g, "");
    const s = openingStock.replace(/\D/g, "");
    setVariantMap((map) => {
      const next = { ...map };
      variants.forEach((v) => {
        if (applyToNewOnly && v.existingStock !== null) return; // giữ nguyên biến thể cũ
        next[v.key] = {
          ...v,
          price: p || v.price,
          openingStock: v.existingStock === null && s ? s : v.openingStock,
        };
      });
      return next;
    });
  }

  // ------------------------------------------------------------------
  // Kiểm tra & đóng gói dữ liệu
  // ------------------------------------------------------------------

  function clearOptionError(uid: string) {
    setErrors((e) => (e.options?.[uid] ? { ...e, options: { ...e.options, [uid]: "" } } : e));
  }

  /** Kiểm tra nhanh ở FE. BE vẫn kiểm tra lại (SKU trùng với sản phẩm khác chỉ BE biết). */
  function validate(): boolean {
    const e: FormErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) e.name = "Product name is required.";
    else if (trimmedName.length > 150) e.name = "Use 150 characters or less.";
    if (!categoryId) e.categoryId = "Please choose a category.";

    const optionErrors: Record<string, string> = {};
    const seenNames = new Set<string>();
    options.forEach((o) => {
      const n = o.name.trim().toLowerCase();
      if (!n) optionErrors[o.uid] = "Option name is required (e.g. Size, Color).";
      else if (seenNames.has(n)) optionErrors[o.uid] = `"${o.name.trim()}" is used twice.`;
      else if (o.values.length === 0) optionErrors[o.uid] = "Add at least one value.";
      seenNames.add(n);
    });
    if (Object.keys(optionErrors).length) e.options = optionErrors;

    const variantErrors: Record<string, VariantErrors> = {};
    const seenSkus = new Set<string>();
    variants.forEach((v) => {
      const ve: VariantErrors = {};
      if (!v.price || Number(v.price) <= 0) ve.price = "Enter a price > 0.";
      const sku = v.sku.trim().toLowerCase();
      if (sku) {
        if (seenSkus.has(sku)) ve.sku = "Duplicate SKU.";
        seenSkus.add(sku);
      }
      if (Object.keys(ve).length) variantErrors[v.key] = ve;
    });
    if (Object.keys(variantErrors).length) e.variants = variantErrors;

    setErrors(e);
    return !e.name && !e.categoryId && !e.options && !e.variants;
  }

  function toRequest(): ProductRequest {
    const usedOptions = options.filter((o) => o.values.length > 0);
    return {
      name: name.trim(),
      description: description.trim(),
      categoryId,
      imageUrl,
      options: usedOptions.map((o) => ({ name: o.name.trim(), values: o.values })),
      variants: variants.map((v) => ({
        ...(v.id ? { id: v.id } : { openingStock: Number(v.openingStock || 0) }),
        optionValues: v.optionValues,
        sku: v.sku.trim(),
        price: Number(v.price),
      })),
    };
  }

  return {
    isEdit,
    onlyAdd,
    fields: { name, categoryId, description, imageUrl },
    setName: (v: string) => {
      setName(v);
      setErrors((e) => ({ ...e, name: undefined }));
    },
    setCategoryId: (v: string) => {
      setCategoryId(v);
      setErrors((e) => ({ ...e, categoryId: undefined }));
    },
    setDescription,
    setImageUrl,
    options,
    canAddOption,
    addOption,
    removeOption,
    renameOption,
    addValue,
    removeValue,
    variants,
    updateVariant,
    applyToAll,
    applyToNewOnly,
    errors,
    validate,
    toRequest,
  };
}

export type ProductFormState = ReturnType<typeof useProductForm>;