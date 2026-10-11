import { isAxiosError } from "axios";

// Lỗi HTTP 404 từ API (dùng để không retry các query "không tìm thấy")
export const isNotFoundError = (error: unknown): boolean =>
  isAxiosError(error) && error.response?.status === 404;

// Lấy thông điệp lỗi hiển thị cho người dùng từ lỗi axios/Error bất kỳ
export const getErrorMessage = (error: unknown, fallback = "Đã có lỗi xảy ra"): string => {
  if (isAxiosError(error)) {
    const body = error.response?.data as { message?: string } | undefined;
    return body?.message || error.message || fallback;
  }
  if (error instanceof Error) return error.message || fallback;
  return fallback;
};
