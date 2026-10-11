export interface ProductItem {
  id: string;
  name: string;
  price: number;
  salePrice?: number;
  thumbnailUrl: string;
  // null = không theo dõi tồn kho
  stockQuantity: number | null;
  isAvailable?: boolean;
  status?: string;
  deletedAt?: string | null;
}

export interface CartItemResponse {
  id: string;
  product: ProductItem;
  quantity: number;
}

export interface CartResponse {
  id: string;
  userId: string;
  items: CartItemResponse[];
  totalItems: number; // Tổng số lượng sản phẩm (ví dụ: 5 món)
  totalUniqueItems: number; // Tổng số loại sản phẩm (ví dụ: 2 loại)
}

// Sản phẩm trong giỏ có còn mua được không (ngừng bán / hết hàng)
export const isCartProductAvailable = (p: ProductItem): boolean =>
  (p.status === undefined || p.status === "active") &&
  !p.deletedAt &&
  p.isAvailable !== false &&
  (p.stockQuantity == null || p.stockQuantity > 0);
