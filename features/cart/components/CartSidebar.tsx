import { OrderSummary } from "./index";

interface CartSidebarProps {
  itemCount: number;
  subtotal: number;
  isGuest?: boolean;
  hasUnavailable?: boolean;
  onCheckout: () => void;
}

// Sidebar phải: tóm tắt đơn hàng. Phí giao, phụ thu và mã giảm giá tính ở bước thanh toán
// (cần địa chỉ + ngày giao) nên không hiển thị ở đây.
export function CartSidebar({ itemCount, subtotal, isGuest, hasUnavailable, onCheckout }: CartSidebarProps) {
  return (
    <div className="w-full lg:w-[380px] space-y-6">
      <OrderSummary
        itemCount={itemCount}
        subtotal={subtotal}
        isGuest={isGuest}
        onCheckout={onCheckout}
        isCheckoutDisabled={itemCount === 0 || !!hasUnavailable}
        disabledReason={hasUnavailable ? "Vui lòng xoá sản phẩm hết hàng / ngừng bán khỏi giỏ" : undefined}
      />
    </div>
  );
}
