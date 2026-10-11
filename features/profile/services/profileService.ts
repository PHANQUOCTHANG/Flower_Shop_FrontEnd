import axios from "@/lib/axios";
import { ApiResponse } from "@/types/response";
import {
  MyOrdersResponse,
  ChangePasswordRequest,
  ChangePasswordResponse,
  UserProfile,
} from "@/features/profile/types/profile";

const ORDERS_API = "/orders";
const AUTH_API = "/auth";
const USERS_API = "/users";

export interface UpdateProfilePayload {
  fullName?: string;
  phone?: string;
}

/**
 * Dịch vụ quản lý hồ sơ người dùng
 */
export const profileService = {
  // Lấy danh sách đơn hàng của chính khách hàng
  getMyOrders: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    sort?: string;
  }): Promise<MyOrdersResponse> => {
    const response = await axios.get<MyOrdersResponse>(`${ORDERS_API}/me`, {
      params,
    });
    return response.data;
  },

  // Hồ sơ của chính mình
  getMe: async (): Promise<UserProfile> => {
    const response = await axios.get<ApiResponse<UserProfile>>(`${USERS_API}/me`);
    return response.data.data;
  },

  // Sửa tên / số điện thoại
  updateProfile: async (payload: UpdateProfilePayload): Promise<UserProfile> => {
    const response = await axios.patch<ApiResponse<UserProfile>>(`${USERS_API}/me`, payload);
    return response.data.data;
  },

  // Đổi ảnh đại diện (multipart, field "avatar")
  uploadAvatar: async (file: File): Promise<UserProfile> => {
    const formData = new FormData();
    formData.append("avatar", file);
    const response = await axios.post<ApiResponse<UserProfile>>(`${USERS_API}/me/avatar`, formData);
    return response.data.data;
  },

  // Đổi mật khẩu - yêu cầu người dùng đã đăng nhập
  changePassword: async (
    data: ChangePasswordRequest,
  ): Promise<ChangePasswordResponse> => {
    const response = await axios.post<ChangePasswordResponse>(
      `${AUTH_API}/change-password`,
      data,
    );
    return response.data;
  },
};
