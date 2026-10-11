// Auth Types Chuẩn Hóa
// Dùng chung cho toàn bộ các chức năng liên quan đăng nhập, đăng ký, quên mật khẩu

import { User } from "@/stores/auth.store";

// ─── LOGIN ────────────────────────────────────────────────────────
export interface LoginPayload {
  email: string;
  password: string;
  role: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
  user: User;
}

// ─── REGISTER ──────────────────────────────────────────────────────
export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}

export interface RegisterResponse {
  accessToken: string;
  refreshToken?: string;
  user: User;
}

// ─── SESSION & LOGOUT ──────────────────────────────────────────────
export interface RefreshSessionResponse {
  accessToken: string;
  user: User;
}

export interface LogoutResponse {
  success: boolean;
  message?: string;
}

// ─── FORGOT PASSWORD ───────────────────────────────────────────────
export interface SendOtpRequest {
  email: string;
}

export interface SendOtpResponse {
  message: string;
  expiresIn?: number;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
}

export interface VerifyOtpResponse {
  // Token dùng một lần cho bước đặt lại mật khẩu (hết hạn sau 15 phút)
  resetToken: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
  email?: string;
}
