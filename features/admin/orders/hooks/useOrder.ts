"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orderService } from "../services/orderService";
import type { GetOrdersParams } from "../services/orderService";
import type { OrderResponse } from "@/types/order";
import { isNotFoundError } from "@/utils/httpError";

type OrdersListCache = { orders?: OrderResponse[] } | undefined;

// Query keys factory
export const orderKeys = {
  all: ["admin", "orders"] as const,
  lists: () => [...orderKeys.all, "list"] as const,
  list: (params?: GetOrdersParams) => [...orderKeys.lists(), params] as const,
  details: () => [...orderKeys.all, "detail"] as const,
  detail: (orderId: string) => [...orderKeys.details(), orderId] as const,
};

const MY_ORDERS_KEY = ["orders", "my-orders"] as const;

/** Danh sách đơn hàng (admin) */
export const useOrders = (params?: GetOrdersParams) => {
  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: orderKeys.list(params),
    queryFn: () => orderService.getOrders(params),
    placeholderData: (previousData) => previousData,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const orders = data?.orders ?? [];
  const pagination = data?.pagination ?? { total: 0, page: 1, limit: 10, totalPages: 0 };

  return {
    orders,
    meta: data?.meta,
    pagination,
    totalPages: pagination.totalPages,
    loading: isPending,
    fetching: isFetching,
    isLoading: isPending,
    isFetching,
    error: error as Error | null,
    isEmpty: orders.length === 0,
    refetch,
  };
};

/** Chi tiết một đơn hàng (admin hoặc chủ đơn) */
export const useOrderById = (orderId: string | null) => {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: orderKeys.detail(orderId ?? ""),
    queryFn: () => orderService.getOrderById(orderId!),
    enabled: !!orderId,
    staleTime: 0,
    refetchOnMount: "always",
    retry: (count, err) => !isNotFoundError(err) && count < 2,
  });

  return { order: data, isLoading, isFetching, error: error as Error | null, refetch };
};

// Sau mọi thao tác đổi trạng thái: đồng bộ lại list + detail + lịch sử của khách
const useInvalidateOrder = () => {
  const queryClient = useQueryClient();
  return (orderId: string) => {
    queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) });
    queryClient.invalidateQueries({ queryKey: MY_ORDERS_KEY });
    queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
  };
};

/** Admin chuyển bước trạng thái (pending → processing → shipping → completed) */
export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateOrder();

  const { mutate, isPending, isError, error } = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: string }) =>
      orderService.updateOrderStatus(orderId, status),

    // Optimistic update
    onMutate: async ({ orderId, status }) => {
      await queryClient.cancelQueries({ queryKey: orderKeys.lists() });
      await queryClient.cancelQueries({ queryKey: orderKeys.detail(orderId) });

      const previousLists = queryClient.getQueriesData({ queryKey: orderKeys.lists() });
      const previousDetail = queryClient.getQueryData(orderKeys.detail(orderId));

      queryClient.setQueriesData({ queryKey: orderKeys.lists() }, (oldData: OrdersListCache) => {
        if (!oldData?.orders) return oldData;
        return {
          ...oldData,
          orders: oldData.orders.map((order: OrderResponse) =>
            order.id === orderId ? { ...order, status } : order,
          ),
        };
      });
      queryClient.setQueryData(orderKeys.detail(orderId), (oldData: OrderResponse | undefined) =>
        oldData ? { ...oldData, status } : oldData,
      );

      return { previousLists, previousDetail };
    },

    onError: (_err, { orderId }, context) => {
      context?.previousLists?.forEach(([queryKey, data]) => queryClient.setQueryData(queryKey, data));
      if (context?.previousDetail) queryClient.setQueryData(orderKeys.detail(orderId), context.previousDetail);
    },

    onSettled: (_data, _error, { orderId }) => invalidate(orderId),
  });

  return { updateStatus: mutate, isPending, isError, error: error as Error | null };
};

/** Khách tự huỷ đơn */
export const useCancelOrder = () => {
  const invalidate = useInvalidateOrder();
  const { mutate, isPending, isError, error } = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason?: string }) =>
      orderService.cancelOrder(orderId, reason),
    onSuccess: (_data, { orderId }) => invalidate(orderId),
  });
  return { cancelOrder: mutate, isPending, isError, error: error as Error | null };
};

/** Admin/Staff huỷ đơn kèm lý do */
export const useAdminCancelOrder = () => {
  const invalidate = useInvalidateOrder();
  const { mutate, isPending, error } = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason: string }) =>
      orderService.adminCancelOrder(orderId, reason),
    onSuccess: (_data, { orderId }) => invalidate(orderId),
  });
  return { adminCancel: mutate, isPending, error: error as Error | null };
};

/** Admin ghi nhận đã thu tiền / đã hoàn tiền */
export const useUpdatePayment = () => {
  const invalidate = useInvalidateOrder();
  const { mutate, isPending, error } = useMutation({
    mutationFn: ({ orderId, action, note }: { orderId: string; action: "mark_paid" | "mark_refunded"; note?: string }) =>
      orderService.updatePayment(orderId, action, note),
    onSuccess: (_data, { orderId }) => invalidate(orderId),
  });
  return { updatePayment: mutate, isPending, error: error as Error | null };
};

/** Nhân viên lưu ghi chú nội bộ */
export const useUpdateInternalNote = () => {
  const invalidate = useInvalidateOrder();
  const { mutate, isPending, error } = useMutation({
    mutationFn: ({ orderId, internalNote }: { orderId: string; internalNote: string }) =>
      orderService.updateInternalNote(orderId, internalNote),
    onSuccess: (_data, { orderId }) => invalidate(orderId),
  });
  return { updateInternalNote: mutate, isPending, error: error as Error | null };
};

/** Khách thanh toán lại đơn online */
export const useRetryPayment = () => {
  const { mutate, isPending, error } = useMutation({
    mutationFn: (orderId: string) => orderService.retryPayment(orderId),
    onSuccess: ({ paymentUrl }) => {
      window.location.href = paymentUrl;
    },
  });
  return { retryPayment: mutate, isPending, error: error as Error | null };
};
