/**
 * Một trang dữ liệu. Tên field theo Page của Spring Boot
 * để BE trả về thẳng, FE không phải đổi tên.
 * `page` đếm từ 0 (giống Spring); UI tự cộng 1 khi hiển thị.
 */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** Tham số phân trang gửi lên BE. */
export interface PageParams {
  page: number;
  size: number;
}
