import React from "react";
import { ArrowRight, ShieldCheck, Truck, Heart, Ticket, LogIn } from "lucide-react";
import { formatCurrency } from "@/utils/format";

interface OrderSummaryProps {
  itemCount: number;
  subtotal: number;
  isGuest?: boolean;
  onCheckout: () => void;
  isCheckoutDisabled: boolean;
  disabledReason?: string;
}

export const OrderSummary: React.FC<OrderSummaryProps> = ({
  itemCount,
  subtotal,
  isGuest = false,
  onCheckout,
  isCheckoutDisabled,
  disabledReason,
}) => {
  return (
    <aside className="w-full lg:w-[360px] space-y-6 lg:sticky lg:top-6">
      <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        <h2 className="text-base font-bold text-gray-900 mb-6 border-b border-gray-100 pb-4">
          Tóm tắt đơn hàng
        </h2>

        <div className="space-y-4 mb-6">
          <div className="flex justify-between items-center text-[13px]">
            <span className="text-black">Tổng tiền hàng ({itemCount} sản phẩm)</span>
            <span className="font-bold text-gray-900">{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex justify-between items-start text-[13px] gap-4">
            <span className="text-black">Phí giao hàng</span>
            <span className="text-gray-500 text-right text-[12px]">Tính theo địa chỉ ở bước thanh toán</span>
          </div>
          <div className="flex justify-between items-center text-[13px]">
            <span className="text-black flex items-center gap-1.5">
              <Ticket className="w-3.5 h-3.5 text-[#EE2B5B]" /> Mã giảm giá
            </span>
            <span className="text-gray-500 text-[12px]">Nhập ở bước thanh toán</span>
          </div>

          <div className="pt-6 border-t border-gray-100 mt-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-gray-900">Tạm tính</span>
              <div className="text-right">
                <p className="text-2xl font-black text-[#EE2B5B] leading-none">{formatCurrency(subtotal)}</p>
                <p className="text-[9px] text-black mt-1 font-medium">CHƯA GỒM PHÍ GIAO HÀNG</p>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={onCheckout}
          disabled={isCheckoutDisabled}
          title={disabledReason}
          className="w-full bg-[#EE2B5B] disabled:bg-gray-300 hover:bg-[#B3163B] text-white py-4 rounded-xl text-sm font-bold shadow-lg shadow-[#EE2B5B]/20 transition-all flex items-center justify-center gap-2 group active:scale-95"
        >
          {isGuest ? (
            <>
              <LogIn className="w-4 h-4" /> ĐĂNG NHẬP ĐỂ ĐẶT HÀNG
            </>
          ) : (
            <>
              TIẾN HÀNH ĐẶT HÀNG <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
        {disabledReason && itemCount > 0 && (
          <p className="text-[11px] text-red-500 font-medium mt-2 text-center">{disabledReason}</p>
        )}
        {isGuest && itemCount > 0 && (
          <p className="text-[11px] text-gray-400 mt-2 text-center">
            Giỏ hàng được lưu trên trình duyệt và sẽ gộp vào tài khoản sau khi đăng nhập.
          </p>
        )}

        {/* Trust points */}
        <div className="mt-8 space-y-3 pt-6 border-t border-gray-100">
          <div className="flex items-center gap-3 text-[11px] text-gray-500 font-medium">
            <ShieldCheck className="w-4 h-4 text-[#EE2B5B] shrink-0" />
            Thanh toán an toàn & bảo mật
          </div>
          <div className="flex items-center gap-3 text-[11px] text-gray-500 font-medium">
            <Truck className="w-4 h-4 text-[#EE2B5B] shrink-0" />
            Giao theo khung giờ bạn chọn
          </div>
          <div className="flex items-center gap-3 text-[11px] text-gray-500 font-medium">
            <Heart className="w-4 h-4 text-[#EE2B5B] shrink-0" />
            Hoa tươi mới mỗi ngày
          </div>
        </div>
      </div>
    </aside>
  );
};
