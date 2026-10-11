import api from "@/lib/axios";
import { ApiResponse } from "@/types/response";
import { RefreshSessionResponse } from "@/types/auth";

// Lấy accessToken mới từ refreshToken cookie (httpOnly) — backend tự đọc cookie
export const refreshSessionService = async (): Promise<RefreshSessionResponse> => {
  const response = await api.post<ApiResponse<RefreshSessionResponse>>("/auth/refresh-token");
  return response.data.data;
};

// Xoá cookie phiên phía server (dùng khi refresh thất bại để tránh vòng lặp chuyển hướng)
export const logoutSessionService = async (): Promise<void> => {
  await api.post("/auth/logout");
};

export interface MeResponse {
  id: string;
  fullName: string;
  email: string;
  role: string;
  phone: string | null;
  avatar: string | null;
  hasPassword: boolean;
  permissions: string[];
  createdAt: string;
}

// Hồ sơ + danh sách quyền của người đang đăng nhập
export const fetchMeService = async (): Promise<MeResponse> => {
  const response = await api.get<ApiResponse<MeResponse>>("/auth/me");
  return response.data.data;
};
