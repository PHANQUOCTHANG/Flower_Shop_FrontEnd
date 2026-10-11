import api from "@/lib/axios";
import { ApiResponse, PaginationMeta } from "@/types/response";
import { OrderResponse, OrderStatusValue, PaymentStatusValue } from "@/types/order";

export interface GetOrdersParams {
  page?: number;
  limit?: number;
  search?: string;
  sort?: "newest" | "oldest" | "price-asc" | "price-desc";
  status?: OrderStatusValue;
  paymentStatus?: PaymentStatusValue;
  paymentMethod?: string;
  dateFrom?: string;
  dateTo?: string;
}

export type OrderStatusCounts = Partial<Record<OrderStatusValue | "refund_pending", number>>;

interface OrdersMeta extends PaginationMeta {
  statusCounts?: OrderStatusCounts;
}

interface OrdersListResponse {
  orders: OrderResponse[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  message: string;
  meta?: OrdersMeta;
}

const unwrap = <T>(res: { data: ApiResponse<T> }, fallbackMessage: string): T => {
  if (res.data.status !== "success") {
    throw new Error(res.data.message || fallbackMessage);
  }
  return res.data.data;
};

export const orderService = {
  async getOrders(params?: GetOrdersParams): Promise<OrdersListResponse> {
    const res = await api.get<ApiResponse<OrderResponse[]>>("/orders", {
      params: {
        page: params?.page || 1,
        limit: params?.limit || 10,
        ...(params?.search && { search: params.search }),
        ...(params?.status && { status: params.status }),
        ...(params?.paymentStatus && { paymentStatus: params.paymentStatus }),
        ...(params?.paymentMethod && { paymentMethod: params.paymentMethod }),
        ...(params?.dateFrom && { dateFrom: params.dateFrom }),
        ...(params?.dateTo && { dateTo: params.dateTo }),
        ...(params?.sort && { sort: params.sort }),
      },
    });

    const orders = unwrap(res, "Không tải được danh sách đơn hàng") ?? [];

    return {
      orders,
      pagination: {
        total: res.data.meta?.total ?? 0,
        page: res.data.meta?.page ?? 1,
        limit: res.data.meta?.limit ?? 10,
        totalPages: res.data.meta?.totalPages ?? 0,
      },
      meta: res.data.meta,
      message: res.data.message || "Success",
    };
  },

  async getOrderById(orderId: string): Promise<OrderResponse> {
    const res = await api.get<ApiResponse<OrderResponse>>(`/orders/${orderId}`);
    return unwrap(res, "Không tải được đơn hàng");
  },

  async updateOrderStatus(orderId: string, status: string): Promise<OrderResponse> {
    const res = await api.patch<ApiResponse<OrderResponse>>(`/orders/${orderId}`, { status });
    return unwrap(res, "Không cập nhật được trạng thái đơn hàng");
  },

  // Khách tự huỷ (pending_payment / pending)
  async cancelOrder(orderId: string, reason?: string): Promise<OrderResponse> {
    const res = await api.patch<ApiResponse<OrderResponse>>(`/orders/${orderId}/cancel`, {
      reason: reason || undefined,
    });
    return unwrap(res, "Không huỷ được đơn hàng");
  },

  // Admin/Staff huỷ kèm lý do
  async adminCancelOrder(orderId: string, reason: string): Promise<OrderResponse> {
    const res = await api.patch<ApiResponse<OrderResponse>>(`/orders/${orderId}/admin-cancel`, { reason });
    return unwrap(res, "Không huỷ được đơn hàng");
  },

  // Admin ghi nhận đã thu tiền / đã hoàn tiền
  async updatePayment(orderId: string, action: "mark_paid" | "mark_refunded", note?: string): Promise<OrderResponse> {
    const res = await api.patch<ApiResponse<OrderResponse>>(`/orders/${orderId}/payment`, { action, note });
    return unwrap(res, "Không cập nhật được thanh toán");
  },

  // Nhân viên lưu ghi chú nội bộ
  async updateInternalNote(orderId: string, internalNote: string): Promise<OrderResponse> {
    const res = await api.patch<ApiResponse<OrderResponse>>(`/orders/${orderId}/internal-note`, { internalNote });
    return unwrap(res, "Không lưu được ghi chú nội bộ");
  },

  // Khách thanh toán lại đơn online đang chờ
  async retryPayment(orderId: string): Promise<{ paymentUrl: string; order: OrderResponse }> {
    const res = await api.post<ApiResponse<{ paymentUrl: string; order: OrderResponse }>>(`/orders/${orderId}/pay`);
    return unwrap(res, "Không tạo được liên kết thanh toán");
  },
};
