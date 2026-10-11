import api from "@/lib/axios";
import { ApiResponse } from "@/types/response";
import { LoginPayload, LoginResponse } from "@/types/auth";
import { getErrorMessage } from "@/utils/httpError";

// Đăng nhập bằng email / mật khẩu
export const loginService = async (loginRequest: LoginPayload): Promise<LoginResponse> => {
  try {
    const response = await api.post<ApiResponse<LoginResponse>>("/auth/login", {
      email: loginRequest.email,
      password: loginRequest.password,
      // "ADMIN" từ trang quản trị: backend từ chối tài khoản khách vào khung admin
      role: loginRequest.role,
      rememberMe: loginRequest.rememberMe || false,
    });
    if (response.data.status === "error") {
      throw new Error(response.data.message || "Đăng nhập thất bại");
    }
    return response.data.data;
  } catch (error: unknown) {
    throw new Error(getErrorMessage(error, "Lỗi khi đăng nhập. Vui lòng thử lại."));
  }
};

// Đăng nhập bằng Google — gửi ID token (credential), không gửi access token
export const loginWithGoogleService = async (credential: string): Promise<LoginResponse> => {
  try {
    const response = await api.post<ApiResponse<LoginResponse>>("/auth/google", { token: credential });
    if (response.data.status === "error") {
      throw new Error(response.data.message || "Đăng nhập Google thất bại");
    }
    return response.data.data;
  } catch (error: unknown) {
    throw new Error(getErrorMessage(error, "Lỗi khi đăng nhập Google. Vui lòng thử lại."));
  }
};
