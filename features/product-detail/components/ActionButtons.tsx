import React from "react";
import { Minus, Plus, ShoppingCart, Zap, Phone, MessageCircle, PackageX } from "lucide-react";
import { useSettingStore } from "@/stores/setting.store";

interface ActionButtonsProps {
  quantity: number;
  onQuantityChange: (type: "inc" | "dec") => void;
  onAddToCart: (quantity: number) => void;
  isLoading?: boolean;
  // Trạng thái còn hàng từ server
  isAvailable?: boolean;
  // Số lượng tối đa có thể mua (tồn kho hoặc giới hạn mỗi dòng)
  maxQuantity?: number;
  stockQuantity?: number | null;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  quantity,
  onQuantityChange,
  onAddToCart,
  isLoading = false,
  isAvailable = true,
  maxQuantity = 50,
  stockQuantity = null,
}) => {
  const settings = useSettingStore((s) => s.settings);
  const phone = settings?.shopConfig?.phone || "";
  const zalo = settings?.socialLinks?.zalo || (phone ? `https://zalo.me/${phone.replace(/\D/g, "")}` : "");
  const soldOut = !isAvailable || maxQuantity <= 0;
  const lowStock = !soldOut && stockQuantity != null && stockQuantity <= 5;

  return (
    <>
      <div className="mt-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-700">Số lượng</span>
          {soldOut ? (
            <span className="text-xs font-bold text-red-500 flex items-center gap-1">
              <PackageX className="w-3.5 h-3.5" /> Tạm hết hàng
            </span>
          ) : lowStock ? (
            <span className="text-xs font-bold text-amber-600">Chỉ còn {stockQuantity}</span>
          ) : (
            <span className="text-xs text-emerald-600 font-semibold">Còn hàng</span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 h-12 px-2 rounded-2xl border-2 border-gray-200 bg-white shadow-sm">
            <button
              onClick={() => onQuantityChange("dec")}
              disabled={isLoading || soldOut || quantity <= 1}
              className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center transition-colors disabled:opacity-40 text-gray-600"
              aria-label="Giảm số lượng"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-center text-base font-bold text-gray-900 select-none">{quantity}</span>
            <button
              onClick={() => onQuantityChange("inc")}
              disabled={isLoading || soldOut || quantity >= maxQuantity}
              className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center transition-colors disabled:opacity-40 text-gray-600"
              aria-label="Tăng số lượng"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => onAddToCart(quantity)}
            disabled={isLoading || soldOut}
            className="flex-1 h-12 flex items-center justify-center gap-2 rounded-2xl border-2 border-[#13ec5b] text-[#0d8a36] font-bold text-sm hover:bg-[#13ec5b] hover:text-[#0d1b12] transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <ShoppingCart className="w-4 h-4" />
            {soldOut ? "Hết hàng" : isLoading ? "Đang thêm..." : "Thêm vào giỏ"}
          </button>
        </div>

        {(phone || zalo) && (
          <>
            <div className="flex items-center gap-3 py-1">
              <div className="flex-1 h-px bg-gray-100" />
              <span className="text-[11px] text-gray-400 font-medium tracking-wider uppercase">hoặc liên hệ</span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {phone && (
                <a
                  href={`tel:${phone.replace(/\s/g, "")}`}
                  className="flex items-center justify-center gap-2 bg-white border-2 border-gray-200 text-gray-700 py-3 rounded-2xl hover:border-[#13ec5b] hover:text-[#13ec5b] transition-all group shadow-sm"
                >
                  <Phone className="w-4 h-4 text-[#13ec5b] transition-colors" />
                  <span className="text-[13px] font-semibold">{phone}</span>
                </a>
              )}
              {zalo && (
                <a
                  href={zalo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-white border-2 border-gray-200 text-gray-700 py-3 rounded-2xl hover:border-[#0068ff] hover:text-[#0068ff] transition-all group shadow-sm"
                >
                  <MessageCircle className="w-4 h-4 text-[#0068ff] transition-colors" />
                  <span className="text-[13px] font-semibold">Zalo</span>
                </a>
              )}
            </div>
          </>
        )}
      </div>

      {/* Mobile Sticky Button */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-[0_-8px_32px_rgba(0,0,0,0.08)] sm:hidden z-50">
        <button
          disabled={isLoading || soldOut}
          onClick={() => onAddToCart(quantity)}
          className="w-full bg-gradient-to-r from-[#13ec5b] to-[#0ecf50] text-[#0d1b12] font-black text-[15px] py-4 rounded-2xl shadow-lg shadow-[#13ec5b]/30 flex items-center justify-center gap-2.5 active:scale-[0.98] disabled:opacity-60 transition-all"
        >
          <Zap className="w-5 h-5 fill-current" />
          {soldOut ? "TẠM HẾT HÀNG" : "ĐẶT HOA NGAY"}
        </button>
      </div>
    </>
  );
};
