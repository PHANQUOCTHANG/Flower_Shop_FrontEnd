import { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useOrders,
  useUpdateOrderStatus,
} from "@/features/admin/orders/hooks/useOrder";
import type { GetOrdersParams } from "@/features/admin/orders/services/orderService";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
import { OrderStatus } from "@/types/enums";

export function useOrdersPageLogic() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Unified filter state
  const [filters, setFilters] = useState({
    search: "",
    status: undefined as string | undefined,
    dateFrom: "",
    dateTo: "",
    paymentStatus: "all",
    sort: "newest",
  });

  // Applied filters (for API fetch)
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  // Thông báo kết quả thao tác (lỗi chuyển trạng thái từ backend, v.v.)
  const [actionMessage, setActionMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Fetch orders
  const {
    orders,
    meta,
    pagination,
    loading: ordersLoading,
    fetching,
    refetch,
  } = useOrders({
    page: currentPage,
    limit: 10,
    search: appliedFilters.search || undefined,
    status:
      appliedFilters.status === "all" || appliedFilters.status === "refund_pending"
        ? undefined
        : (appliedFilters.status as GetOrdersParams["status"]),
    paymentStatus:
      appliedFilters.paymentStatus === "all"
        ? undefined
        : (appliedFilters.paymentStatus as GetOrdersParams["paymentStatus"]),
    dateFrom: appliedFilters.dateFrom || undefined,
    dateTo: appliedFilters.dateTo || undefined,
    sort: appliedFilters.sort as GetOrdersParams["sort"],
  });

  const { updateStatus } = useUpdateOrderStatus();

  // Initialize from URL
  useEffect(() => {
    const newFilters = {
      search: searchParams.get("search") || "",
      status: searchParams.get("status") || undefined,
      dateFrom: searchParams.get("dateFrom") || "",
      dateTo: searchParams.get("dateTo") || "",
      paymentStatus: searchParams.get("paymentStatus") || "all",
      sort: searchParams.get("sort") || "newest",
    };
    const page = parseInt(searchParams.get("page") || "1");

    setFilters(newFilters);
    setAppliedFilters(newFilters);
    setCurrentPage(page);
  }, [searchParams]);

  // Unified Query Param Update
  const updateUrl = useCallback(
    (newFilters: typeof filters, page: number) => {
      const params = new URLSearchParams();
      if (newFilters.search) params.set("search", newFilters.search);
      if (newFilters.status && newFilters.status !== "all")
        params.set("status", newFilters.status);
      if (newFilters.dateFrom) params.set("dateFrom", newFilters.dateFrom);
      if (newFilters.dateTo) params.set("dateTo", newFilters.dateTo);
      if (newFilters.paymentStatus !== "all")
        params.set("paymentStatus", newFilters.paymentStatus);
      if (newFilters.sort !== "newest") params.set("sort", newFilters.sort);
      if (page > 1) params.set("page", page.toString());

      const queryString = params.toString();
      router.push(queryString ? `?${queryString}` : "/admin/orders");
    },
    [router]
  );

  const handleStatusChange = useCallback(
    (newStatus: string) => {
      const value = newStatus === "Tất cả" ? "all" : newStatus.toLowerCase();
      // Tab "Cần hoàn tiền" lọc theo trạng thái thanh toán, không theo trạng thái đơn
      const nextFilters =
        value === "refund_pending"
          ? { ...filters, status: "refund_pending", paymentStatus: "refund_pending" }
          : { ...filters, status: value, paymentStatus: filters.paymentStatus === "refund_pending" ? "all" : filters.paymentStatus };
      setFilters(nextFilters);
      setAppliedFilters(nextFilters);
      setCurrentPage(1);
      updateUrl(nextFilters, 1);
    },
    [filters, updateUrl]
  );

  const handleApplyFilter = useCallback(() => {
    setAppliedFilters(filters);
    setCurrentPage(1);
    updateUrl(filters, 1);
  }, [filters, updateUrl]);

  const handleClearFilter = useCallback(() => {
    const resetFilters = {
      search: "",
      status: undefined,
      dateFrom: "",
      dateTo: "",
      paymentStatus: "all",
      sort: "newest",
    };
    setFilters(resetFilters);
    setAppliedFilters(resetFilters);
    setCurrentPage(1);
    router.push("/admin/orders");
  }, [router]);

  // Debounced Search Apply
  const debouncedSearchApply = useDebouncedCallback((nextFilters: typeof filters) => {
    setAppliedFilters(nextFilters);
    setCurrentPage(1);
    updateUrl(nextFilters, 1);
  }, 500);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      const nextFilters = { ...filters, search: val };
      setFilters(nextFilters);
      debouncedSearchApply(nextFilters);
    },
    [filters, debouncedSearchApply]
  );

  const handleStatusUpdate = useCallback(
    (orderId: string, status: string) => {
      setActionMessage(null);
      updateStatus(
        { orderId, status },
        {
          onSuccess: () => {
            setActionMessage({ type: "success", text: "Cập nhật trạng thái đơn hàng thành công" });
            refetch();
          },
          onError: (err: Error) => {
            setActionMessage({
              type: "error",
              text: err.message || "Không thể cập nhật trạng thái đơn hàng",
            });
          },
        }
      );
    },
    [updateStatus, refetch]
  );

  const handlePageChange = useCallback(
    (page: number) => {
      setCurrentPage(page);
      updateUrl(appliedFilters, page);
    },
    [appliedFilters, updateUrl]
  );

  const tabs = useMemo(() => {
    const counts: Record<string, number> = meta?.statusCounts || {};
    const get = (key: string) => counts[key] ?? 0;
    const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);

    return [
      { name: "Tất cả", value: "all", count: total },
      { name: "Chờ thanh toán", value: OrderStatus.PENDING_PAYMENT, count: get("pending_payment") },
      { name: "Chờ xác nhận", value: OrderStatus.PENDING, count: get("pending") },
      { name: "Đang xử lý", value: OrderStatus.PROCESSING, count: get("processing") },
      { name: "Đang giao", value: OrderStatus.SHIPPING, count: get("shipping") },
      { name: "Hoàn tất", value: OrderStatus.COMPLETED, count: get("completed") },
      { name: "Đã hủy", value: OrderStatus.CANCELLED, count: get("cancelled") },
      { name: "Cần hoàn tiền", value: "refund_pending", count: get("refund_pending") },
    ];
  }, [meta?.statusCounts]);

  return {
    state: {
      filters,
      appliedFilters,
      currentPage,
      selectedOrderId,
      orders,
      pagination,
      ordersLoading,
      fetching,
      tabs,
      actionMessage,
    },
    actions: {
      setFilters,
      setSelectedOrderId,
      setActionMessage,
      handleStatusChange,
      handleApplyFilter,
      handleClearFilter,
      handleSearchChange,
      handleStatusUpdate,
      handlePageChange,
    },
  };
}
