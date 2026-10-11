import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// ─── Constants ────────────────────────────────────────────────────────────────

// Routes yêu cầu đăng nhập (user thông thường). /cart mở cho khách vãng lai (giỏ lưu trình duyệt).
const PROTECTED_CLIENT_ROUTES = ["/checkout", "/profile", "/order-completed", "/favorite"];

// Vai trò được vào khung quản trị (STAFF bị API giới hạn theo ma trận quyền)
const ADMIN_AREA_ROLES = new Set(["ADMIN", "STAFF"]);

// ─── Security Headers (bổ sung cho headers() trong next.config) ───────────────

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const sessionSecret = process.env.SESSION_COOKIE_SECRET
  ? new TextEncoder().encode(process.env.SESSION_COOKIE_SECRET)
  : null;

/**
 * Lấy vai trò từ cookie "session" (JWT do backend ký bằng SESSION_COOKIE_SECRET).
 * Không tin cookie "role" thô — người dùng có thể tự đặt nó trong trình duyệt.
 * Khi chưa cấu hình secret: tạm dùng cookie role (kèm cảnh báo) để không khoá admin.
 */
async function extractUserRole(request: NextRequest): Promise<string> {
  const session = request.cookies.get("session")?.value;
  if (sessionSecret) {
    if (!session) return "";
    try {
      const { payload } = await jwtVerify(session, sessionSecret, { algorithms: ["HS256"] });
      return String(payload.role ?? "").toUpperCase();
    } catch {
      return "";
    }
  }
  if (process.env.NODE_ENV !== "production") {
    console.warn("[proxy] SESSION_COOKIE_SECRET chưa cấu hình — đang tin cookie role chưa ký");
  }
  return (request.cookies.get("role")?.value ?? "").toUpperCase();
}

// Chỉ cho phép callbackUrl nội bộ (bắt đầu bằng "/" và không phải "//")
export const safeCallbackUrl = (value: string | null, fallback: string): string =>
  value && value.startsWith("/") && !value.startsWith("//") ? value : fallback;

// ─── Proxy Core ───────────────────────────────────────────────────────────────

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;

  const refreshToken = request.cookies.get("refreshToken")?.value;
  const isAuthenticated = Boolean(refreshToken);

  const isProtectedAdminRoute = pathname.startsWith("/admin") && pathname !== "/admin/login";
  const isProtectedClientRoute = PROTECTED_CLIENT_ROUTES.some((route) => pathname.startsWith(route));

  // 1. Khu vực quản trị
  if (isProtectedAdminRoute) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname + search);
      return applySecurityHeaders(NextResponse.redirect(loginUrl));
    }
    const userRole = await extractUserRole(request);
    if (!ADMIN_AREA_ROLES.has(userRole)) {
      return applySecurityHeaders(NextResponse.rewrite(new URL("/access-denied", request.url)));
    }
  }

  // 2. Route khách cần đăng nhập
  if (isProtectedClientRoute && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname + search);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  // 3. Đã đăng nhập → không vào lại trang login
  if (isAuthenticated) {
    if (pathname === "/login") {
      const target = safeCallbackUrl(request.nextUrl.searchParams.get("callbackUrl"), "/");
      return applySecurityHeaders(NextResponse.redirect(new URL(target, request.url)));
    }
    if (pathname === "/admin/login") {
      const userRole = await extractUserRole(request);
      if (ADMIN_AREA_ROLES.has(userRole)) {
        const target = safeCallbackUrl(request.nextUrl.searchParams.get("callbackUrl"), "/admin/dashboard");
        return applySecurityHeaders(NextResponse.redirect(new URL(target, request.url)));
      }
    }
  }

  return applySecurityHeaders(NextResponse.next());
}

// ─── Matcher ──────────────────────────────────────────────────────────────────

export const config = {
  matcher: [
    "/checkout/:path*",
    "/profile/:path*",
    "/order-completed/:path*",
    "/favorite/:path*",
    "/login",
    "/admin/:path*",
  ],
};
