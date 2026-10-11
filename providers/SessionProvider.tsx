"use client";

import { useEffect, useRef } from "react";
import { isAxiosError } from "axios";
import { useAuthStore } from "@/stores/auth.store";
import { refreshSessionService, logoutSessionService } from "@/features/auth/services/authService";

/**
 * SessionProvider — xử lý "cold start":
 * Khi mở tab mới không có access token trong sessionStorage nhưng còn cookie
 * refreshToken (httpOnly) → gọi refresh một lần để khôi phục phiên.
 *
 *  A. Đã có token → isSessionReady = true từ onRehydrateStorage, không làm gì.
 *  B. Không có token → gọi /auth/refresh-token:
 *     - thành công: setAuth() (isSessionReady = true)
 *     - 401/403: cookie hỏng/hết hạn → gọi /auth/logout để chắc chắn xoá cookie,
 *       tránh proxy chuyển hướng vòng lặp; đánh dấu "chưa đăng nhập"
 *     - lỗi mạng/5xx: đánh dấu sẵn sàng nhưng không xoá cookie (lần tải sau thử lại)
 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, isHydrated, setAuth, logout, setSessionReady } = useAuthStore();
  const hasTried = useRef(false);

  useEffect(() => {
    if (!isHydrated) return;
    if (accessToken) return;
    if (hasTried.current) return;
    hasTried.current = true;

    const tryRefreshSession = async () => {
      try {
        const { accessToken: newToken, user } = await refreshSessionService();
        setAuth(newToken, { ...user, name: user.name || user.fullName || "" });
      } catch (error) {
        logout();
        setSessionReady();
        const status = isAxiosError(error) ? error.response?.status : undefined;
        if (status === 401 || status === 403) {
          logoutSessionService().catch(() => null);
        }
      }
    };

    void tryRefreshSession();
  }, [isHydrated, accessToken, setAuth, logout, setSessionReady]);

  return <>{children}</>;
}
