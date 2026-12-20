import { delay, http, HttpResponse } from "msw";
import { API } from "@/constants/apiEndpoints";
import type { Product } from "@/features/catalog/types/product";
import { StockLevel } from "@/features/catalog/types/enums";
import type { PageResponse } from "@/lib/apiTypes";
import { mockCategories } from "../data/categories";
import { mockProducts, type MockProductRow } from "../data/products";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";
const url = (path: string) => `${BASE}${path}`;

/** Ngưỡng "sắp hết" — đây là quy tắc của BE, mock chỉ bắt chước. */
const LOW_STOCK_THRESHOLD = 5;
const OPENED_AT = Date.now();

/** Giả lập BE: từ dữ liệu gốc tính ra các field tổng hợp. */
function toProduct(row: MockProductRow): Product {
  const prices = row.variants.map((x) => x.price);
  const totalStock = row.variants.reduce((sum, x) => sum + x.stock, 0);
  const stockLevel =
    totalStock === 0
      ? StockLevel.OUT
      : totalStock <= LOW_STOCK_THRESHOLD
        ? StockLevel.LOW
        : StockLevel.IN_STOCK;
  const { updatedHoursAgo, ...rest } = row;
  return {
    ...rest,
    categoryName:
      mockCategories.find((c) => c.id === row.categoryId)?.name ?? "—",
    updatedAt: new Date(OPENED_AT - updatedHoursAgo * 3_600_000).toISOString(),
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    totalStock,
    stockLevel,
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

  http.get(url(API.CATALOG.CATEGORIES), async () => {
    await delay(200);
    return HttpResponse.json(mockCategories);
  }),
];
