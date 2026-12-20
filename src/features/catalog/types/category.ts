export interface Category {
  id: string;
  name: string;
  /** Tổng số sản phẩm trong danh mục (kể cả sản phẩm đã ẩn). BE tính sẵn. */
  productCount: number;
  /** Trong đó, số sản phẩm đã ẩn. */
  hiddenProductCount: number;
}

/** Body khi thêm mới hoặc đổi tên. */
export interface CategoryRequest {
  name: string;
}
