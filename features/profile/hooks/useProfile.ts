"use client";

import { useMutation, useQuery, UseQueryResult } from "@tanstack/react-query";
import { profileService, type UpdateProfilePayload } from "@/features/profile/services/profileService";
import { MyOrder, MyOrdersResponse, UserProfile } from "@/types/profile";
import { useAuthStore } from "@/stores/auth.store";
import { getErrorMessage } from "@/utils/httpError";

// ─── Constants ─────────────────────────────────────────────────────────────

export const ORDERS_QUERY_KEY = ["orders", "my-orders"] as const;

// ─── Hooks ─────────────────────────────────────────────────────────────────

export const useGetMyOrders = (
  params?: { page?: number; limit?: number; status?: string; sort?: string },
  enabled = true,
): UseQueryResult<MyOrdersResponse, Error> => {
  return useQuery({
    queryKey: [...ORDERS_QUERY_KEY, params],
    queryFn: async () => {
      const response = await profileService.getMyOrders(params);
      return response;
    },
    enabled,
    staleTime: 1000 * 60 * 5, // 5 phút
    gcTime: 1000 * 60 * 10, // 10 phút
  });
};

/**
 * Wrapper để lấy danh sách đơn hàng được format cho display
 */
export const useFetchMyOrders = (
  params?: { page?: number; limit?: number; status?: string; sort?: string },
  enabled = true,
) => {
  const { data, isLoading, error, refetch } = useGetMyOrders(params, enabled);

  const orders: MyOrder[] = data?.data || [];
  const meta = data?.meta;

  return {
    orders,
    meta,
    isLoading,
    error,
    refetch,
  };
};

// Đồng bộ hồ sơ mới vào auth store (header, sidebar đổi theo ngay)
const syncUser = (profile: UserProfile) => {
  useAuthStore.getState().updateUser({
    fullName: profile.fullName,
    name: profile.fullName,
    phone: profile.phone,
    avatar: profile.avatar ?? null,
  });
};

export const useUpdateProfile = () =>
  useMutation({
    mutationFn: (payload: UpdateProfilePayload) => profileService.updateProfile(payload),
    onSuccess: syncUser,
    onError: (error) => {
      throw new Error(getErrorMessage(error, "Không cập nhật được hồ sơ"));
    },
  });

export const useUploadAvatar = () =>
  useMutation({
    mutationFn: (file: File) => profileService.uploadAvatar(file),
    onSuccess: syncUser,
  });
