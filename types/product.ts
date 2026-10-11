// ─── Hình ảnh và Danh mục ──────────────────────────────────────────

export interface ProductImage {
  id: string;
  url: string;
  isPrimary: boolean;
  sortOrder?: number;
  width?: number | null;
  height?: number | null;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  thumbnailUrl?: string | null;
  parentId?: string | null;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

// ─── Sản phẩm chính ───────────────────────────────────────────────

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description?: string | null;
  price: number;
  comparePrice: number | null;
  costPrice?: number | null;
  sku: string | null;
  // Còn hàng (admin bật/tắt) và tồn kho (null = không theo dõi)
  isAvailable: boolean;
  stockQuantity: number | null;
  lowStockThreshold?: number | null;
  // Thống kê thật từ đánh giá / đơn hoàn tất
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  thumbnailUrl: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  images: ProductImage[];
  categories: ProductCategory[];
  salePrice?: number | null; // Giá khuyến mãi từ campaign (nếu có)
}

// ─── UI & Hiển thị ───────────────────────────────────────────────

export interface SimilarProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  salePrice?: number | null; // Giá khuyến mãi từ campaign (nếu có)
  thumbnailUrl: string | null;
  images: ProductImage[];
}

export interface Review {
  id: number | string;
  user: string;
  rating: number;
  date: string;
  comment: string;
}

export type ViewMode = "grid" | "list";

// Sản phẩm còn mua được không (ngừng bán / tạm hết / hết tồn)
export const isProductPurchasable = (p: Pick<Product, "isAvailable" | "stockQuantity" | "status">): boolean =>
  p.status === "active" && p.isAvailable !== false && (p.stockQuantity == null || p.stockQuantity > 0);

// Số lượng tối đa có thể mua (tồn kho hoặc giới hạn mỗi dòng giỏ)
export const MAX_QTY_PER_LINE = 50;
export const getMaxPurchaseQty = (p: Pick<Product, "stockQuantity">): number =>
  p.stockQuantity == null ? MAX_QTY_PER_LINE : Math.min(MAX_QTY_PER_LINE, Math.max(0, p.stockQuantity));

export const PRODUCTS_CONFIG = {
  ITEMS_PER_PAGE: 6,
  CATEGORIES_LIMIT: 10,
  DEFAULT_VIEW: "grid" as const,
  DEFAULT_SORT: "newest" as const,
  ROUTE: "/products" as const,
} as const;
