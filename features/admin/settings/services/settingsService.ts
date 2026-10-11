import api from "@/lib/axios";
import { ApiResponse } from "@/types/response";
import { SystemSettings } from "../types/settings.types";

const unwrap = <T>(res: { data: ApiResponse<T> }, fallback: string): T => {
  if (res.data.status !== "success") throw new Error(res.data.message || fallback);
  return res.data.data;
};

export const settingsService = {
  // Khoá công khai (khách)
  async getAllSettings(): Promise<SystemSettings> {
    const res = await api.get<ApiResponse<SystemSettings>>("/settings");
    return unwrap(res, "Không thể tải cấu hình");
  },

  // Toàn bộ khoá (quản trị)
  async getAdminSettings(): Promise<SystemSettings> {
    const res = await api.get<ApiResponse<SystemSettings>>("/settings/admin");
    return unwrap(res, "Không thể tải cấu hình");
  },

  // Cập nhật 1 setting cụ thể (cần quyền admin) — server trả giá trị đã chuẩn hoá
  async updateSetting<T = unknown>(key: string, value: unknown): Promise<T> {
    const res = await api.put<ApiResponse<T>>(`/settings/${key}`, value);
    return unwrap(res, "Cập nhật thất bại");
  },

  // Upload ảnh dùng chung cho settings
  async uploadImage(file: File) {
    const formData = new FormData();
    formData.append("image", file);
    const res = await api.post<ApiResponse<{ url: string; publicId: string }>>("/settings/upload-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return unwrap(res, "Upload ảnh thất bại");
  },
};
