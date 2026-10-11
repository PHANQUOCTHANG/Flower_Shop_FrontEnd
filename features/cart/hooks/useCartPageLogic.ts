import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { checkoutEventTracker } from "@/features/checkout/hooks/checkoutEventTracker";
import {
  useCart,
  useRemoveFromCart,
  useUpdateCartQuantity,
} from "@/features/cart/hooks";
import { CART_CONFIG } from "@/features/cart/constants/cartConfig";
import { isCartProductAvailable } from "@/types/cart";

export function useCartPageLogic() {
  const router = useRouter();

  // --- Dữ liệu giỏ hàng (server khi đã đăng nhập, trình duyệt khi vãng lai) ---
  const {
    items: cartItems,
    total: cartTotal,
    itemCount,
    isLoading,
    isGuest,
  } = useCart();
  const { mutate: removeItem } = useRemoveFromCart();
  const { mutate: updateQuantityMutate } = useUpdateCartQuantity();

  const [isNavigating, setIsNavigating] = useState(false);
  const navigationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    checkoutEventTracker.trackStepStart(CART_CONFIG.STEP_NAME);
    return () => {
      checkoutEventTracker.trackStepComplete(CART_CONFIG.STEP_NAME);
      if (navigationTimeoutRef.current) clearTimeout(navigationTimeoutRef.current);
    };
  }, []);

  // Dòng không còn mua được (ngừng bán / hết hàng) — chặn đặt hàng cho tới khi xoá
  const unavailableItems = cartItems.filter((i) => !isCartProductAvailable(i.product));

  const handleUpdateQuantity = useCallback(
    (productId: string, quantity: number) => {
      updateQuantityMutate({ productId, quantity });
    },
    [updateQuantityMutate],
  );

  // Khách vãng lai → đăng nhập trước, quay lại thẳng trang thanh toán (giỏ được gộp)
  const handleCheckout = useCallback(() => {
    checkoutEventTracker.trackNavigation(CART_CONFIG.STEP_NAME, "checkout");
    setIsNavigating(true);
    if (navigationTimeoutRef.current) clearTimeout(navigationTimeoutRef.current);
    navigationTimeoutRef.current = setTimeout(() => {
      router.push(
        isGuest
          ? `/login?callbackUrl=${encodeURIComponent(CART_CONFIG.CHECKOUT_ROUTE)}`
          : CART_CONFIG.CHECKOUT_ROUTE,
      );
    }, CART_CONFIG.NAVIGATION_DELAY);
  }, [router, isGuest]);

  return {
    state: {
      cartItems,
      cartTotal,
      itemCount,
      isLoading,
      isGuest,
      unavailableItems,
      isNavigating,
    },
    actions: {
      removeItem,
      handleUpdateQuantity,
      handleCheckout,
    },
  };
}
