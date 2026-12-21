import { delay, http, HttpResponse } from "msw";
import { API } from "@/constants/apiEndpoints";
import type {
  Category,
  CategoryRequest,
} from "@/features/catalog/types/category";
import type { Product } from "@/features/catalog/types/product";
import { ProductStatus, StockLevel } from "@/features/catalog/types/enums";
import type { PageResponse } from "@/lib/apiTypes";
import { mockCategories, type MockCategoryRow } from "../data/categories";
import { mockProducts, type MockProductRow } from "../data/products";
import { userFromHeader } from "./auth";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";
const url = (path: string) => `${BASE}${path}`;

/** Ngưỡng "sắp hết" — đây là quy tắc của BE, mock chỉ bắt chước. */
const LOW_STOCK_THRESHOLD = 5;
const OPENED_AT = Date.now();

const stockLevelOf = (qty: number) =>
  qty === 0
    ? StockLevel.OUT
    : qty <= LOW_STOCK_THRESHOLD
      ? StockLevel.LOW
      : StockLevel.IN_STOCK;

/** Giả lập BE: từ dữ liệu gốc tính ra các field tổng hợp. */
function toProduct(row: MockProductRow): Product {
  const prices = row.variants.map((x) => x.price);
  const totalStock = row.variants.reduce((sum, x) => sum + x.stock, 0);
  const { updatedHoursAgo, ...rest } = row;
  return {
    ...rest,
    variants: row.variants.map((x) => ({
      ...x,
      stockLevel: stockLevelOf(x.stock),
    })),
    categoryName:
      mockCategories.find((c) => c.id === row.categoryId)?.name ?? "—",
    updatedAt: new Date(OPENED_AT - updatedHoursAgo * 3_600_000).toISOString(),
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    totalStock,
    stockLevel: stockLevelOf(totalStock),
  };
}

/** Bỏ dấu tiếng Việt để tìm "noi com" vẫn ra "Nồi cơm". */
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

export const catalogHandlers = [
  http.get(url(API.CATALOG.PRODUCTS), async ({ request }) => {
    await delay(400);
    const sp = new URL(request.url).searchParams;
    const q = normalize(sp.get("q") ?? "").trim();
    const categoryId = sp.get("categoryId");
    const status = sp.get("status");
    const stockLevel = sp.get("stockLevel");
    const page = Math.max(0, Number(sp.get("page") ?? 0));
    const size = Math.min(100, Math.max(1, Number(sp.get("size") ?? 10)));

    const filtered = mockProducts
      .map(toProduct)
      .filter(
        (p) =>
          !q ||
          normalize(p.name).includes(q) ||
          p.variants.some((x) => x.sku.toLowerCase().includes(q)),
      )
      .filter((p) => !categoryId || p.categoryId === categoryId)
      .filter((p) => !status || p.status === status)
      .filter((p) => !stockLevel || p.stockLevel === stockLevel)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)); // mới cập nhật lên đầu

    const body: PageResponse<Product> = {
      content: filtered.slice(page * size, page * size + size),
      page,
      size,
      totalElements: filtered.length,
      totalPages: Math.ceil(filtered.length / size),
    };
    return HttpResponse.json(body);
  }),

  http.get(url(API.CATALOG.PRODUCT(":id")), async ({ params }) => {
    await delay(300);
    const row = mockProducts.find((p) => p.id === params.id);
    if (!row)
      return HttpResponse.json(
        { message: "Product not found." },
        { status: 404 },
      );
    return HttpResponse.json(toProduct(row));
  }),

  /** Dừng bán (HIDDEN) / bán lại (ACTIVE). */
  http.put(
    url(API.CATALOG.PRODUCT_STATUS(":id")),
    async ({ request, params }) => {
      await delay(400);
      const denied = requireEditProducts(request);
      if (denied) return denied;

      const row = mockProducts.find((p) => p.id === params.id);
      if (!row)
        return HttpResponse.json(
          { message: "Product not found." },
          { status: 404 },
        );

      const { status } = (await request.json()) as { status: ProductStatus };
      if (status !== ProductStatus.ACTIVE && status !== ProductStatus.HIDDEN) {
        return HttpResponse.json(
          { message: "Invalid status." },
          { status: 400 },
        );
      }
      row.status = status;
      row.updatedHoursAgo = (OPENED_AT - Date.now()) / 3_600_000; // → updatedAt = bây giờ
      return HttpResponse.json(toProduct(row));
    },
  ),

  /** Xoá hẳn – chỉ khi sản phẩm chưa nằm trong đơn nào. */
  http.delete(url(API.CATALOG.PRODUCT(":id")), async ({ request, params }) => {
    await delay(400);
    const denied = requireEditProducts(request);
    if (denied) return denied;

    const index = mockProducts.findIndex((p) => p.id === params.id);
    if (index < 0)
      return HttpResponse.json(
        { message: "Product not found." },
        { status: 404 },
      );
    if (mockProducts[index].hasOrders) {
      return HttpResponse.json(
        {
          message:
            "This product is already in at least one order. You can only stop selling it.",
        },
        { status: 409 },
      );
    }
    mockProducts.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // ---------------- Categories ----------------

  http.get(url(API.CATALOG.CATEGORIES), async () => {
    await delay(300);
    const list = [...mockCategories]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(toCategory);
    return HttpResponse.json(list);
  }),

  http.post(url(API.CATALOG.CATEGORIES), async ({ request }) => {
    await delay(400);
    const denied = requireEditProducts(request);
    if (denied) return denied;

    const { name } = (await request.json()) as CategoryRequest;
    const invalid = validateCategoryName(name);
    if (invalid) return invalid;

    const row: MockCategoryRow = { id: `c${Date.now()}`, name: name.trim() };
    mockCategories.push(row);
    return HttpResponse.json(toCategory(row), { status: 201 });
  }),

  http.put(url(API.CATALOG.CATEGORY(":id")), async ({ request, params }) => {
    await delay(400);
    const denied = requireEditProducts(request);
    if (denied) return denied;

    const row = mockCategories.find((c) => c.id === params.id);
    if (!row)
      return HttpResponse.json(
        { message: "Category not found." },
        { status: 404 },
      );

    const { name } = (await request.json()) as CategoryRequest;
    const invalid = validateCategoryName(name, row.id);
    if (invalid) return invalid;

    row.name = name.trim();
    return HttpResponse.json(toCategory(row));
  }),

  http.delete(url(API.CATALOG.CATEGORY(":id")), async ({ request, params }) => {
    await delay(400);
    const denied = requireEditProducts(request);
    if (denied) return denied;

    const index = mockCategories.findIndex((c) => c.id === params.id);
    if (index < 0)
      return HttpResponse.json(
        { message: "Category not found." },
        { status: 404 },
      );

    // BE luôn tự kiểm tra lại, kể cả khi FE đã chặn trước
    const count = mockProducts.filter((p) => p.categoryId === params.id).length;
    if (count > 0) {
      return HttpResponse.json(
        {
          message: `This category still has ${count} product(s). Move them to another category first.`,
        },
        { status: 409 },
      );
    }
    mockCategories.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];

// ---------------- Helpers cho Categories ----------------

function toCategory(row: MockCategoryRow): Category {
  const products = mockProducts.filter((p) => p.categoryId === row.id);
  return {
    ...row,
    productCount: products.length,
    hiddenProductCount: products.filter(
      (p) => p.status === ProductStatus.HIDDEN,
    ).length,
  };
}

/** Giống BE: không có quyền "Edit products" → 403, dù FE đã ẩn nút. */
function requireEditProducts(request: Request) {
  const user = userFromHeader(request.headers.get("Authorization"));
  if (!user)
    return HttpResponse.json({ message: "Session expired." }, { status: 401 });
  if (!user.permissions.editProducts) {
    return HttpResponse.json(
      { message: 'You need the "Edit products" permission to do this.' },
      { status: 403 },
    );
  }
  return null;
}

const MAX_CATEGORY_NAME = 50;

function validateCategoryName(name: string | undefined, exceptId?: string) {
  const trimmed = (name ?? "").trim();
  if (!trimmed)
    return HttpResponse.json(
      { message: "Category name is required." },
      { status: 400 },
    );
  if (trimmed.length > MAX_CATEGORY_NAME) {
    return HttpResponse.json(
      {
        message: `Category name must be ${MAX_CATEGORY_NAME} characters or less.`,
      },
      { status: 400 },
    );
  }
  const duplicate = mockCategories.some(
    (c) => c.id !== exceptId && c.name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (duplicate)
    return HttpResponse.json(
      { message: "A category with this name already exists." },
      { status: 409 },
    );
  return null;
}
