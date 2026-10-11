import type { PoliciesConfig } from "@/features/admin/settings/types/settings.types";

export type PolicySlug = "shipping" | "returns" | "payment" | "privacy" | "terms" | "faq";

export interface PolicyPageMeta {
  title: string;
  description: string;
  // Khoá trong settings.policies (faq là mảng riêng)
  key: keyof PoliciesConfig;
}

export const POLICY_PAGES: Record<PolicySlug, PolicyPageMeta> = {
  shipping: { title: "Chính sách giao hàng", description: "Khu vực, khung giờ và phí giao hoa.", key: "shipping" },
  returns: { title: "Chính sách đổi trả & hoàn tiền", description: "Điều kiện đổi hoa, khiếu nại và hoàn tiền.", key: "returns" },
  payment: { title: "Chính sách thanh toán", description: "Các hình thức thanh toán được hỗ trợ.", key: "payment" },
  privacy: { title: "Chính sách bảo mật", description: "Cách chúng tôi thu thập và bảo vệ dữ liệu của bạn.", key: "privacy" },
  terms: { title: "Điều khoản sử dụng", description: "Điều khoản khi đặt hàng trên website.", key: "terms" },
  faq: { title: "Câu hỏi thường gặp", description: "Giải đáp các thắc mắc phổ biến khi đặt hoa.", key: "faq" },
};

export const isPolicySlug = (slug: string): slug is PolicySlug => slug in POLICY_PAGES;

export const POLICY_LINKS: { href: string; label: string }[] = (Object.keys(POLICY_PAGES) as PolicySlug[]).map((slug) => ({
  href: `/policies/${slug}`,
  label: POLICY_PAGES[slug].title,
}));
