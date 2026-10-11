"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";
import { useRouter } from "next/navigation";
import { logoutService } from "../services/logoutService";
import { LogoutResponse } from "@/types/auth";
import { useCartStore } from "@/stores/cart.store";
import { useWishlistStore } from "@/stores/wishlist.store";
import { closeSocket } from "@/lib/socket";
import { broadcastAuth } from "@/lib/axios";

interface UseLogoutReturn {
  logout: () => Promise<LogoutResponse>;
  isLoading: boolean;
  error: Error | null;
  isSuccess: boolean;
}

/**
 * Đăng xuất: gọi API xoá cookie, dọn toàn bộ dữ liệu riêng tư của phiên
 * (store auth/giỏ/yêu thích, cache React Query, socket) rồi chuyển hướng.
 * Dù API lỗi vẫn dọn phía client để người dùng kế tiếp trên cùng máy không thấy dữ liệu cũ.
 */
export const useLogout = (role?: string | undefined): UseLogoutReturn => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.logout);
  const clearCart = useCartStore((state) => state.clearCart);
  const clearWishlist = useWishlistStore((state) => state.clear);

  const cleanupAndRedirect = () => {
    clearAuth();
    clearCart();
    clearWishlist();
    closeSocket();
    queryClient.clear();
    broadcastAuth({ type: "logout" });

    if (!role || role === "CUSTOMER") router.push("/");
    else router.push("/admin/login");
  };

  const logoutMutation = useMutation({
    mutationFn: logoutService,
    onSuccess: cleanupAndRedirect,
    onError: cleanupAndRedirect,
  });

  return {
    logout: () => logoutMutation.mutateAsync(),
    isLoading: logoutMutation.isPending,
    error: logoutMutation.error,
    isSuccess: logoutMutation.isSuccess,
  };
};
