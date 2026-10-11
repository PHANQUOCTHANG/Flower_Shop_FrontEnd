// ─── Trạng thái dùng chung (khớp giá trị chữ thường của backend) ──────────
export type OrderStatusValue =
  | "pending_payment"
  | "pending"
  | "processing"
  | "shipping"
  | "completed"
  | "cancelled";

export type PaymentStatusValue = "unpaid" | "paid" | "refund_pending" | "refunded";

export type PaymentMethodValue = "bank" | "cod" | "vnpay" | "zalopay";

// ─── Chi tiết đơn ──────────────────────────────────────────────────────────
export interface OrderItemDetail {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  thumbnail: string | null;
  quantity: number;
  price: number;
  subtotal: number;
  isReview?: boolean;
}

export interface UserBrief {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
}

export interface OrderPayment {
  id: string;
  gateway: string;
  txnRef: string;
  gatewayTxnNo: string | null;
  amount: number;
  status: "PENDING" | "SUCCESS" | "FAILED" | "EXPIRED" | "REFUND_PENDING" | "REFUNDED" | string;
  paidAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface OrderHistoryEntry {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  actorType: "CUSTOMER" | "ADMIN" | "SYSTEM" | string;
  reason: string | null;
  createdAt: string;
}

export interface OrderResponse {
  id: string;
  orderCode: string;
  totalPrice: number;
  status: OrderStatusValue | string;
  name: string | null;
  shippingAddress: string | null;
  shippingPhone: string | null;
  paymentMethod: PaymentMethodValue | string | null;
  paymentStatus: PaymentStatusValue | string;
  paidAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  note: string | null;
  paymentExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDetail[];
  payments?: OrderPayment[];
  history?: OrderHistoryEntry[];
  user?: UserBrief;
}

export interface OrdersPaginatedResponse {
  data: OrderResponse[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ─── Đặt hàng ──────────────────────────────────────────────────────────────
// Server tính tiền từ giỏ hàng — client không gửi items/totalPrice
export interface CreateOrderData {
  name: string;
  shippingAddress: string;
  shippingPhone: string;
  paymentMethod: PaymentMethodValue;
  note?: string;
}

export interface CreateOrderResult {
  orderId: string;
  orderCode: string;
  status: string;
  paymentMethod: string | null;
  totalPrice: number;
  paymentUrl?: string;
  saleFallbackProductIds: string[];
  reused: boolean;
}

export interface OrderStatusSnapshot {
  id: string;
  orderCode: string;
  status: OrderStatusValue | string;
  paymentStatus: PaymentStatusValue | string;
  paymentMethod: string | null;
  totalPrice: number;
  paymentExpiresAt: string | null;
}
