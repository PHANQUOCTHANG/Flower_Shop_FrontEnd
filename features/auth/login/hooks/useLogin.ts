"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";
import { useRouter } from "next/navigation";
import { loginService, loginWithGoogleService } from "../services/loginService";
import { LoginPayload, LoginResponse } from "@/types/auth";
import { CART_QUERY_KEY } from "@/features/cart/hooks/useCart";
import { broadcastAuth } from "@/lib/axios";

interface UseLoginReturn {
  login: (loginRequest: LoginPayload) => Promise<LoginResponse>;
  loginWithGoogle: (credential: string) => Promise<LoginResponse>;
  isLoading: boolean;
  error: Error | null;
  isSuccess: boolean;
}

const isStaffRole = (role?: string) => role === "ADMIN" || role === "STAFF";

/**
 * Đăng nhập (email/mật khẩu hoặc Google ID token):
 * - lưu token + user vào store, phát cho các tab khác
 * - xoá cache cũ (giỏ hàng, đơn hàng của người trước)
 * - chuyển hướng: callbackUrl nội bộ nếu có, admin/staff về dashboard, khách về trang chủ
 */
export const useLogin = (callbackUrl?: string): UseLoginReturn => {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const queryClient = useQueryClient();

  const handleLoginSuccess = (data: LoginResponse) => {
    const user = { ...data.user, name: data.user.name || data.user.fullName || "" };
    setAuth(data.accessToken, user);
    broadcastAuth({ type: "token", accessToken: data.accessToken, user });
    queryClient.clear();
    queryClient.removeQueries({ queryKey: CART_QUERY_KEY });

    if (callbackUrl) return router.push(callbackUrl);
    if (isStaffRole(data.user.role)) return router.push("/admin/dashboard");
    router.push("/");
  };

  const loginMutation = useMutation({
    mutationFn: loginService,
    onSuccess: handleLoginSuccess,
  });

  const loginWithGoogleMutation = useMutation({
    mutationFn: loginWithGoogleService,
    onSuccess: handleLoginSuccess,
  });

  return {
    login: (loginRequest: LoginPayload) => loginMutation.mutateAsync(loginRequest),
    loginWithGoogle: (credential: string) => loginWithGoogleMutation.mutateAsync(credential),
    isLoading: loginMutation.isPending || loginWithGoogleMutation.isPending,
    error: loginMutation.error || loginWithGoogleMutation.error || null,
    isSuccess: loginMutation.isSuccess || loginWithGoogleMutation.isSuccess,
  };
};
