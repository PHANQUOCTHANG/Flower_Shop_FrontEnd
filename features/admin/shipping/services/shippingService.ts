import api from "@/lib/axios";
import { ApiResponse } from "@/types/response";

export interface ShippingZone {
  id: string;
  provinceCode: string;
  provinceName: string;
  districtCode: string | null;
  districtName: string | null;
  fee: number | string;
  expressFee: number | string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingZoneInput {
  provinceCode: string;
  provinceName: string;
  districtCode?: string | null;
  districtName?: string | null;
  fee: number;
  expressFee?: number | null;
  isActive?: boolean;
}

const unwrap = <T>(res: { data: ApiResponse<T> }, fallback: string): T => {
  if (res.data.status !== "success") throw new Error(res.data.message || fallback);
  return res.data.data;
};

export const shippingService = {
  async listZones(): Promise<ShippingZone[]> {
    const res = await api.get<ApiResponse<ShippingZone[]>>("/shipping/admin/zones");
    return unwrap(res, "Không tải được vùng giao hàng") ?? [];
  },
  async createZone(data: ShippingZoneInput): Promise<ShippingZone> {
    const res = await api.post<ApiResponse<ShippingZone>>("/shipping/admin/zones", data);
    return unwrap(res, "Không tạo được vùng giao hàng");
  },
  async updateZone(id: string, data: Partial<ShippingZoneInput>): Promise<ShippingZone> {
    const res = await api.patch<ApiResponse<ShippingZone>>(`/shipping/admin/zones/${id}`, data);
    return unwrap(res, "Không cập nhật được vùng giao hàng");
  },
  async deleteZone(id: string): Promise<void> {
    const res = await api.delete<ApiResponse<null>>(`/shipping/admin/zones/${id}`);
    unwrap(res, "Không xoá được vùng giao hàng");
  },
};
