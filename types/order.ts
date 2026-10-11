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

export interface OrderAddress {
  provinceCode: string | null;
  provinceName: string | null;
  districtCode: string | null;
  districtName: string | null;
  wardCode: string | null;
  wardName: string | null;
  streetDetail: string | null;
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

  // Các khoản tiền
  subtotal: number;
  shippingFee: number;
  surcharge: number;
  discountAmount: number;
  couponCode: string | null;

  // Giao hàng
  deliveryDate: string | null; // YYYY-MM-DD
  deliverySlot: string | null;
  callBeforeDelivery: boolean;

  // Người gửi & thiệp
  senderName: string | null;
  senderPhone: string | null;
  isAnonymous: boolean;
  cardMessage: string | null;

  address: OrderAddress;
  // Chỉ nhân viên nhận được
  internalNote?: string | null;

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

// ─── Giao hàng theo khung giờ ─────────────────────────────────────────────
export interface DeliverySlot {
  id: string;
  label: string;
  start: string;
  end: string;
  surcharge?: number;
  isExpress?: boolean;
  available: boolean;
  reason?: string;
}

export interface DeliveryDayInfo {
  date: string; // YYYY-MM-DD
  isHoliday: boolean;
  isPeakDay: boolean;
  peakLabel?: string;
  slots: DeliverySlot[];
}

// ─── Xem trước đơn (server tính) ──────────────────────────────────────────
export interface OrderPreviewRequest {
  provinceCode?: string;
  districtCode?: string;
  deliveryDate?: string;
  deliverySlot?: string;
  paymentMethod?: PaymentMethodValue;
  couponCode?: string;
}

export interface PricedLine {
  productId: string;
  name: string;
  sku: string | null;
  thumbnail: string | null;
  quantity: number;
  unitPrice: number;
  originalPrice: number;
  lineTotal: number;
  isSale: boolean;
  available: boolean;
  unavailableReason?: string;
  maxQuantity: number | null;
}

export interface OrderPreview {
  lines: PricedLine[];
  subtotal: number;
  shippingFee: number;
  surcharge: number;
  discountAmount: number;
  total: number;
  shipping: { supported: boolean; isFree: boolean; zoneLabel?: string; reason?: string };
  delivery: { ok: boolean; reason?: string; slotLabel?: string; peakLabel?: string };
  coupon: { code: string; valid: boolean; reason?: string; freeShipping: boolean } | null;
  warnings: string[];
  errors: string[];
}

// ─── Đặt hàng ──────────────────────────────────────────────────────────────
// Server tính tiền từ giỏ hàng — client không gửi items/totalPrice
export interface CreateOrderData {
  // Người nhận
  name: string;
  shippingPhone: string;
  provinceCode: string;
  provinceName: string;
  districtCode: string;
  districtName: string;
  wardCode: string;
  wardName: string;
  streetDetail: string;
  // Người đặt
  senderName?: string;
  senderPhone?: string;
  isAnonymous?: boolean;
  callBeforeDelivery?: boolean;
  // Thiệp & ghi chú
  cardMessage?: string;
  note?: string;
  // Giao hàng
  deliveryDate: string;
  deliverySlot: string;
  paymentMethod: PaymentMethodValue;
  couponCode?: string;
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
