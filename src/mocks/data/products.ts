import type { ProductVariant } from "@/features/catalog/types/product";
import { ProductStatus } from "@/features/catalog/types/enums";

/**
 * Dữ liệu "trong database" giả. Chỉ chứa dữ liệu gốc;
 * các field tổng hợp (minPrice, totalStock, stockLevel...) do handler tính như BE thật.
 */
export interface MockProductRow {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  optionName: string | null;
  variants: ProductVariant[];
  status: ProductStatus;
  imageUrl: string | null;
  /** Số giờ trước thời điểm mở app, để "Last updated" luôn trông thật. */
  updatedHoursAgo: number;
}

let vid = 0;
/** Tạo nhanh 1 variant. */
const v = (
  sku: string,
  price: number,
  stock: number,
  optionValue: string | null = null,
): ProductVariant => ({
  id: `v${++vid}`,
  sku,
  optionValue,
  price,
  stock,
});

const { ACTIVE, HIDDEN } = ProductStatus;

export const mockProducts: MockProductRow[] = [
  {
    id: "p1",
    name: "Nồi cơm điện Sharp 1.8L",
    description: "Lòng niêu, giữ ấm 12 giờ.",
    categoryId: "c1",
    optionName: null,
    variants: [v("SHP-RC18", 890000, 12)],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 2,
  },
  {
    id: "p2",
    name: "Chảo chống dính Sunhouse",
    description: "5 lớp, dùng được bếp từ.",
    categoryId: "c2",
    optionName: "Size",
    variants: [
      v("SH-PAN20", 189000, 8, "20 cm"),
      v("SH-PAN24", 229000, 0, "24 cm"),
      v("SH-PAN28", 269000, 5, "28 cm"),
    ],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 5,
  },
  {
    id: "p3",
    name: "Bình giữ nhiệt Lock&Lock",
    description: "Giữ nóng 12 giờ, giữ lạnh 24 giờ.",
    categoryId: "c4",
    optionName: "Capacity",
    variants: [
      v("LL-TB350", 259000, 20, "350 ml"),
      v("LL-TB500", 319000, 14, "500 ml"),
    ],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 26,
  },
  {
    id: "p4",
    name: "Máy xay sinh tố Philips",
    description: "600W, cối thuỷ tinh 1.5L.",
    categoryId: "c1",
    optionName: null,
    variants: [v("PH-BL600", 1150000, 0)],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 30,
  },
  {
    id: "p5",
    name: "Nước lau sàn Sunlight 1kg",
    description: "Sạch bóng, thơm lâu.",
    categoryId: "c3",
    optionName: "Scent",
    variants: [
      v("SL-FC-LILY", 45000, 60, "Lily"),
      v("SL-FC-LEMON", 45000, 0, "Lemon"),
    ],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 48,
  },
  {
    id: "p6",
    name: "Hộp đựng thực phẩm Lock&Lock (bộ 3)",
    description: "",
    categoryId: "c4",
    optionName: null,
    variants: [v("LL-FB3", 199000, 3)],
    status: HIDDEN,
    imageUrl: null,
    updatedHoursAgo: 72,
  },
  {
    id: "p7",
    name: "Kệ để đồ nhà tắm 2 tầng",
    description: "Inox 304, không cần khoan.",
    categoryId: "c5",
    optionName: null,
    variants: [v("BT-RACK2", 175000, 9)],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 80,
  },
  {
    id: "p8",
    name: "Ấm siêu tốc Kangaroo 1.7L",
    description: "Tự ngắt khi sôi.",
    categoryId: "c1",
    optionName: null,
    variants: [v("KG-KT17", 320000, 25)],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 96,
  },
  {
    id: "p9",
    name: "Nồi chiên không dầu Lock&Lock 5.2L",
    description: "Dung tích 5.2L, 8 chế độ nấu.",
    categoryId: "c1",
    optionName: null,
    variants: [v("LL-AF52", 1590000, 4)],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 1,
  },
  {
    id: "p10",
    name: "Bộ dao inox 5 món",
    description: "Kèm giá đỡ gỗ.",
    categoryId: "c2",
    optionName: null,
    variants: [v("KN-SET5", 350000, 12)],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 120,
  },
  {
    id: "p11",
    name: "Khăn lau bếp microfiber",
    description: "Thấm hút tốt, không xơ.",
    categoryId: "c3",
    optionName: "Color",
    variants: [
      v("MF-BLUE", 25000, 40, "Blue"),
      v("MF-GREY", 25000, 35, "Grey"),
    ],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 140,
  },
  {
    id: "p12",
    name: "Thùng rác đạp chân 12L",
    description: "Nắp đóng êm.",
    categoryId: "c5",
    optionName: null,
    variants: [v("TR-12L", 210000, 0)],
    status: HIDDEN,
    imageUrl: null,
    updatedHoursAgo: 200,
  },
  {
    id: "p13",
    name: "Hộp cơm giữ nhiệt 3 tầng",
    description: "Inox, kèm túi.",
    categoryId: "c4",
    optionName: null,
    variants: [v("HC-3T", 149000, 18)],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 230,
  },
  {
    id: "p14",
    name: "Nồi inox 3 đáy Sunhouse",
    description: "Dùng mọi loại bếp.",
    categoryId: "c2",
    optionName: "Size",
    variants: [
      v("SH-POT18", 280000, 2, "18 cm"),
      v("SH-POT22", 340000, 1, "22 cm"),
    ],
    status: ACTIVE,
    imageUrl: null,
    updatedHoursAgo: 300,
  },
];
