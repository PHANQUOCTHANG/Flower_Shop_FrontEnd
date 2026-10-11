import React from "react";
import { ShieldCheck, Heart, AlertTriangle, Info } from "lucide-react";
import { formatCurrency } from "@/utils/format";
import { getEffectivePrice, hasActiveSale } from "@/utils/price";
import { CartItemResponse } from "@/features/cart/types/cart";
import type { OrderPreview } from "@/types/order";
import { useSettingStore } from "@/stores/setting.store";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import { CouponInput } from "./CouponInput";

interface OrderSummaryCheckoutProps {
  cartItems: CartItemResponse[];
  subtotal: number;
  preview: OrderPreview | null;
  previewLoading: boolean;
  couponInput: string;
  appliedCoupon: string;
  couponError: string;
  onCouponInputChange: (value: string) => void;
  onApplyCoupon: () => void;
  onRemoveCoupon: () => void;
  onConfirmOrder: () => void;
  isLoading?: boolean;
}

const Row: React.FC<{ label: React.ReactNode; value: React.ReactNode; muted?: boolean; accent?: boolean }> = ({
  label,
  value,
  muted,
  accent,
}) => (
  <div className="flex justify-between items-center text-[13px] gap-3">
    <span className="text-gray-400">{label}</span>
    <span className={`font-bold ${accent ? "text-emerald-600" : muted ? "text-gray-500" : "text-gray-800"}`}>{value}</span>
  </div>
);

export const OrderSummaryCheckout: React.FC<OrderSummaryCheckoutProps> = ({
  cartItems,
  subtotal,
  preview,
  previewLoading,
  couponInput,
  appliedCoupon,
  couponError,
  onCouponInputChange,
  onApplyCoupon,
  onRemoveCoupon,
  onConfirmOrder,
  isLoading = false,
}) => {
  const settings = useSettingStore((s) => s.settings);
  const shopPhone = settings?.shopConfig?.phone || "1900 6868";

  const shownSubtotal = preview?.subtotal ?? subtotal;
  const total = preview?.total ?? subtotal;
  const blocking = preview?.errors ?? [];

  return (
    <div className="lg:sticky lg:top-6 space-y-4">
      <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-gray-100">
        <h3 className="text-[15px] font-bold text-gray-800 mb-6 flex justify-between items-center">
          Đơn hàng của bạn ({cartItems.length})
          {previewLoading && <span className="text-[11px] font-medium text-gray-400 animate-pulse">Đang tính...</span>}
        </h3>

        <div className="space-y-4 mb-6 max-h-[320px] overflow-y-auto pr-1">
          {cartItems.map((item) => {
            const line = preview?.lines.find((l) => l.productId === item.product.id);
            return (
              <div key={item.id} className="flex gap-4">
                <div className="relative w-[64px] h-[64px] rounded-lg overflow-hidden flex-shrink-0 bg-gray-50 border border-gray-100">
                  <OptimizedImage src={item.product.thumbnailUrl} alt={item.product.name} fill sizes="64px" />
                </div>
                <div className="flex-1 pt-0.5 min-w-0">
                  <p className="text-[13px] font-bold text-gray-800 leading-tight line-clamp-2 mb-1">{item.product.name}</p>
                  <p className="text-[12px] text-gray-500 mb-0.5">Số lượng: {item.quantity}</p>
                  <p className="text-[14px] font-bold text-gray-900">
                    {formatCurrency(line?.unitPrice ?? getEffectivePrice(item.product))}
                    {(line ? line.isSale : hasActiveSale(item.product)) && (
                      <span className="ml-2 text-[11px] text-gray-400 line-through font-medium">
                        {formatCurrency(line?.originalPrice ?? item.product.price)}
                      </span>
                    )}
                  </p>
                  {line && !line.available && (
                    <p className="text-[11px] text-red-500 font-semibold mt-0.5">{line.unavailableReason}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pb-5 border-b border-dashed border-gray-200">
          <CouponInput
            value={couponInput}
            appliedCode={appliedCoupon}
            isValid={!!preview?.coupon?.valid}
            error={couponError}
            isChecking={previewLoading && !!appliedCoupon}
            onChange={onCouponInputChange}
            onApply={onApplyCoupon}
            onRemove={onRemoveCoupon}
          />
        </div>

        <div className="space-y-3 pt-5">
          <Row label="Tạm tính" value={formatCurrency(shownSubtotal)} />
          <Row
            label={
              <span>
                Phí giao hàng
                {preview?.shipping.zoneLabel && (
                  <span className="block text-[11px] text-gray-400">{preview.shipping.zoneLabel}</span>
                )}
              </span>
            }
            value={
              !preview || !preview.shipping.supported
                ? <span className="text-[12px] text-gray-500">Chọn địa chỉ để tính</span>
                : preview.shipping.isFree || preview.shippingFee === 0
                  ? "Miễn phí"
                  : formatCurrency(preview.shippingFee)
            }
            muted={!preview?.shipping.supported}
          />
          {!!preview?.surcharge && (
            <Row
              label={
                <span>
                  Phụ thu
                  {preview.delivery.peakLabel && (
                    <span className="block text-[11px] text-gray-400">{preview.delivery.peakLabel}</span>
                  )}
                </span>
              }
              value={formatCurrency(preview.surcharge)}
            />
          )}
          {!!preview?.discountAmount && (
            <Row
              label={`Giảm giá${preview.coupon?.code ? ` (${preview.coupon.code})` : ""}`}
              value={`-${formatCurrency(preview.discountAmount)}`}
              accent
            />
          )}

          <div className="pt-5 mt-2 border-t border-gray-100">
            <div className="flex justify-between items-center">
              <span className="text-[15px] font-bold text-gray-800">Tổng thanh toán</span>
              <p className="text-[22px] font-black text-[#EE2B5B]">{formatCurrency(total)}</p>
            </div>
          </div>
        </div>

        {preview && preview.warnings.length > 0 && (
          <div className="mt-4 flex items-start gap-2 text-[12px] text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <ul className="space-y-0.5">
              {preview.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}
        {blocking.length > 0 && (
          <div className="mt-4 flex items-start gap-2 text-[12px] text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <ul className="space-y-0.5">
              {blocking.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        <button
          onClick={onConfirmOrder}
          disabled={isLoading || cartItems.length === 0}
          className={`w-full bg-[#EE2B5B] text-white py-4 rounded-xl text-[14px] font-bold mt-6 transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-[#EE2B5B]/20 ${
            isLoading ? "opacity-60 cursor-not-allowed" : "hover:bg-[#B3163B]"
          }`}
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>Đang xử lý...</span>
            </>
          ) : (
            <span>XÁC NHẬN ĐẶT HÀNG</span>
          )}
        </button>

        <div className="mt-6 flex flex-col items-center gap-3">
          <div className="flex items-center gap-2 text-[#22C55E]">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Thanh toán an toàn 100%</span>
          </div>
          <div className="flex items-center gap-2 text-[#EE2B5B]">
            <Heart className="w-4 h-4" />
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Hoa tươi trong ngày 100%</span>
          </div>
        </div>
      </div>

      <div className="text-center py-2">
        <p className="text-[12px] text-gray-400">
          Cần hỗ trợ? Gọi ngay <span className="text-[#EE2B5B] font-bold">{shopPhone}</span>
        </p>
      </div>
    </div>
  );
};
