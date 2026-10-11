import { OrderSummaryCheckout, SupportSection } from "./index";
import type { CheckoutState, CheckoutActions } from "../hooks/useCheckoutPageLogic";

interface CheckoutSidebarProps {
  state: CheckoutState;
  actions: CheckoutActions;
}

/**
 * CheckoutSidebar: Sidebar phải trang checkout
 * Gồm: Tóm tắt đơn hàng (số do server tính) + Nút xác nhận, Phần hỗ trợ khách hàng
 */
export function CheckoutSidebar({ state, actions }: CheckoutSidebarProps) {
  return (
    <div className="w-full space-y-6">
      <OrderSummaryCheckout
        cartItems={state.cartItems || []}
        subtotal={state.cartTotal}
        preview={state.preview}
        previewLoading={state.previewLoading}
        couponInput={state.couponInput}
        appliedCoupon={state.appliedCoupon}
        couponError={state.couponError}
        onCouponInputChange={actions.setCouponInput}
        onApplyCoupon={actions.applyCoupon}
        onRemoveCoupon={actions.removeCoupon}
        onConfirmOrder={actions.handleConfirmOrder}
        isLoading={state.isCreatingOrder}
      />
      <SupportSection />
    </div>
  );
}
