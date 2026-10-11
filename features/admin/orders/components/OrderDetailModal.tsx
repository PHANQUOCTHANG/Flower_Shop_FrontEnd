"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Star, X, Clock, RefreshCw, Wallet, Undo2, Ban, CalendarClock, Gift, StickyNote, Save } from "lucide-react";
import { StatusBadge, statusLabels } from "./StatusBadge";
import { OrderActionButtons } from "./OrderActionButtons";
import {
  useOrderById,
  useCancelOrder,
  useAdminCancelOrder,
  useUpdatePayment,
  useRetryPayment,
  useUpdateInternalNote,
} from "@/features/admin/orders/hooks/useOrder";
import { useSettingStore } from "@/stores/setting.store";
import { formatCurrency, formatDate } from "@/utils/format";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PromptDialog } from "@/components/ui/PromptDialog";
import type { OrderHistoryEntry } from "@/types/order";

interface OrderDetailModalProps {
  orderId: string | null;
  onClose: () => void;
  onStatusUpdate: (orderId: string, status: string) => void;
  role?: "ADMIN" | "CUSTOMER";
  // Đánh giá theo dòng đơn (orderItemId)
  onReviewClick?: (orderItemId: string, productName: string, productImage?: string) => void;
  onActionResult?: (message: { type: "success" | "error"; text: string }) => void;
}

const ACTOR_LABEL: Record<string, string> = {
  CUSTOMER: "Khách hàng",
  ADMIN: "Nhân viên",
  SYSTEM: "Hệ thống",
};

const formatDateTime = (iso: string) =>
  `${new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} ${formatDate(iso)}`;

const formatDeliveryDate = (dateKey: string) => {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
};

// Ghi chú nội bộ của nhân viên (chỉ admin/staff)
const InternalNote: React.FC<{ orderId: string; value: string | null | undefined; onResult: (type: "success" | "error", text: string) => void }> = ({
  orderId,
  value,
  onResult,
}) => {
  const [note, setNote] = useState(value ?? "");
  const { updateInternalNote, isPending } = useUpdateInternalNote();
  const dirty = note !== (value ?? "");
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-2">
      <p className="text-xs font-black text-amber-700 uppercase tracking-widest flex items-center gap-1.5">
        <StickyNote size={14} /> Ghi chú nội bộ (khách không thấy)
      </p>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        maxLength={2000}
        placeholder="Ví dụ: khách dặn thay hoa ly bằng hồng; đã gọi xác nhận lúc 9h..."
        className="w-full text-sm rounded-lg border border-amber-200 bg-white px-3 py-2 outline-none focus:border-amber-400 resize-none"
      />
      <div className="flex justify-end">
        <button
          type="button"
          disabled={!dirty || isPending}
          onClick={() =>
            updateInternalNote(
              { orderId, internalNote: note },
              {
                onSuccess: () => onResult("success", "Đã lưu ghi chú nội bộ"),
                onError: (e) => onResult("error", e instanceof Error ? e.message : "Không lưu được ghi chú"),
              },
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold disabled:opacity-40"
        >
          <Save size={12} /> {isPending ? "Đang lưu..." : "Lưu ghi chú"}
        </button>
      </div>
    </div>
  );
};

const Timeline: React.FC<{ history: OrderHistoryEntry[] }> = ({ history }) => (
  <ol className="relative border-l border-slate-200 ml-2 space-y-4">
    {history.map((h) => (
      <li key={h.id} className="ml-4">
        <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-[#13ec5b] ring-2 ring-white" />
        <p className="text-sm font-bold text-slate-800">
          {h.fromStatus && h.fromStatus !== h.toStatus
            ? `${statusLabels[h.fromStatus] ?? h.fromStatus} → ${statusLabels[h.toStatus] ?? h.toStatus}`
            : statusLabels[h.toStatus] ?? h.toStatus}
        </p>
        <p className="text-xs text-slate-500">
          {formatDateTime(h.createdAt)} · {ACTOR_LABEL[h.actorType] ?? h.actorType}
          {h.reason ? ` · ${h.reason}` : ""}
        </p>
      </li>
    ))}
  </ol>
);

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  orderId,
  onClose,
  onStatusUpdate,
  role = "ADMIN",
  onReviewClick,
  onActionResult,
}) => {
  const { order, isLoading, isFetching, error } = useOrderById(orderId);
  const { cancelOrder, isPending: isCanceling } = useCancelOrder();
  const { adminCancel, isPending: isAdminCanceling } = useAdminCancelOrder();
  const { updatePayment, isPending: isUpdatingPayment } = useUpdatePayment();
  const { retryPayment, isPending: isRetrying } = useRetryPayment();
  const deliverySlots = useSettingStore((s) => s.settings?.deliveryConfig?.slots);

  const [showConfirm, setShowConfirm] = useState(false);
  const [showAdminCancel, setShowAdminCancel] = useState(false);
  const [paymentPrompt, setPaymentPrompt] = useState<"mark_paid" | "mark_refunded" | null>(null);
  const [localError, setLocalError] = useState("");

  if (!orderId) return null;

  const report = (type: "success" | "error", text: string) => {
    if (type === "error") setLocalError(text);
    else setLocalError("");
    onActionResult?.({ type, text });
  };

  const showRatingColumn = order?.status === "completed" && role === "CUSTOMER";
  const isOnline = order?.paymentMethod === "vnpay" || order?.paymentMethod === "zalopay";
  const customerCanCancel =
    role === "CUSTOMER" && (order?.status === "pending" || order?.status === "pending_payment");
  const adminCanCancel =
    role === "ADMIN" && ["pending_payment", "pending", "processing", "shipping"].includes(order?.status ?? "");
  const canMarkPaid =
    role === "ADMIN" && order && !isOnline && order.paymentStatus === "unpaid" && order.status !== "cancelled";
  const canMarkRefunded = role === "ADMIN" && order?.paymentStatus === "refund_pending";

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900">Chi tiết đơn hàng</h2>
          {isFetching && !isLoading && (
            <span className="text-xs text-slate-400 animate-pulse mr-auto ml-3">Đang cập nhật...</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700 p-1 hover:bg-slate-200 rounded-lg transition-colors"
            aria-label="Đóng"
          >
            <X size={24} />
          </button>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-4 animate-pulse">
            <div className="h-4 bg-slate-200 rounded w-1/3" />
            <div className="h-6 bg-slate-200 rounded w-1/2" />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-10 bg-slate-200 rounded" />
              <div className="h-10 bg-slate-200 rounded" />
            </div>
            <div className="h-40 bg-slate-200 rounded" />
          </div>
        ) : !order ? (
          <div className="p-6 text-center text-slate-500">{error?.message || "Không tìm thấy thông tin đơn hàng."}</div>
        ) : (
          <div className="p-6 space-y-6">
            {/* Mã đơn + trạng thái */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Mã đơn</p>
                <p className="text-lg font-black text-primary font-mono">{order.orderCode}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Đặt lúc {formatDateTime(order.createdAt)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <StatusBadge label={order.status} type="status" />
                <StatusBadge label={order.paymentStatus} type="payment" />
              </div>
            </div>

            {order.status === "cancelled" && order.cancelReason && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-700">
                <span className="font-bold">Lý do huỷ:</span> {order.cancelReason}
              </div>
            )}

            {/* Người đặt (tài khoản) — chỉ admin */}
            {role === "ADMIN" && order.user && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Tài khoản đặt hàng</p>
                  <p className="font-bold text-slate-900">{order.user.fullName}</p>
                </div>
                <div>
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Email</p>
                  <p className="font-bold text-slate-900 break-all">{order.user.email}</p>
                </div>
              </div>
            )}

            {/* Thông tin giao hàng */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Thông tin giao hàng</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase">Người nhận</p>
                  <p className="font-bold text-slate-900">{order.name || "—"}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase">Số điện thoại</p>
                  <p className="font-bold text-slate-900">{order.shippingPhone || "—"}</p>
                </div>
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase">Địa chỉ</p>
                <p className="font-medium text-slate-800">{order.shippingAddress || "—"}</p>
              </div>
              {(order.deliveryDate || order.deliverySlot) && (
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <CalendarClock size={12} /> Thời gian giao
                  </p>
                  <p className="font-bold text-slate-900">
                    {order.deliveryDate ? formatDeliveryDate(order.deliveryDate) : ""}
                    {order.deliverySlot
                      ? ` · ${deliverySlots?.find((s) => s.id === order.deliverySlot)?.label ?? order.deliverySlot}`
                      : ""}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {order.callBeforeDelivery ? "Gọi người nhận trước khi giao" : "KHÔNG gọi trước (tạo bất ngờ)"}
                  </p>
                </div>
              )}
              {(order.senderName || order.senderPhone) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase">Người đặt</p>
                    <p className="font-bold text-slate-900">
                      {order.senderName || "—"}
                      {order.isAnonymous && (
                        <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">ẨN DANH</span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase">SĐT người đặt</p>
                    <p className="font-bold text-slate-900">{order.senderPhone || "—"}</p>
                  </div>
                </div>
              )}
              {order.cardMessage && (
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <Gift size={12} /> Lời nhắn trên thiệp
                  </p>
                  <p className="font-medium text-slate-800 whitespace-pre-line italic">“{order.cardMessage}”</p>
                </div>
              )}
              {order.note && (
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase">Ghi chú cho shop</p>
                  <p className="font-medium text-slate-800 whitespace-pre-line">{order.note}</p>
                </div>
              )}
            </div>

            {role === "ADMIN" && <InternalNote orderId={order.id} value={order.internalNote} onResult={report} />}

            {/* Thanh toán */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Phương thức</p>
                <StatusBadge label={order.paymentMethod || "cod"} type="method" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Tổng tiền</p>
                <p className="font-black text-lg text-slate-900">{formatCurrency(order.totalPrice)}</p>
                {order.paidAt && (
                  <p className="text-[11px] text-slate-400">Đã thanh toán lúc {formatDateTime(order.paidAt)}</p>
                )}
              </div>
            </div>

            {/* Giao dịch (admin) */}
            {role === "ADMIN" && order.payments && order.payments.length > 0 && (
              <div>
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Giao dịch thanh toán</p>
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-100 text-slate-500">
                      <tr>
                        <th className="px-3 py-2 text-left">Mã giao dịch</th>
                        <th className="px-3 py-2 text-left">Cổng</th>
                        <th className="px-3 py-2 text-right">Số tiền</th>
                        <th className="px-3 py-2 text-center">Trạng thái</th>
                        <th className="px-3 py-2 text-right">Thời gian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {order.payments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-3 py-2 font-mono">
                            {p.txnRef}
                            {p.gatewayTxnNo && <span className="block text-slate-400">#{p.gatewayTxnNo}</span>}
                          </td>
                          <td className="px-3 py-2 uppercase">{p.gateway}</td>
                          <td className="px-3 py-2 text-right font-bold">{formatCurrency(p.amount)}</td>
                          <td className="px-3 py-2 text-center font-bold">{p.status}</td>
                          <td className="px-3 py-2 text-right text-slate-500">{formatDateTime(p.paidAt || p.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Sản phẩm */}
            <div className="border-t border-slate-200 pt-6">
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Thông tin sản phẩm</p>
              <div className="bg-slate-50 rounded-xl overflow-hidden border border-slate-200">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200">
                      <th className="px-4 py-3 text-xs font-black text-slate-600 uppercase tracking-wider">Ảnh</th>
                      <th className="px-4 py-3 text-xs font-black text-slate-600 uppercase tracking-wider">Tên sản phẩm</th>
                      <th className="px-4 py-3 text-xs font-black text-slate-600 uppercase tracking-wider text-center">SL</th>
                      <th className="px-4 py-3 text-xs font-black text-slate-600 uppercase tracking-wider text-right">Đơn giá</th>
                      <th className="px-4 py-3 text-xs font-black text-slate-600 uppercase tracking-wider text-right">Thành tiền</th>
                      {showRatingColumn && (
                        <th className="px-4 py-3 text-xs font-black text-slate-600 uppercase tracking-wider text-center">Đánh giá</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {order.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="w-12 h-12 relative flex-shrink-0">
                            <Image
                              src={item.thumbnail || "/placeholder.jpg"}
                              alt={item.productName}
                              fill
                              className="object-cover rounded-lg border border-slate-200"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-slate-900">
                          <span className="line-clamp-2">{item.productName}</span>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600 text-center font-semibold">{item.quantity}</td>
                        <td className="px-4 py-3 text-sm font-bold text-slate-900 text-right whitespace-nowrap">
                          {formatCurrency(item.price)}
                        </td>
                        <td className="px-4 py-3 text-sm font-black text-slate-900 text-right whitespace-nowrap">
                          {formatCurrency(item.subtotal)}
                        </td>
                        {showRatingColumn && (
                          <td className="px-4 py-3 text-center">
                            {item.isReview ? (
                              <div className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-200 bg-slate-50 text-slate-500 rounded-lg font-bold text-xs whitespace-nowrap cursor-default">
                                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                Đã đánh giá
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onReviewClick?.(item.id, item.productName, item.thumbnail || undefined)}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-primary/10 text-primary hover:bg-primary/20 border border-primary/30 hover:border-primary/60 rounded-lg transition-all font-bold text-xs whitespace-nowrap"
                              >
                                <Star className="w-4 h-4" />
                                Đánh giá
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="bg-slate-100 px-4 py-4 border-t border-slate-200 flex flex-col items-end gap-1 text-sm">
                  <div className="flex gap-6">
                    <span className="text-slate-500">Tạm tính</span>
                    <span className="font-bold text-slate-800 w-28 text-right">{formatCurrency(order.subtotal ?? order.totalPrice)}</span>
                  </div>
                  <div className="flex gap-6">
                    <span className="text-slate-500">Phí giao hàng</span>
                    <span className="font-bold text-slate-800 w-28 text-right">
                      {order.shippingFee ? formatCurrency(order.shippingFee) : "Miễn phí"}
                    </span>
                  </div>
                  {!!order.surcharge && (
                    <div className="flex gap-6">
                      <span className="text-slate-500">Phụ thu</span>
                      <span className="font-bold text-slate-800 w-28 text-right">{formatCurrency(order.surcharge)}</span>
                    </div>
                  )}
                  {!!order.discountAmount && (
                    <div className="flex gap-6">
                      <span className="text-slate-500">Giảm giá{order.couponCode ? ` (${order.couponCode})` : ""}</span>
                      <span className="font-bold text-emerald-600 w-28 text-right">-{formatCurrency(order.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex gap-6 pt-2 mt-1 border-t border-slate-300">
                    <span className="font-bold text-slate-700">Tổng cộng</span>
                    <span className="font-black text-lg text-primary w-28 text-right">{formatCurrency(order.totalPrice)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Dòng thời gian */}
            {order.history && order.history.length > 0 && (
              <div className="border-t border-slate-200 pt-6">
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Clock size={14} /> Lịch sử đơn hàng
                </p>
                <Timeline history={order.history} />
              </div>
            )}

            {localError && (
              <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{localError}</p>
            )}

            {/* Hành động */}
            <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-200">
              {role === "ADMIN" && (
                <OrderActionButtons orderId={order.id} status={order.status} onStatusUpdate={onStatusUpdate} size="md" />
              )}

              {canMarkPaid && (
                <button
                  type="button"
                  onClick={() => setPaymentPrompt("mark_paid")}
                  disabled={isUpdatingPayment}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 font-black py-2 rounded-lg hover:bg-emerald-100 disabled:opacity-50"
                >
                  <Wallet size={16} /> Đã nhận tiền
                </button>
              )}
              {canMarkRefunded && (
                <button
                  type="button"
                  onClick={() => setPaymentPrompt("mark_refunded")}
                  disabled={isUpdatingPayment}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-purple-50 text-purple-700 border border-purple-200 font-black py-2 rounded-lg hover:bg-purple-100 disabled:opacity-50"
                >
                  <Undo2 size={16} /> Đã hoàn tiền
                </button>
              )}
              {adminCanCancel && (
                <button
                  type="button"
                  onClick={() => setShowAdminCancel(true)}
                  disabled={isAdminCanceling}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-red-50 text-red-600 border border-red-200 font-black py-2 rounded-lg hover:bg-red-100 disabled:opacity-50"
                >
                  <Ban size={16} /> Huỷ đơn
                </button>
              )}

              {role === "CUSTOMER" && order.status === "pending_payment" && isOnline && (
                <button
                  type="button"
                  onClick={() => retryPayment(order.id, { onError: (e) => report("error", e.message) })}
                  disabled={isRetrying}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-[#EE2B5B] text-white font-black py-2 rounded-lg hover:bg-[#d41e4a] disabled:opacity-50"
                >
                  <RefreshCw size={16} className={isRetrying ? "animate-spin" : ""} /> Thanh toán lại
                </button>
              )}
              {customerCanCancel && (
                <button
                  type="button"
                  onClick={() => setShowConfirm(true)}
                  disabled={isCanceling}
                  className="flex-1 bg-danger text-white font-black py-2 rounded-lg hover:bg-red-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCanceling ? "Đang hủy..." : "Hủy đơn hàng"}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-slate-200 text-slate-900 font-black py-2 rounded-lg hover:bg-slate-300 transition-all"
              >
                Đóng
              </button>
            </div>

            {/* Hộp thoại khách huỷ */}
            <ConfirmDialog
              isOpen={showConfirm}
              title="Xác nhận hủy đơn"
              message="Bạn có chắc chắn muốn hủy đơn hàng này không? Hành động này không thể hoàn tác."
              confirmLabel="Xác nhận hủy"
              cancelLabel="Quay lại"
              onConfirm={() =>
                cancelOrder(
                  { orderId: order.id },
                  {
                    onSuccess: () => {
                      setShowConfirm(false);
                      report("success", "Đã huỷ đơn hàng");
                    },
                    onError: (e) => {
                      setShowConfirm(false);
                      report("error", e.message);
                    },
                  },
                )
              }
              onCancel={() => setShowConfirm(false)}
              isLoading={isCanceling}
              type="danger"
            />

            {/* Admin huỷ kèm lý do */}
            <PromptDialog
              isOpen={showAdminCancel}
              title={`Huỷ đơn ${order.orderCode}`}
              message={
                order.paymentStatus === "paid"
                  ? "Đơn đã thanh toán — sau khi huỷ, đơn sẽ chuyển sang trạng thái chờ hoàn tiền."
                  : "Lý do huỷ sẽ được ghi vào lịch sử đơn và gửi email cho khách."
              }
              label="Lý do huỷ"
              placeholder="Vd: Hết hoa, khách không liên lạc được..."
              confirmLabel="Huỷ đơn"
              type="danger"
              isLoading={isAdminCanceling}
              onCancel={() => setShowAdminCancel(false)}
              onConfirm={(reason) =>
                adminCancel(
                  { orderId: order.id, reason },
                  {
                    onSuccess: () => {
                      setShowAdminCancel(false);
                      report("success", "Đã huỷ đơn hàng");
                    },
                    onError: (e) => {
                      setShowAdminCancel(false);
                      report("error", e.message);
                    },
                  },
                )
              }
            />

            {/* Admin ghi nhận thanh toán */}
            <PromptDialog
              isOpen={paymentPrompt !== null}
              title={paymentPrompt === "mark_paid" ? "Xác nhận đã nhận tiền" : "Xác nhận đã hoàn tiền"}
              message={
                paymentPrompt === "mark_paid"
                  ? `Ghi nhận khách đã thanh toán ${formatCurrency(order.totalPrice)} cho đơn ${order.orderCode}.`
                  : `Ghi nhận đã hoàn ${formatCurrency(order.totalPrice)} cho khách. Khách sẽ nhận email thông báo.`
              }
              label="Ghi chú (tuỳ chọn)"
              placeholder="Vd: CK MB lúc 10:32, mã GD 12345"
              confirmLabel="Xác nhận"
              required={false}
              type="info"
              isLoading={isUpdatingPayment}
              onCancel={() => setPaymentPrompt(null)}
              onConfirm={(note) =>
                updatePayment(
                  { orderId: order.id, action: paymentPrompt!, note: note || undefined },
                  {
                    onSuccess: () => {
                      setPaymentPrompt(null);
                      report("success", paymentPrompt === "mark_paid" ? "Đã ghi nhận thanh toán" : "Đã ghi nhận hoàn tiền");
                    },
                    onError: (e) => {
                      setPaymentPrompt(null);
                      report("error", e.message);
                    },
                  },
                )
              }
            />
          </div>
        )}
      </div>
    </div>
  );
};
