import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { useAuthStore, User } from "@/stores/auth.store";

// ─── Types ───────────────────────────────────────────────────────────────────

interface CustomConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface ApiErrorResponse {
  message?: string;
}

interface RefreshUser {
  id: string;
  email: string;
  fullName: string;
  avatar?: string | null;
  phone?: string | null;
  role?: string;
}

interface RefreshTokenResponse {
  accessToken?: string;
  user?: RefreshUser;
  data?: { accessToken?: string; user?: RefreshUser };
}

// ─── Constants ───────────────────────────────────────────────────────────────

const isServer = typeof window === "undefined";
const BASE_URL = isServer
  ? process.env.BACKEND_URL || "http://localhost:5000/api/v1"
  : process.env.NEXT_PUBLIC_API_URL || "/api/v1";

const REFRESH_ENDPOINT = "/auth/refresh-token";

/** Các endpoint không kích hoạt refresh khi nhận 401 (login sai mật khẩu, v.v.) */
const AUTH_ENDPOINTS = ["/auth/login", "/auth/register", "/auth/forgot-password", "/auth/google", REFRESH_ENDPOINT];

// ─── Instances ────────────────────────────────────────────────────────────────

// Không đặt Content-Type mặc định: axios tự chọn application/json cho object
// và multipart/form-data (kèm boundary) cho FormData — ép JSON làm upload hỏng.
const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

/** Instance riêng chỉ để gọi refresh token — tránh vòng lặp interceptor. */
const refreshClient = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 10000,
});

// ─── Đồng bộ phiên giữa các tab ──────────────────────────────────────────────
// Token nằm trong sessionStorage (mỗi tab một bản). Khi một tab refresh xong, nó
// phát token mới cho các tab khác để chúng không gọi refresh thêm (backend xoay vòng
// refresh token; nhiều lời gọi gần nhau được dung thứ 10 giây, nhưng tốt nhất là tránh).
type AuthMessage = { type: "token"; accessToken: string; user?: User } | { type: "logout" };

const channel: BroadcastChannel | null =
  !isServer && "BroadcastChannel" in window ? new BroadcastChannel("auth") : null;

channel?.addEventListener("message", (event: MessageEvent<AuthMessage>) => {
  const msg = event.data;
  if (msg?.type === "token") {
    const store = useAuthStore.getState();
    if (msg.user) store.setAuth(msg.accessToken, msg.user);
    else store.setAccessToken(msg.accessToken);
  } else if (msg?.type === "logout") {
    useAuthStore.getState().logout();
  }
});

export const broadcastAuth = (msg: AuthMessage) => channel?.postMessage(msg);

// ─── Refresh lock ─────────────────────────────────────────────────────────────

let refreshPromise: Promise<string> | null = null;
let isRedirecting = false;

const isAuthEndpoint = (url?: string): boolean => AUTH_ENDPOINTS.some((endpoint) => url?.includes(endpoint));

const extractAccessToken = (data: RefreshTokenResponse): string | null =>
  data?.accessToken ?? data?.data?.accessToken ?? null;

const toStoreUser = (u: RefreshUser, previous: User | null): User => ({
  ...(previous ?? {}),
  id: u.id,
  email: u.email,
  name: u.fullName,
  fullName: u.fullName,
  role: u.role ?? previous?.role,
  avatar: u.avatar ?? previous?.avatar ?? null,
  phone: u.phone ?? previous?.phone ?? null,
});

const doRefresh = async (): Promise<string> => {
  const response: AxiosResponse<RefreshTokenResponse> = await refreshClient.post(REFRESH_ENDPOINT);
  const newToken = extractAccessToken(response.data);
  if (!newToken) throw new Error("No access token in refresh response");

  const userData = response.data?.user ?? response.data?.data?.user;
  const store = useAuthStore.getState();
  const user = userData ? toStoreUser(userData, store.user) : undefined;
  if (user) store.setAuth(newToken, user);
  else store.setAccessToken(newToken);

  broadcastAuth({ type: "token", accessToken: newToken, user });
  return newToken;
};

/**
 * Chỉ một tab (và một lời gọi trong tab) refresh tại một thời điểm.
 * Dùng Web Locks khi có; tab khác lấy được khoá sau sẽ thấy token mới đã được
 * tab trước phát qua BroadcastChannel và không gọi API nữa.
 */
const requestNewAccessToken = async (staleToken: string | null): Promise<string> => {
  const run = async () => {
    const current = useAuthStore.getState().accessToken;
    if (current && current !== staleToken) return current; // tab khác đã refresh xong
    return doRefresh();
  };

  if (!isServer && "locks" in navigator && navigator.locks) {
    return navigator.locks.request("auth-refresh", run);
  }
  return run();
};

// ─── Đăng xuất khi phiên không còn hợp lệ ────────────────────────────────────

const forceLogout = () => {
  useAuthStore.getState().logout();
  broadcastAuth({ type: "logout" });

  if (!isRedirecting && !isServer) {
    isRedirecting = true;
    // Gọi API logout để xoá HttpOnly cookies rồi về trang đăng nhập tương ứng
    fetch(BASE_URL + "/auth/logout", { method: "POST", credentials: "include" }).finally(() => {
      const isAdmin = window.location.pathname.startsWith("/admin");
      const callback = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = isAdmin
        ? `/admin/login?session_expired=true&callbackUrl=${callback}`
        : `/login?session_expired=true&callbackUrl=${callback}`;
    });
  }
};

// ─── Request interceptor ──────────────────────────────────────────────────────

api.interceptors.request.use((config) => {
  if (isServer) return config;
  const token = useAuthStore.getState().accessToken;
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Response interceptor ────────────────────────────────────────────────────

api.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const responseData = error.response?.data as ApiErrorResponse | undefined;
    if (responseData?.message) error.message = responseData.message;

    const originalRequest = error.config as CustomConfig | undefined;

    if (!error.response || !originalRequest) {
      error.message = "Kết nối máy chủ bị gián đoạn, vui lòng kiểm tra mạng hoặc thử lại sau! 🌸";
      return Promise.reject(error);
    }

    const { status } = error.response;

    if (status >= 500) {
      error.message = "Hệ thống đang gặp sự cố kỹ thuật, vui lòng thử lại sau ít phút! 🌷";
    }

    if (status !== 401) return Promise.reject(error);
    if (isAuthEndpoint(originalRequest.url)) return Promise.reject(error);
    if (!originalRequest.headers.Authorization) return Promise.reject(error); // request public

    if (originalRequest._retry) {
      forceLogout();
      return Promise.reject(error);
    }
    originalRequest._retry = true;

    const staleToken = useAuthStore.getState().accessToken;

    try {
      if (!refreshPromise) {
        refreshPromise = requestNewAccessToken(staleToken).finally(() => {
          refreshPromise = null;
        });
      }
      const newToken = await refreshPromise;
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      const refreshStatus = (refreshError as AxiosError)?.response?.status;
      // Chỉ đăng xuất khi server khẳng định phiên không hợp lệ (401/403).
      // Lỗi mạng / 5xx: giữ phiên, báo lỗi để người dùng thử lại.
      if (refreshStatus === 401 || refreshStatus === 403) {
        forceLogout();
      }
      return Promise.reject(refreshError);
    }
  },
);

export default api;
