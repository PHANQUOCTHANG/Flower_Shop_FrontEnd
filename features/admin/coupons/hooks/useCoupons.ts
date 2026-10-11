"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { couponService, type CouponInput, type CouponListParams } from "../services/couponService";

export const couponKeys = {
  all: ["admin", "coupons"] as const,
  list: (params: CouponListParams) => [...couponKeys.all, "list", params] as const,
};

export const useCoupons = (params: CouponListParams) =>
  useQuery({
    queryKey: couponKeys.list(params),
    queryFn: () => couponService.list(params),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });

export const useCouponMutations = () => {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: couponKeys.all });

  const create = useMutation({ mutationFn: (data: CouponInput) => couponService.create(data), onSuccess: invalidate });
  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CouponInput> }) => couponService.update(id, data),
    onSuccess: invalidate,
  });
  const remove = useMutation({ mutationFn: (id: string) => couponService.remove(id), onSuccess: invalidate });

  return { create, update, remove };
};
