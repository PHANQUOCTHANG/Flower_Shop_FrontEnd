import React from "react";
import { Trash2 } from "lucide-react";
import { CartItemResponse } from "@/features/cart/types/cart";
import { formatCurrency } from "@/utils/format";
import { getEffectivePrice, hasActiveSale } from "@/utils/price";
import { QuantityControl } from "@/features/cart/components/QuantityControl";
import { OptimizedImage } from "@/components/ui/OptimizedImage";

interface CartItemsMobileProps {
 items: CartItemResponse[];
 onUpdateQuantity: (productId: string, quantity: number) => void;
 onRemoveItem: (productId: string) => void;
}

export const CartItemsMobile: React.FC<CartItemsMobileProps> = ({
 items,
 onUpdateQuantity,
 onRemoveItem,
}) => {
 return (
 <div className="md:hidden space-y-4 max-h-[800px] overflow-y-auto pr-2">
 {items.map((item) => (
 <div
 key={item.id}
 className="bg-white rounded-2xl p-4 border border-[#FCE9ED] shadow-sm space-y-4"
 >
 {/* Header: ảnh + tên + xóa */}
 <div className="flex gap-4">
  <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0">
   <OptimizedImage
   src={item.product.thumbnailUrl}
   alt={item.product.name}
   fill
   sizes="80px"
   />
  </div>
 <div className="flex-1">
 <div className="flex justify-between items-start gap-2">
 <p className="typo-label leading-tight">{item.product.name}</p>
 <button
 onClick={() => onRemoveItem(item.product.id)}
 aria-label="Xóa sản phẩm"
 className="text-[#D11E48] hover:text-red-500 shrink-0 transition-colors"
 >
 <Trash2 className="w-4 h-4" />
 </button>
 </div>
 <p className="typo-label text-[#EE2B5B] mt-2">
 {formatCurrency(getEffectivePrice(item.product))}
 {hasActiveSale(item.product) && (
 <span className="ml-2 text-[11px] text-gray-400 line-through font-medium">
 {formatCurrency(item.product.price)}
 </span>
 )}
 </p>
 </div>
 </div>

 {/* Footer: quantity control + thành tiền */}
 <div className="flex items-center justify-between pt-3 border-t border-gray-100 ">
 <QuantityControl
 quantity={item.quantity}
 productId={item.product.id}
 max={item.product.stockQuantity == null ? 50 : Math.min(50, Math.max(1, item.product.stockQuantity))}
 onUpdateQuantity={onUpdateQuantity}
 variant="mobile"
 />

 <div className="text-right">
 <p className="typo-caption-xs text-gray-400">Thành tiền</p>
 <p className="typo-label text-[#EE2B5B]">
 {formatCurrency(getEffectivePrice(item.product) * item.quantity)}
 </p>
 </div>
 </div>
 </div>
 ))}
 </div>
 );
};

