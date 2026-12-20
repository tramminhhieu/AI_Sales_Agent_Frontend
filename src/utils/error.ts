import { isAxiosError } from "axios";

/** Format lỗi BE (và MSW) trả về: { message: string } */
interface ApiErrorBody {
  message?: string;
}

/**
 * Lấy câu báo lỗi dễ hiểu từ lỗi axios.
 * Ưu tiên message của BE; mất mạng hoặc lỗi lạ thì dùng câu mặc định.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) return "Can't connect to the server. Please check your internet.";
    return error.response.data?.message ?? fallback;
  }
  return fallback;
}