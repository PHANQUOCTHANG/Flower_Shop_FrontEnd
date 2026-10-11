"use client";

import React from "react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import Alert from "@/components/ui/Alert";
import { CheckoutForm, CheckoutSidebar, CheckoutFooter } from "@/features/checkout/components";
import { useCheckoutPageLogic } from "@/features/checkout/hooks/useCheckoutPageLogic";
import { CHECKOUT_CONFIG } from "@/features/checkout/constants/checkoutConfig";

/**
 * CheckoutPageClient: Trang Checkout chính
 * Form bên trái, tổng kết (server tính) bên phải.
 */
export default function CheckoutPageClient() {
  const { state, actions } = useCheckoutPageLogic();

  return (
    <div
      className="min-h-screen bg-[#fcfbf9] text-[#1b0d11] font-sans antialiased pb-20 transition-opacity duration-300"
      style={{
        opacity: state.isNavigating ? 0.5 : 1,
        pointerEvents: state.isNavigating ? "none" : "auto",
      }}
    >
      {state.showAlert && (
        <div className="fixed top-24 right-6 z-50 max-w-md">
          <Alert
            type={state.alertType}
            message={state.alertMessage}
            onClose={() => actions.setShowAlert(false)}
            autoClose={state.alertType === "error"}
            duration={
              state.alertType === "error" ? CHECKOUT_CONFIG.ALERT_DURATION_ERROR : CHECKOUT_CONFIG.ALERT_DURATION_SUCCESS
            }
          />
        </div>
      )}

      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="mb-6">
          <Breadcrumbs
            items={[
              { label: "Trang chủ", href: CHECKOUT_CONFIG.HOME_ROUTE },
              { label: "Giỏ hàng", href: CHECKOUT_CONFIG.CART_ROUTE },
              { label: "Thanh toán" },
            ]}
          />
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <div className="flex-1 w-full space-y-8">
            <CheckoutForm state={state} actions={actions} />
          </div>
          <div className="w-full lg:w-[420px]">
            <CheckoutSidebar state={state} actions={actions} />
          </div>
        </div>
      </main>

      <CheckoutFooter />
    </div>
  );
}
