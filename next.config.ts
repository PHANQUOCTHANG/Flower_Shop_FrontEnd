import type { NextConfig } from "next";

// Nguồn kết nối cần cho CSP: backend socket (kết nối thẳng), Google Identity, Cloudinary, VietQR
const socketOrigin = (process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000").replace(/\/$/, "");
const wsOrigin = socketOrigin.replace(/^http/, "ws");

// Chế độ Report-Only trước (GĐ0) — theo dõi vi phạm rồi mới bật chặn thật ở GĐ2.
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://apis.google.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https://res.cloudinary.com",
  `connect-src 'self' ${socketOrigin} ${wsOrigin} https://accounts.google.com https://provinces.open-api.vn https://res.cloudinary.com`,
  "frame-src https://accounts.google.com https://www.google.com",
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  /* config options here */
  images: {
    // Loader tuỳ chỉnh: ảnh Cloudinary được Cloudinary tự resize/nén (f_auto,
    // q_auto) theo đúng width Next yêu cầu cho từng breakpoint — không còn bị
    // Next.js/Vercel tải về nén lại lần 2 (nguyên nhân chính gây ảnh mờ).
    loader: "custom",
    loaderFile: "./lib/cloudinaryLoader.ts",
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "ui-avatars.com" },
      { protocol: "https", hostname: "placehold.co" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  // Proxy API qua Vercel để tránh lỗi Third-party cookies (Bị chặn bởi Safari/Chrome)
  async rewrites() {
    // URL Backend thực tế (Render) được lấy từ env
    const backendUrl = process.env.BACKEND_URL || "http://localhost:5000/api/v1";
    
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendUrl}/:path*`, // Forward toàn bộ request /api/v1/... sang backend
      },
    ];
  },
};

export default nextConfig;
