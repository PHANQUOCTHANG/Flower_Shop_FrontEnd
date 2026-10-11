import { useMutation, useQuery } from "@tanstack/react-query";
import api from "@/lib/axios";
import { ApiResponse } from "@/types/response";
import { getErrorMessage } from "@/utils/httpError";

interface CreateReviewPayload {
  // Dòng đơn đã hoàn tất — mỗi dòng đánh giá một lần
  orderItemId: string;
  rating: number;
  content?: string;
  files?: File[]; // File thực tế — gửi kèm multipart/form-data
}

export interface PendingReviewItem {
  orderItemId: string;
  orderId: string;
  orderCode: string;
  completedAt: string | null;
  productId: string;
  productName: string;
  productSlug: string;
  thumbnail: string | null;
  quantity: number;
}

export const useCreateReview = () => {
  return useMutation({
    mutationFn: async (payload: CreateReviewPayload) => {
      const formData = new FormData();
      formData.append("orderItemId", payload.orderItemId);
      formData.append("rating", String(payload.rating));
      if (payload.content) formData.append("content", payload.content);
      // Append từng file — backend multer đọc field "media"
      payload.files?.forEach((file) => formData.append("media", file));

      try {
        const { data } = await api.post("/reviews", formData);
        return data;
      } catch (error) {
        throw new Error(getErrorMessage(error, "Lỗi khi gửi đánh giá"));
      }
    },
  });
};

// Sản phẩm đã mua (đơn hoàn tất) chưa đánh giá
export const usePendingReviews = (enabled = true) =>
  useQuery({
    queryKey: ["reviews", "pending"],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<PendingReviewItem[]>>("/reviews/me/pending");
      return data.data ?? [];
    },
    enabled,
    staleTime: 60_000,
  });
