import { useEffect, useState } from "react";

/**
 * Trả về giá trị sau khi người dùng NGỪNG thay đổi `delay` ms.
 * Dùng cho ô tìm kiếm: gõ "noi com" chỉ gọi API 1 lần thay vì 7 lần.
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // gõ tiếp trước khi hết giờ → huỷ lần cũ
  }, [value, delay]);

  return debounced;
}
