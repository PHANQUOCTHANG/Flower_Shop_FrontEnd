import api from "@/lib/axios";
import { ApiResponse, PaginationMeta } from "@/types/response";

export type CouponType = "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  type: CouponType;
  value: number | string;
  maxDiscount: number | string | null;
  minOrderValue: number | string | null;
  startDate: string;
  endDate: string;
  usageLimit: number | null;
  usedCount: number;
  perUserLimit: number;
  firstOrderOnly: boolean;
  excludeSaleItems: boolean;
  isActive: boolean;
  createdAt: string;
  _count?: { redemptions: number };
}

export interface CouponInput {
  code: string;
  description?: string | null;
  type: CouponType;
  value: number;
  maxDiscount?: number | null;
  minOrderValue?: number | null;
  startDate: string; // ISO
  endDate: string; // ISO
  usageLimit?: number | null;
  perUserLimit: number;
  firstOrderOnly: boolean;
  excludeSaleItems: boolean;
  isActive: boolean;
}

export interface CouponListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "active" | "inactive" | "expired";
}

const unwrap = <T>(res: { data: ApiResponse<T> }, fallback: string): T => {
  if (res.data.status !== "success") throw new Error(res.data.message || fallback);
  return res.data.data;
};

export const couponService = {
  async list(params: CouponListParams): Promise<{ coupons: Coupon[]; meta?: PaginationMeta }> {
    const res = await api.get<ApiResponse<Coupon[]>>("/coupons", { params });
    return { coupons: unwrap(res, "Không tải được mã giảm giá") ?? [], meta: res.data.meta };
  },
  async create(data: CouponInput): Promise<Coupon> {
    const res = await api.post<ApiResponse<Coupon>>("/coupons", data);
    return unwrap(res, "Không tạo được mã giảm giá");
  },
  async update(id: string, data: Partial<CouponInput>): Promise<Coupon> {
    const res = await api.patch<ApiResponse<Coupon>>(`/coupons/${id}`, data);
    return unwrap(res, "Không cập nhật được mã giảm giá");
  },
  async remove(id: string): Promise<void> {
    const res = await api.delete<ApiResponse<null>>(`/coupons/${id}`);
    unwrap(res, "Không xoá được mã giảm giá");
  },
};
