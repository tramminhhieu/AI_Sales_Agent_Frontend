export interface MockCategoryRow {
  id: string;
  name: string;
}

export const mockCategories: MockCategoryRow[] = [
  { id: "c1", name: "Kitchen appliances" },
  { id: "c2", name: "Cookware" },
  { id: "c3", name: "Cleaning" },
  { id: "c4", name: "Storage" },
  { id: "c5", name: "Bathroom" },
  { id: "c6", name: "Outdoor" }, // chưa có sản phẩm → xoá được, để test
];
