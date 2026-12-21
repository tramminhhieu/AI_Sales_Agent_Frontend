import type { ProductOption } from "@/features/catalog/types/product";
import { ProductStatus } from "@/features/catalog/types/enums";

/** Biến thể "trong database": chưa có stockLevel (BE tính lúc trả về). */
export interface MockVariantRow {
  id: string;
  sku: string;
  optionValues: string[];
  price: number;
  stock: number;
}

/**
 * Sản phẩm "trong database". Chỉ chứa dữ liệu gốc;
 * các field tổng hợp (minPrice, totalStock, stockLevel...) do handler tính như BE thật.
 */
export interface MockProductRow {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  options: ProductOption[];
  variants: MockVariantRow[];
  status: ProductStatus;
  imageUrl: string | null;
  hasOrders: boolean;
  /** Số giờ trước thời điểm mở app, để "Last updated" luôn trông thật. */
  updatedHoursAgo: number;
}

let vid = 0;
/** Tạo nhanh 1 biến thể: v(sku, giá, tồn kho, ...giá trị tuỳ chọn theo đúng thứ tự options). */
const v = (sku: string, price: number, stock: number, ...optionValues: string[]): MockVariantRow => ({
  id: `v${++vid}`, sku, optionValues, price, stock,
});

const { ACTIVE, HIDDEN } = ProductStatus;

export const mockProducts: MockProductRow[] = [
  // ---- Không có tuỳ chọn ----
  {
    id: "p1", name: "Nồi cơm điện Sharp 1.8L", description: "Lòng niêu, giữ ấm 12 giờ.", categoryId: "c1",
    options: [], variants: [v("SHP-RC18", 890000, 12)],
    status: ACTIVE, imageUrl: null, hasOrders: true, updatedHoursAgo: 2,
  },
  // ---- 1 loại tuỳ chọn ----
  {
    id: "p2", name: "Chảo chống dính Sunhouse", description: "5 lớp, dùng được bếp từ.", categoryId: "c2",
    options: [{ name: "Size", values: ["20 cm", "24 cm", "28 cm"] }],
    variants: [v("SH-PAN20", 189000, 8, "20 cm"), v("SH-PAN24", 229000, 0, "24 cm"), v("SH-PAN28", 269000, 5, "28 cm")],
    status: ACTIVE, imageUrl: null, hasOrders: true, updatedHoursAgo: 5,
  },
  // ---- 2 loại tuỳ chọn: dung tích × màu ----
  {
    id: "p3", name: "Bình giữ nhiệt Lock&Lock", description: "Giữ nóng 12 giờ, giữ lạnh 24 giờ.", categoryId: "c4",
    options: [
      { name: "Capacity", values: ["350 ml", "500 ml"] },
      { name: "Color", values: ["Black", "Blue"] },
    ],
    variants: [
      v("LL-TB350-BK", 259000, 20, "350 ml", "Black"),
      v("LL-TB350-BL", 259000, 0, "350 ml", "Blue"),
      v("LL-TB500-BK", 319000, 14, "500 ml", "Black"),
      v("LL-TB500-BL", 319000, 3, "500 ml", "Blue"),
    ],
    status: ACTIVE, imageUrl: null, hasOrders: true, updatedHoursAgo: 26,
  },
  {
    id: "p4", name: "Máy xay sinh tố Philips", description: "600W, cối thuỷ tinh 1.5L.", categoryId: "c1",
    options: [], variants: [v("PH-BL600", 1150000, 0)],
    status: ACTIVE, imageUrl: null, hasOrders: true, updatedHoursAgo: 30,
  },
  // ---- 2 loại tuỳ chọn: khối lượng × mùi hương ----
  {
    id: "p5", name: "Nước lau sàn Sunlight", description: "Sạch bóng, thơm lâu.", categoryId: "c3",
    options: [
      { name: "Weight", values: ["1 kg", "2 kg"] },
      { name: "Scent", values: ["Lily", "Lemon"] },
    ],
    variants: [
      v("SL-FC1-LILY", 45000, 60, "1 kg", "Lily"),
      v("SL-FC1-LEMON", 45000, 0, "1 kg", "Lemon"),
      v("SL-FC2-LILY", 82000, 25, "2 kg", "Lily"),
      v("SL-FC2-LEMON", 82000, 4, "2 kg", "Lemon"),
    ],
    status: ACTIVE, imageUrl: null, hasOrders: true, updatedHoursAgo: 48,
  },
  {
    id: "p6", name: "Hộp đựng thực phẩm Lock&Lock (bộ 3)", description: "", categoryId: "c4",
    options: [], variants: [v("LL-FB3", 199000, 3)],
    status: HIDDEN, imageUrl: null, hasOrders: true, updatedHoursAgo: 72,
  },
  {
    id: "p7", name: "Kệ để đồ nhà tắm 2 tầng", description: "Inox 304, không cần khoan.", categoryId: "c5",
    options: [], variants: [v("BT-RACK2", 175000, 9)],
    status: ACTIVE, imageUrl: null, hasOrders: false, updatedHoursAgo: 80,
  },
  {
    id: "p8", name: "Ấm siêu tốc Kangaroo 1.7L", description: "Tự ngắt khi sôi.", categoryId: "c1",
    options: [{ name: "Color", values: ["White", "Black"] }],
    variants: [v("KG-KT17-WH", 320000, 15, "White"), v("KG-KT17-BK", 320000, 10, "Black")],
    status: ACTIVE, imageUrl: null, hasOrders: true, updatedHoursAgo: 96,
  },
  {
    id: "p9", name: "Nồi chiên không dầu Lock&Lock 5.2L", description: "Dung tích 5.2L, 8 chế độ nấu.", categoryId: "c1",
    options: [], variants: [v("LL-AF52", 1590000, 4)],
    status: ACTIVE, imageUrl: null, hasOrders: false, updatedHoursAgo: 1,
  },
  {
    id: "p10", name: "Bộ dao inox 5 món", description: "Kèm giá đỡ gỗ.", categoryId: "c2",
    options: [], variants: [v("KN-SET5", 350000, 12)],
    status: ACTIVE, imageUrl: null, hasOrders: false, updatedHoursAgo: 120,
  },
  {
    id: "p11", name: "Khăn lau bếp microfiber", description: "Thấm hút tốt, không xơ.", categoryId: "c3",
    options: [{ name: "Color", values: ["Blue", "Grey"] }],
    variants: [v("MF-BLUE", 25000, 40, "Blue"), v("MF-GREY", 25000, 35, "Grey")],
    status: ACTIVE, imageUrl: null, hasOrders: true, updatedHoursAgo: 140,
  },
  {
    id: "p12", name: "Thùng rác đạp chân 12L", description: "Nắp đóng êm.", categoryId: "c5",
    options: [], variants: [v("TR-12L", 210000, 0)],
    status: HIDDEN, imageUrl: null, hasOrders: false, updatedHoursAgo: 200,
  },
  {
    id: "p13", name: "Hộp cơm giữ nhiệt 3 tầng", description: "Inox, kèm túi.", categoryId: "c4",
    options: [], variants: [v("HC-3T", 149000, 18)],
    status: ACTIVE, imageUrl: null, hasOrders: true, updatedHoursAgo: 230,
  },
  {
    id: "p14", name: "Nồi inox 3 đáy Sunhouse", description: "Dùng mọi loại bếp.", categoryId: "c2",
    options: [{ name: "Size", values: ["18 cm", "22 cm"] }],
    variants: [v("SH-POT18", 280000, 2, "18 cm"), v("SH-POT22", 340000, 1, "22 cm")],
    status: ACTIVE, imageUrl: null, hasOrders: false, updatedHoursAgo: 300,
  },
];