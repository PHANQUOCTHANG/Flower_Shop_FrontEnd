// Dữ liệu địa giới hành chính — đi qua backend (/locations) để có cache và không
// phụ thuộc trực tiếp vào nguồn ngoài từ trình duyệt.
import axios from "@/lib/axios";
import { ApiResponse } from "@/types/response";

export interface Province {
  id: string;
  name: string;
  code: string;
}

export interface District {
  id: string;
  name: string;
  code: string;
  provinceId: string;
}

export interface Ward {
  id: string;
  name: string;
  code: string;
  districtId: string;
}

export const fetchProvinces = async (): Promise<Province[]> => {
  const response = await axios.get<ApiResponse<Province[]>>("/locations/provinces");
  return response.data.data ?? [];
};

export const fetchDistricts = async (provinceId: string): Promise<District[]> => {
  if (!provinceId) return [];
  const response = await axios.get<ApiResponse<District[]>>(`/locations/provinces/${provinceId}/districts`);
  return response.data.data ?? [];
};

export const fetchWards = async (districtId: string): Promise<Ward[]> => {
  if (!districtId) return [];
  const response = await axios.get<ApiResponse<Ward[]>>(`/locations/districts/${districtId}/wards`);
  return response.data.data ?? [];
};
