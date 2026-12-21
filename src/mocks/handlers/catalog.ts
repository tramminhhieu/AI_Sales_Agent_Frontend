import { delay, http, HttpResponse } from "msw";
import { API } from "@/constants/apiEndpoints";
import type {
  Category,
  CategoryRequest,
} from "@/features/catalog/types/category";
import type { Product, ProductRequest } from "@/features/catalog/types/product";
import { ProductStatus, StockLevel } from "@/features/catalog/types/enums";
import type { PageResponse } from "@/lib/apiTypes";
import { mockCategories, type MockCategoryRow } from "../data/categories";
import {
  mockProducts,
  type MockProductRow,
  type MockVariantRow,
} from "../data/products";
import { userFromHeader } from "./auth";
import { MAX_PRODUCT_OPTIONS } from "@/features/catalog/types/product";
import { MovementType } from "@/features/inventory/types/enums";
import { recordMovement } from "../data/inventory";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";
const url = (path: string) => `${BASE}${path}`;

/** Ngưỡng "sắp hết" — đây là quy tắc của BE, mock chỉ bắt chước. */
const LOW_STOCK_THRESHOLD = 5;
const OPENED_AT = Date.now();

export const stockLevelOf = (qty: number) =>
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

  /** Thêm sản phẩm mới. */
  http.post(url(API.CATALOG.PRODUCTS), async ({ request }) => {
    await delay(600);
    const denied = requireEditProducts(request);
    if (denied) return denied;

    const body = (await request.json()) as ProductRequest;
    const invalid = validateProductRequest(body, null);
    if (invalid) return invalid;

    const row: MockProductRow = {
      id: `p${Date.now()}`,
      name: body.name.trim(),
      description: body.description.trim(),
      categoryId: body.categoryId,
      options: cleanOptions(body),
      // Tạo biến thể với tồn kho 0, rồi ghi phiếu "Opening stock" ở dưới → tồn kho chỉ đổi qua phiếu
      variants: body.variants.map((x) =>
        newVariantRow(x.sku, x.price, 0, x.optionValues),
      ),
      status: ProductStatus.ACTIVE,
      imageUrl: body.imageUrl,
      hasOrders: false,
      updatedHoursAgo: (OPENED_AT - Date.now()) / 3_600_000,
    };
    // BE thật: mỗi biến thể có tồn đầu > 0 → ghi 1 phiếu "Opening stock" vào lịch sử kho
    mockProducts.unshift(row);
    const by = actorOf(request);
    row.variants.forEach((v, i) =>
      recordMovement(row, v, {
        type: MovementType.OPENING,
        after: body.variants[i].openingStock ?? 0,
        by,
      }),
    );
  }),

  /** Sửa sản phẩm. Biến thể cũ giữ nguyên tồn kho; biến thể mới lấy tồn đầu. */
  http.put(url(API.CATALOG.PRODUCT(":id")), async ({ request, params }) => {
    await delay(600);
    const denied = requireEditProducts(request);
    if (denied) return denied;

    const row = mockProducts.find((p) => p.id === params.id);
    if (!row)
      return HttpResponse.json(
        { message: "Product not found." },
        { status: 404 },
      );

    const body = (await request.json()) as ProductRequest;
    const invalid = validateProductRequest(body, row);
    if (invalid) return invalid;

    row.name = body.name.trim();
    row.description = body.description.trim();
    row.categoryId = body.categoryId;
    row.imageUrl = body.imageUrl;
    row.options = cleanOptions(body);
    const newOnes: { variant: MockVariantRow; opening: number }[] = [];
    row.variants = body.variants.map((x) => {
      const old = x.id ? row.variants.find((o) => o.id === x.id) : undefined;
      if (old)
        return {
          ...old,
          sku: x.sku.trim() || old.sku,
          price: x.price,
          optionValues: x.optionValues,
        };
      const created = newVariantRow(x.sku, x.price, 0, x.optionValues);
      newOnes.push({ variant: created, opening: x.openingStock ?? 0 });
      return created;
    });
    // Biến thể MỚI → ghi phiếu "Opening stock". Biến thể cũ giữ nguyên tồn kho, không ghi gì.
    const by = actorOf(request);
    newOnes.forEach(({ variant, opening }) =>
      recordMovement(row, variant, {
        type: MovementType.OPENING,
        after: opening,
        by,
      }),
    );
    row.updatedHoursAgo = (OPENED_AT - Date.now()) / 3_600_000;
    return HttpResponse.json(toProduct(row));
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

// ---------------- Helpers cho thêm / sửa sản phẩm ----------------

const bad = (message: string, status = 400) =>
  HttpResponse.json({ message }, { status });
const isWholeNumber = (n: unknown) =>
  typeof n === "number" && Number.isInteger(n);

function cleanOptions(body: ProductRequest) {
  return body.options.map((o) => ({
    name: o.name.trim(),
    values: o.values.map((v) => v.trim()),
  }));
}

function generateSku(taken: Set<string>): string {
  let sku: string;
  do sku = `SKU-${Math.floor(100000 + Math.random() * 900000)}`;
  while (taken.has(sku.toLowerCase()));
  taken.add(sku.toLowerCase());
  return sku;
}

/** SKU dùng chung cho mọi biến thể mới tạo trong 1 request (để tự sinh không bị trùng). */
let skuPool = new Set<string>();

function newVariantRow(
  sku: string,
  price: number,
  stock: number,
  optionValues: string[],
): MockVariantRow {
  return {
    id: `v${Date.now()}${Math.floor(Math.random() * 1000)}`,
    sku: sku.trim() || generateSku(skuPool),
    optionValues,
    price,
    stock,
  };
}

/** Giống BE: kiểm tra lại toàn bộ, kể cả những gì FE đã kiểm tra. */
function validateProductRequest(
  body: ProductRequest,
  existing: MockProductRow | null,
) {
  const name = (body.name ?? "").trim();
  if (!name) return bad("Product name is required.");
  if (name.length > 150)
    return bad("Product name must be 150 characters or less.");
  if (!mockCategories.some((c) => c.id === body.categoryId))
    return bad("Please choose a category.");

  const options = cleanOptions(body);
  if (options.length > MAX_PRODUCT_OPTIONS)
    return bad(`A product can have at most ${MAX_PRODUCT_OPTIONS} options.`);
  const optionNames = new Set<string>();
  for (const o of options) {
    if (!o.name) return bad("Every option needs a name.");
    if (optionNames.has(o.name.toLowerCase()))
      return bad(`Option "${o.name}" is used twice.`);
    optionNames.add(o.name.toLowerCase());
    if (o.values.length === 0 || o.values.some((v) => !v))
      return bad(`Option "${o.name}" needs at least one value.`);
    if (
      new Set(o.values.map((v) => v.toLowerCase())).size !== o.values.length
    ) {
      return bad(`Option "${o.name}" has duplicate values.`);
    }
  }

  // Phải có đúng 1 biến thể cho mỗi tổ hợp
  const expected = options.reduce((n, o) => n * o.values.length, 1);
  if (body.variants.length !== expected)
    return bad(
      "Variants don't match the options. Please reload and try again.",
    );
  const combos = new Set<string>();
  for (const x of body.variants) {
    if (
      x.optionValues.length !== options.length ||
      x.optionValues.some((v, i) => !options[i].values.includes(v))
    ) {
      return bad("Variants don't match the options.");
    }
    const key = JSON.stringify(x.optionValues);
    if (combos.has(key)) return bad("Two variants have the same options.");
    combos.add(key);
    if (!isWholeNumber(x.price) || x.price <= 0)
      return bad("Every price must be a whole number greater than 0.");
    if (
      !x.id &&
      x.openingStock !== undefined &&
      (!isWholeNumber(x.openingStock) || x.openingStock < 0)
    ) {
      return bad("Opening stock must be a whole number ≥ 0.");
    }
    if (x.id && !existing?.variants.some((o) => o.id === x.id))
      return bad("Unknown variant.");
  }

  // SKU không được trùng với sản phẩm khác, cũng không trùng trong chính request
  const ownIds = new Set(existing?.variants.map((v) => v.id) ?? []);
  const taken = new Set<string>();
  mockProducts.forEach((p) =>
    p.variants.forEach(
      (v) => !ownIds.has(v.id) && taken.add(v.sku.toLowerCase()),
    ),
  );
  const seen = new Set<string>();
  for (const x of body.variants) {
    const sku = x.sku.trim().toLowerCase();
    if (!sku) continue;
    if (taken.has(sku) || seen.has(sku))
      return bad(`SKU "${x.sku.trim()}" already exists.`, 409);
    seen.add(sku);
  }
  skuPool = new Set([...taken, ...seen]);

  // Sản phẩm đã có đơn: chỉ được THÊM, không được bỏ biến thể / giá trị / đổi loại tuỳ chọn cũ
  if (existing?.hasOrders) {
    const keptAll = existing.variants.every((old) =>
      body.variants.some((x) => x.id === old.id),
    );
    const sameOptionTypes =
      existing.options.length === options.length &&
      existing.options.every(
        (o, i) =>
          o.name === options[i].name &&
          o.values.every((v) => options[i].values.includes(v)),
      );
    if (!keptAll || !sameOptionTypes) {
      return bad(
        "This product is already in orders. You can add new option values, but can't remove or rename existing ones.",
        409,
      );
    }
  }
  return null;
}

/** Người đang gọi API → ghi vào phiếu kho. */
function actorOf(request: Request) {
  const user = userFromHeader(request.headers.get("Authorization"));
  return user ? { id: user.id, name: user.name } : null;
}
