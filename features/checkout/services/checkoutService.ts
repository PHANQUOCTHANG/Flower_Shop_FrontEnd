import axios from "@/lib/axios";
import { isAxiosError } from "axios";
import { ApiResponse } from "@/types/response";
import {
  CreateOrderData,
  CreateOrderResult,
  DeliveryDayInfo,
  OrderPreview,
  OrderPreviewRequest,
  OrderResponse,
  OrderStatusSnapshot,
} from "@/types/order";

const ORDERS_API = "/orders";

// Lỗi 422 (Zod) → gộp các dòng lỗi thành một thông báo đọc được
const toValidationError = (error: unknown): Error | null => {
  if (isAxiosError(error) && error.response?.status === 422) {
    const body = error.response.data as { details?: string[]; message?: string } | undefined;
    const details = body?.details ?? [];
    const validationError = new Error(details.length ? details.join("\n") : body?.message || "Dữ liệu không hợp lệ");
    validationError.name = "ValidationError";
    return validationError;
  }
  return null;
};

export const checkoutService = {
  // Khung giờ giao còn nhận (không truyền date → danh sách ngày sắp tới)
  getDeliveryDays: async (): Promise<DeliveryDayInfo[]> => {
    const response = await axios.get<ApiResponse<DeliveryDayInfo[]>>("/delivery/slots");
    return response.data.data;
  },

  // Xem trước tiền — cùng hàm tính với đặt hàng ở server
  preview: async (data: OrderPreviewRequest): Promise<OrderPreview> => {
    const response = await axios.post<ApiResponse<OrderPreview>>(`${ORDERS_API}/preview`, data);
    return response.data.data;
  },

  // Đặt hàng đồng bộ. Idempotency-Key chống double-click / retry mạng tạo 2 đơn.
  createOrder: async (data: CreateOrderData, idempotencyKey: string): Promise<CreateOrderResult> => {
    try {
      const response = await axios.post<ApiResponse<CreateOrderResult>>(ORDERS_API, data, {
        headers: { "Idempotency-Key": idempotencyKey },
      });
      return response.data.data;
    } catch (error: unknown) {
      throw toValidationError(error) ?? error;
    }
  },

  // Trạng thái gọn cho trang kết quả (server tự hỏi lại cổng khi đang chờ thanh toán)
  getStatus: async (orderId: string): Promise<OrderStatusSnapshot> => {
    const response = await axios.get<ApiResponse<OrderStatusSnapshot>>(`${ORDERS_API}/${orderId}/status`);
    return response.data.data;
  },

  // Chi tiết đơn của chính khách hàng
  getOrderById: async (orderId: string): Promise<OrderResponse> => {
    const response = await axios.get<ApiResponse<OrderResponse>>(`${ORDERS_API}/${orderId}`);
    return response.data.data;
  },

  // Tạo lại liên kết thanh toán cho đơn online đang chờ
  retryPayment: async (orderId: string): Promise<{ paymentUrl: string; order: OrderResponse }> => {
    const response = await axios.post<ApiResponse<{ paymentUrl: string; order: OrderResponse }>>(
      `${ORDERS_API}/${orderId}/pay`,
    );
    return response.data.data;
  },

  // Khách tự huỷ đơn (chờ thanh toán / chờ xác nhận)
  cancelOrder: async (orderId: string, reason?: string): Promise<OrderResponse> => {
    const response = await axios.patch<ApiResponse<OrderResponse>>(`${ORDERS_API}/${orderId}/cancel`, {
      reason: reason || undefined,
    });
    return response.data.data;
  },
};
