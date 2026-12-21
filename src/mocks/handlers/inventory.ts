import { delay, http, HttpResponse } from "msw";
import { API } from "@/constants/apiEndpoints";
import { ProductStatus, StockLevel } from "@/features/catalog/types/enums";
import {
  MovementType,
  REASONS_BY_SLIP_TYPE,
  SLIP_REASON_LABEL,
  SlipReason,
} from "@/features/inventory/types/enums";
import type {
  StockCountRequest,
  StockLevelPage,
  StockLevelRow,
  StockMovement,
  StockSlipRequest,
} from "@/features/inventory/types/inventory";
import { lastMovementOf, recordMovement } from "../data/inventory";
import { mockProducts } from "../data/products";
import { userFromHeader } from "./auth";
import { stockLevelOf } from "./catalog";
import type { PageResponse } from "@/lib/apiTypes";
import { mockMovements } from "../data/inventory";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";
const url = (path: string) => `${BASE}${path}`;

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

/** Tất cả biến thể của sản phẩm ĐANG BÁN, dạng 1 dòng / biến thể. */
function allRows(): StockLevelRow[] {
  return mockProducts
    .filter((p) => p.status === ProductStatus.ACTIVE)
    .flatMap((p) =>
      p.variants.map((v) => ({
        variantId: v.id,
        productId: p.id,
        productName: p.name,
        imageUrl: p.imageUrl,
        optionNames: p.options.map((o) => o.name),
        optionValues: v.optionValues,
        sku: v.sku,
        stock: v.stock,
        stockLevel: stockLevelOf(v.stock),
        updatedAt: lastMovementOf(v.id)?.createdAt ?? new Date().toISOString(),
      })),
    );
}

export const inventoryHandlers = [
  http.get(url(API.INVENTORY.LEVELS), async ({ request }) => {
    await delay(400);
    const sp = new URL(request.url).searchParams;
    const q = normalize(sp.get("q") ?? "").trim();
    const level = sp.get("stockLevel");
    const page = Math.max(0, Number(sp.get("page") ?? 0));
    const size = Math.min(100, Math.max(1, Number(sp.get("size") ?? 20)));

    const rows = allRows();
    const filtered = rows
      .filter(
        (r) =>
          !q ||
          normalize(r.productName).includes(q) ||
          r.sku.toLowerCase().includes(q) ||
          r.optionValues.some((v) => normalize(v).includes(q)),
      )
      .filter((r) => !level || r.stockLevel === level);

    const body: StockLevelPage = {
      content: filtered.slice(page * size, page * size + size),
      page,
      size,
      totalElements: filtered.length,
      totalPages: Math.ceil(filtered.length / size),
      // Số liệu tổng tính trên TẤT CẢ biến thể đang bán, không phụ thuộc bộ lọc
      summary: {
        totalVariants: rows.length,
        lowCount: rows.filter((r) => r.stockLevel === StockLevel.LOW).length,
        outCount: rows.filter((r) => r.stockLevel === StockLevel.OUT).length,
      },
    };
    return HttpResponse.json(body);
  }),

  /** Lịch sử kho: mọi phiếu, mới nhất lên đầu. Ai đăng nhập cũng xem được (chỉ đọc). */
  http.get(url(API.INVENTORY.MOVEMENTS), async ({ request }) => {
    await delay(400);
    const sp = new URL(request.url).searchParams;
    const q = normalize(sp.get("q") ?? "").trim();
    const type = sp.get("type");
    const variantId = sp.get("variantId");
    const page = Math.max(0, Number(sp.get("page") ?? 0));
    const size = Math.min(100, Math.max(1, Number(sp.get("size") ?? 20)));

    const filtered = [...mockMovements]
      .reverse() // mới nhất lên đầu (sổ được ghi theo thứ tự thời gian)
      .filter(
        (m) =>
          !q ||
          normalize(m.productName).includes(q) ||
          m.sku.toLowerCase().includes(q) ||
          normalize(m.variantLabel ?? "").includes(q),
      )
      .filter((m) => !type || m.type === type)
      .filter((m) => !variantId || m.variantId === variantId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const body: PageResponse<StockMovement> = {
      content: filtered.slice(page * size, page * size + size),
      page,
      size,
      totalElements: filtered.length,
      totalPages: Math.ceil(filtered.length / size),
    };
    return HttpResponse.json(body);
  }),

  /** Kiểm kê: ghi phiếu COUNT. Tồn kho đã đổi so với lúc mở form → 409 (optimistic locking). */
  http.post(url(API.INVENTORY.COUNTS), async ({ request }) => {
    await delay(500);
    const user = userFromHeader(request.headers.get("Authorization"));
    if (!user)
      return HttpResponse.json(
        { message: "Session expired." },
        { status: 401 },
      );
    if (!user.permissions.editProducts) {
      return HttpResponse.json(
        { message: 'You need the "Edit products" permission to count stock.' },
        { status: 403 },
      );
    }

    const body = (await request.json()) as StockCountRequest;
    const product = mockProducts.find((p) =>
      p.variants.some((v) => v.id === body.variantId),
    );
    const variant = product?.variants.find((v) => v.id === body.variantId);
    if (!product || !variant)
      return HttpResponse.json(
        { message: "Variant not found." },
        { status: 404 },
      );

    if (!Number.isInteger(body.actual) || body.actual < 0) {
      return HttpResponse.json(
        { message: "Actual stock must be a whole number ≥ 0." },
        { status: 400 },
      );
    }
    if (variant.stock !== body.expectedBefore) {
      return HttpResponse.json(
        {
          message:
            "System stock changed while you were counting. Nothing was saved.",
          currentStock: variant.stock,
          lastMovement: lastMovementOf(variant.id),
        },
        { status: 409 },
      );
    }

    const movement = recordMovement(product, variant, {
      type: MovementType.COUNT,
      after: body.actual,
      note: (body.note ?? "").trim(),
      by: { id: user.id, name: user.name },
    });
    return HttpResponse.json(movement, { status: 201 });
  }),

  /**
   * Phiếu nhập/xuất: mỗi dòng → 1 phiếu kho (cùng lý do, ghi chú).
   * "Tất cả hoặc không": có 1 dòng lỗi thì không lưu dòng nào.
   */
  http.post(url(API.INVENTORY.SLIPS), async ({ request }) => {
    await delay(600);
    const user = userFromHeader(request.headers.get("Authorization"));
    if (!user)
      return HttpResponse.json(
        { message: "Session expired." },
        { status: 401 },
      );
    if (!user.permissions.editProducts) {
      return HttpResponse.json(
        {
          message:
            'You need the "Edit products" permission to record stock in/out.',
        },
        { status: 403 },
      );
    }

    const body = (await request.json()) as StockSlipRequest;
    const bad = (message: string) =>
      HttpResponse.json({ message }, { status: 400 });
    if (body.type !== MovementType.IN && body.type !== MovementType.OUT)
      return bad("Invalid slip type.");
    if (!REASONS_BY_SLIP_TYPE[body.type].includes(body.reason))
      return bad("Invalid reason for this slip type.");
    if (body.reason === SlipReason.OTHER && !body.note?.trim())
      return bad('Please add a note when the reason is "Other".');
    if (!Array.isArray(body.items) || body.items.length === 0)
      return bad("Add at least 1 item to the slip.");
    if (body.items.length > 200)
      return bad("A slip can have at most 200 items.");
    if (new Set(body.items.map((x) => x.variantId)).size !== body.items.length)
      return bad("The same item is on the slip twice.");

    // Tìm sản phẩm + biến thể cho từng dòng
    const lines = body.items.map((x) => {
      const product = mockProducts.find((p) =>
        p.variants.some((v) => v.id === x.variantId),
      );
      return {
        ...x,
        product,
        variant: product?.variants.find((v) => v.id === x.variantId),
      };
    });
    for (const l of lines) {
      if (!l.product || !l.variant)
        return bad("An item on the slip no longer exists.");
      if (l.product.status !== ProductStatus.ACTIVE)
        return bad(`"${l.product.name}" is not on sale.`);
      if (!Number.isInteger(l.quantity) || l.quantity <= 0)
        return bad("Quantity must be a whole number greater than 0.");
    }

    // Phiếu XUẤT: kiểm tra đủ hàng NGAY LÚC LƯU (tồn kho có thể đã đổi từ lúc mở trang)
    if (body.type === MovementType.OUT) {
      const short = lines
        .filter((l) => l.variant!.stock < l.quantity)
        .map((l) => ({
          variantId: l.variantId,
          currentStock: l.variant!.stock,
          message: `Only ${l.variant!.stock} in stock.`,
        }));
      if (short.length) {
        return HttpResponse.json(
          {
            message: "Some items don't have enough stock. Nothing was saved.",
            items: short,
          },
          { status: 409 },
        );
      }
    }

    const sign = body.type === MovementType.IN ? 1 : -1;
    const movements = lines.map((l) =>
      recordMovement(l.product!, l.variant!, {
        type: body.type,
        after: l.variant!.stock + sign * l.quantity,
        reason: SLIP_REASON_LABEL[body.reason],
        note: body.note?.trim() ?? "",
        by: { id: user.id, name: user.name },
      }),
    );
    return HttpResponse.json({ movements }, { status: 201 });
  }),
];
