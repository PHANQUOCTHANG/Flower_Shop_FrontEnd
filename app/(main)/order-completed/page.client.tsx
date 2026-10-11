"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Truck,
  Image as ImageIcon,
  RefreshCw,
  Landmark,
} from "lucide-react";
import { checkoutService } from "@/features/checkout/services/checkoutService";
import { BankTransferDetails } from "@/features/checkout/components/BankTransferDetails";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useSettingStore } from "@/stores/setting.store";
import { formatCurrency } from "@/utils/format";
import { CART_QUERY_KEY } from "@/features/cart/hooks/useCart";
import { getSocket } from "@/lib/socket";
import type { OrderResponse } from "@/types/order";
import { isNotFoundError } from "@/utils/httpError";

type View = "loading" | "success" | "waiting_payment" | "payment_failed" | "cancelled" | "not_found";

const PAYMENT_LABEL: Record<string, string> = {
  cod: "Thanh toán khi nhận hàng",
  bank: "Chuyển khoản ngân hàng",
  vnpay: "VNPay",
  zalopay: "ZaloPay",
};

const useCountdown = (deadline: string | null) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadline]);
  if (!deadline) return null;
  const remaining = Math.max(0, Math.floor((new Date(deadline).getTime() - now) / 1000));
  const m = String(Math.floor(remaining / 60)).padStart(2, "0");
  const s = String(remaining % 60).padStart(2, "0");
  return { remaining, text: `${m}:${s}` };
};

export default function OrderCompletedPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const settings = useSettingStore((s) => s.settings);

  const orderId = searchParams.get("id");
  const gatewayResult = searchParams.get("result"); // "failed" | "invalid" | null
  const [showCancel, setShowCancel] = useState(false);
  const [actionError, setActionError] = useState("");

  // Trạng thái thật từ server — polling 3 giây khi còn chờ thanh toán
  const statusQuery = useQuery({
    queryKey: ["orders", "status", orderId],
    queryFn: () => checkoutService.getStatus(orderId!),
    enabled: !!orderId,
    retry: (count, err) => !isNotFoundError(err) && count < 2,
    refetchInterval: (query) => (query.state.data?.status === "pending_payment" ? 3000 : false),
  });

  const orderQuery = useQuery<OrderResponse>({
    queryKey: ["orders", "detail", orderId],
    queryFn: () => checkoutService.getOrderById(orderId!),
    enabled: !!orderId && !!statusQuery.data,
  });

  // Socket: cập nhật ngay khi IPN tới
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !orderId) return;
    const refresh = (payload: { orderId: string }) => {
      if (payload.orderId !== orderId) return;
      queryClient.invalidateQueries({ queryKey: ["orders", "status", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders", "detail", orderId] });
    };
    socket.on("order:payment_updated", refresh);
    socket.on("order:status_updated", refresh);
    return () => {
      socket.off("order:payment_updated", refresh);
      socket.off("order:status_updated", refresh);
    };
  }, [orderId, queryClient]);

  // Đơn đã chốt → làm mới giỏ hàng & lịch sử đơn
  const status = statusQuery.data?.status;
  useEffect(() => {
    if (!status || status === "pending_payment") return;
    queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: ["orders", "my-orders"] });
  }, [status, queryClient]);

  const retryMutation = useMutation({
    mutationFn: () => checkoutService.retryPayment(orderId!),
    onSuccess: ({ paymentUrl }) => {
      window.location.href = paymentUrl;
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const cancelMutation = useMutation({
    mutationFn: () => checkoutService.cancelOrder(orderId!, "Khách huỷ tại trang thanh toán"),
    onSuccess: () => {
      setShowCancel(false);
      queryClient.invalidateQueries({ queryKey: ["orders", "status", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders", "detail", orderId] });
    },
    onError: (err: Error) => {
      setShowCancel(false);
      setActionError(err.message);
    },
  });

  const countdown = useCountdown(statusQuery.data?.paymentExpiresAt ?? null);

  const view: View = useMemo(() => {
    if (!orderId) return "not_found";
    if (statusQuery.isError) return "not_found";
    if (!statusQuery.data) return "loading";
    const s = statusQuery.data.status;
    if (s === "cancelled") return "cancelled";
    if (s === "pending_payment") {
      const latestFailed = gatewayResult === "failed" || gatewayResult === "invalid";
      return latestFailed && !countdown ? "payment_failed" : "waiting_payment";
    }
    return "success";
  }, [orderId, statusQuery.isError, statusQuery.data, gatewayResult, countdown]);

  const order = orderQuery.data;
  const snapshot = statusQuery.data;
  const shopPhone = settings?.shopConfig?.phone;
  const isOnline = snapshot?.paymentMethod === "vnpay" || snapshot?.paymentMethod === "zalopay";
  const isBank = snapshot?.paymentMethod === "bank";

  const header = (() => {
    switch (view) {
      case "success":
        return {
          icon: <CheckCircle2 size={32} className="fill-[#13ec5b] text-white" />,
          bg: "bg-[#13ec5b]/10 text-[#13ec5b]",
          title: "Đặt hàng thành công!",
          sub: snapshot?.paymentStatus === "paid" ? "Thanh toán đã được xác nhận" : "Shop sẽ liên hệ xác nhận đơn sớm nhất",
        };
      case "waiting_payment":
        return {
          icon: <Clock size={32} />,
          bg: "bg-amber-100 text-amber-600",
          title: "Đang chờ thanh toán",
          sub: isOnline
            ? "Hoàn tất thanh toán ở cửa sổ cổng thanh toán. Trang này tự cập nhật khi nhận được kết quả."
            : "Vui lòng chuyển khoản theo thông tin bên dưới.",
        };
      case "payment_failed":
        return {
          icon: <AlertTriangle size={32} />,
          bg: "bg-red-100 text-red-600",
          title: "Thanh toán chưa thành công",
          sub: "Giao dịch bị huỷ hoặc thất bại. Bạn có thể thử thanh toán lại hoặc huỷ đơn.",
        };
      case "cancelled":
        return {
          icon: <XCircle size={32} />,
          bg: "bg-slate-200 text-slate-600",
          title: "Đơn hàng đã bị huỷ",
          sub: order?.cancelReason || "Đơn hàng không còn hiệu lực.",
        };
      case "not_found":
        return {
          icon: <XCircle size={32} />,
          bg: "bg-slate-200 text-slate-600",
          title: "Không tìm thấy đơn hàng",
          sub: "Đơn không tồn tại hoặc không thuộc tài khoản của bạn.",
        };
      default:
        return { icon: <RefreshCw size={28} className="animate-spin" />, bg: "bg-slate-100 text-slate-500", title: "Đang tải đơn hàng...", sub: "" };
    }
  })();

  return (
    <div className="min-h-screen bg-[#fcfbf9] text-[#1b0d11] font-sans antialiased relative overflow-hidden flex flex-col items-center py-10 px-4">
      <div className="w-full max-w-xl relative z-10">
        <div className="flex flex-col items-center mb-8 text-center">
          <div className={`size-16 rounded-full flex items-center justify-center mb-4 ${header.bg}`}>{header.icon}</div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2 tracking-tight">{header.title}</h1>
          {header.sub && <p className="text-sm text-slate-500 max-w-md">{header.sub}</p>}
          {snapshot && (
            <div className="mt-3 px-4 py-1.5 bg-[#13ec5b]/10 rounded-full text-[#0d9e3e] text-xs font-bold tracking-widest uppercase">
              Mã đơn hàng: {snapshot.orderCode}
            </div>
          )}
          {view === "waiting_payment" && countdown && isOnline && (
            <p className="mt-3 text-sm font-bold text-amber-600 tabular-nums">
              Hết hạn thanh toán sau {countdown.text}
            </p>
          )}
        </div>

        {actionError && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">{actionError}</div>
        )}

        {/* Hành động cho đơn online đang chờ / thất bại */}
        {(view === "waiting_payment" || view === "payment_failed") && isOnline && (
          <div className="grid sm:grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => retryMutation.mutate()}
              disabled={retryMutation.isPending}
              className="w-full bg-[#EE2B5B] text-white py-3.5 rounded-xl text-sm font-black flex items-center justify-center gap-2 hover:bg-[#d41e4a] disabled:opacity-60 transition-all"
            >
              <RefreshCw size={16} className={retryMutation.isPending ? "animate-spin" : ""} />
              {retryMutation.isPending ? "Đang tạo liên kết..." : "Thanh toán lại"}
            </button>
            <button
              type="button"
              onClick={() => setShowCancel(true)}
              className="w-full bg-white border border-gray-200 text-slate-600 py-3.5 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all"
            >
              Huỷ đơn hàng
            </button>
          </div>
        )}

        {/* Chuyển khoản: thông tin đầy đủ sau khi có mã đơn */}
        {snapshot && isBank && snapshot.status !== "cancelled" && snapshot.paymentStatus !== "paid" && (
          <div className="mb-6">
            <BankTransferDetails orderCode={snapshot.orderCode} amount={snapshot.totalPrice} />
          </div>
        )}

        {view === "success" && (
          <div className="bg-[#f0fdf4] border border-[#13ec5b]/20 rounded-2xl p-5 mb-6 flex items-start gap-4">
            <div className="mt-1.5 size-2 rounded-full bg-[#13ec5b] animate-pulse shrink-0 shadow-[0_0_8px_#13ec5b]"></div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-slate-800 mb-1">Bước tiếp theo</h3>
              <p className="text-xs sm:text-sm text-[#0d9e3e] leading-relaxed">
                Shop sẽ gọi điện xác nhận đơn và thời gian giao trong giờ làm việc. Bạn có thể theo dõi trạng thái đơn
                trong mục Đơn hàng của tôi.
              </p>
            </div>
          </div>
        )}

        {/* Tóm tắt đơn */}
        {order && view !== "not_found" && (
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
            <h3 className="text-base font-black text-slate-900 mb-4">Tóm tắt đơn hàng</h3>
            <div className="space-y-4 mb-6">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-4">
                  <div className="size-20 rounded-xl bg-slate-100 overflow-hidden shrink-0 shadow-sm border border-slate-50">
                    {item.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumbnail} alt={item.productName} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <ImageIcon className="w-full h-full p-6 text-slate-300" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <h4 className="text-sm font-bold text-slate-900 truncate mb-1">{item.productName}</h4>
                    <p className="text-xs text-slate-500 mb-1">Số lượng: {item.quantity}</p>
                    <p className="text-sm font-black text-slate-900">{formatCurrency(item.price)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="h-px w-full border-dashed border-t border-slate-200 mb-6"></div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <p className="text-[10px] font-black text-[#0d9e3e] uppercase tracking-widest mb-2">Giao đến</p>
                <p className="text-xs font-bold text-slate-900 mb-1">{order.name || "Khách hàng"}</p>
                <p className="text-xs text-slate-500 mb-1">{order.shippingPhone}</p>
                <p className="text-xs text-slate-500 leading-relaxed">{order.shippingAddress}</p>
              </div>
              <div>
                <p className="text-[10px] font-black text-[#0d9e3e] uppercase tracking-widest mb-2">Lời chúc trên thiệp</p>
                <p className="text-xs text-slate-500 italic leading-relaxed">
                  &quot;{order.note || "Không có lời chúc kèm theo."}&quot;
                </p>
                <p className="text-[10px] font-black text-[#0d9e3e] uppercase tracking-widest mt-4 mb-1">Thanh toán</p>
                <p className="text-xs text-slate-700 font-semibold">{PAYMENT_LABEL[order.paymentMethod ?? ""] || order.paymentMethod}</p>
              </div>
            </div>

            <div className="h-px w-full border-dashed border-t border-slate-200 mb-6"></div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <p className="text-xs font-medium text-slate-500">Tạm tính:</p>
                <p className="text-xs font-bold text-slate-900">{formatCurrency(order.totalPrice)}</p>
              </div>
              <div className="flex justify-between items-center">
                <p className="text-xs font-medium text-slate-500">Phí giao hàng:</p>
                <p className="text-xs font-bold text-slate-900">Miễn phí</p>
              </div>
              <div className="flex justify-between items-center pt-3 mt-1 border-t border-slate-100">
                <p className="text-sm font-black text-slate-900">Tổng cộng:</p>
                <p className="text-lg font-black text-[#13ec5b]">{formatCurrency(order.totalPrice)}</p>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {view !== "not_found" && orderId && (
            <button
              type="button"
              onClick={() => router.push(`/profile?tab=orders&orderId=${orderId}`)}
              className="w-full bg-[#13ec5b] text-white py-4 rounded-xl text-sm font-black flex items-center justify-center gap-2 hover:bg-[#10c94d] active:scale-[0.98] transition-all shadow-lg shadow-[#13ec5b]/20"
            >
              <Truck size={18} />
              Theo dõi đơn hàng
            </button>
          )}
          <button
            type="button"
            onClick={() => router.push("/")}
            className="w-full bg-white border border-gray-200 text-slate-600 py-4 rounded-xl text-sm font-bold hover:bg-slate-50 active:scale-[0.98] transition-all"
          >
            Về trang chủ
          </button>
        </div>

        {shopPhone && (
          <p className="text-center text-[10px] font-bold text-slate-400 mt-8 flex items-center justify-center gap-1">
            <Landmark size={12} /> Cần hỗ trợ? Gọi ngay <span className="text-[#13ec5b]">{shopPhone}</span>
          </p>
        )}
      </div>

      <ConfirmDialog
        isOpen={showCancel}
        title="Huỷ đơn hàng"
        message="Bạn có chắc muốn huỷ đơn hàng này? Nếu đã thanh toán, shop sẽ liên hệ hoàn tiền."
        confirmLabel="Huỷ đơn"
        cancelLabel="Quay lại"
        onConfirm={() => cancelMutation.mutate()}
        onCancel={() => setShowCancel(false)}
        isLoading={cancelMutation.isPending}
        type="danger"
      />
    </div>
  );
}
