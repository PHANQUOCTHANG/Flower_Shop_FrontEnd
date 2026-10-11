"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ProgressTracker } from "@/components/ui/ProgressTracker";
import { CartSkeleton } from "@/components/skeletons/CartSkeleton";
import { CartHeader, CartContent, CartSidebar } from "@/features/cart/components";
import { useCartPageLogic } from "@/features/cart/hooks/useCartPageLogic";
import { CART_COLORS } from "@/features/cart/constants/cartConfig";

export default function CartPageClient() {
  const { state, actions } = useCartPageLogic();

  if (state.isLoading) return <CartSkeleton />;

  return (
    <div
      className="min-h-screen transition-all duration-500 font-sans antialiased"
      style={{
        backgroundColor: CART_COLORS.BACKGROUND,
        color: CART_COLORS.TEXT,
        opacity: state.isNavigating ? 0.5 : 1,
        pointerEvents: state.isNavigating ? "none" : "auto",
      }}
    >
      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-8 py-6 sm:py-8 md:py-10 lg:py-12">
        <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Giỏ hàng" }]} />
        <ProgressTracker currentStep="cart" />

        <div className="flex flex-col gap-6 sm:gap-8 md:gap-8">
          <div className="flex flex-col lg:flex-row gap-6 sm:gap-8 md:gap-8 lg:gap-8 items-start">
            <div className="flex-1 w-full space-y-6">
              <CartHeader itemCount={state.itemCount} />

              {state.unavailableItems.length > 0 && (
                <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p>
                    {state.unavailableItems.length} sản phẩm trong giỏ đã hết hàng hoặc ngừng bán:{" "}
                    <strong>{state.unavailableItems.map((i) => i.product.name).join(", ")}</strong>. Vui lòng xoá
                    để tiếp tục đặt hàng.
                  </p>
                </div>
              )}

              <CartContent
                items={state.cartItems || []}
                onUpdateQuantity={actions.handleUpdateQuantity}
                onRemoveItem={actions.removeItem}
              />
            </div>

            <CartSidebar
              itemCount={state.itemCount}
              subtotal={state.cartTotal}
              isGuest={state.isGuest}
              hasUnavailable={state.unavailableItems.length > 0}
              onCheckout={actions.handleCheckout}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
