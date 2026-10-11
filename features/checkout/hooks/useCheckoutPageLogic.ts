import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useCart } from "@/features/cart/hooks";
import { CART_QUERY_KEY } from "@/features/cart/hooks/useCart";
import { useCartStore } from "@/stores/cart.store";
import { checkoutEventTracker } from "@/features/checkout/hooks/checkoutEventTracker";
import { useDefaultAddress, formatFullAddress } from "@/features/checkout/hooks/useAddressesForCheckout";
import { validateCheckoutForm, type FormData } from "@/features/checkout/utils/formValidation";
import { CHECKOUT_CONFIG, VALIDATION_MESSAGES } from "@/features/checkout/constants/checkoutConfig";
import { checkoutService } from "@/features/checkout/services/checkoutService";
import type { Address } from "@/types/profile";
import type { PaymentMethodValue } from "@/types/order";
import { useAuthStore } from "@/stores/auth.store";

const newIdempotencyKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export function useCheckoutPageLogic() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // --- Dữ liệu giỏ hàng & Địa chỉ ---
  const { items: cartItems, total: cartTotal } = useCart();
  const defaultAddress = useDefaultAddress();
  const user = useAuthStore((s) => s.user);

  // --- Trạng thái Form ---
  const [name, setName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [note, setNote] = useState("");

  // --- Địa chỉ & Thanh toán ---
  const [selectedAddressId, setSelectedAddressId] = useState<string | undefined>();
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodValue>("cod");

  // --- UI ---
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState<"success" | "error">("success");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Khoá chống đặt trùng: sinh một lần khi vào trang, đổi sau mỗi lần đặt thành công
  const idempotencyKeyRef = useRef<string>(newIdempotencyKey());

  useEffect(() => {
    checkoutEventTracker.trackStepStart(CHECKOUT_CONFIG.STEP_NAME);
    return () => {
      checkoutEventTracker.trackStepComplete(CHECKOUT_CONFIG.STEP_NAME);
    };
  }, []);

  // Tự động điền từ địa chỉ mặc định / hồ sơ
  useEffect(() => {
    if (defaultAddress && !selectedAddress) {
      setSelectedAddress(defaultAddress);
      setSelectedAddressId(defaultAddress.id);
      setName(defaultAddress.name);
      setShippingPhone(defaultAddress.phone);
      setShippingAddress(formatFullAddress(defaultAddress));
    } else if (user && !name && !shippingPhone && !selectedAddress) {
      setName(user.fullName || user.name || "");
      setShippingPhone(user.phone || "");
    }
  }, [defaultAddress, selectedAddress, user, name, shippingPhone]);

  const handleAddressSelect = useCallback(
    (address: Address) => {
      if (selectedAddressId === address.id) {
        setSelectedAddress(null);
        setSelectedAddressId(undefined);
        if (defaultAddress) {
          setName(defaultAddress.name);
          setShippingPhone(defaultAddress.phone);
          setShippingAddress(formatFullAddress(defaultAddress));
        } else {
          setName("");
          setShippingPhone("");
          setShippingAddress("");
        }
        return;
      }
      setSelectedAddress(address);
      setSelectedAddressId(address.id);
      setName(address.name);
      setShippingPhone(address.phone);
      setShippingAddress(formatFullAddress(address));
    },
    [selectedAddressId, defaultAddress],
  );

  const showError = (message: string) => {
    setAlertType("error");
    setAlertMessage(message);
    setShowAlert(true);
  };

  // Đặt hàng: gọi API đồng bộ → chuyển tới cổng thanh toán hoặc trang kết quả
  const handleConfirmOrder = useCallback(async () => {
    if (isSubmitting) return;

    const formData: FormData = { name, shippingAddress, shippingPhone, note };
    const validationErrors = validateCheckoutForm(formData);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      window.scrollTo({ top: 100, behavior: "smooth" });
      showError(VALIDATION_MESSAGES.FORM_ERROR);
      return;
    }

    if (!cartItems || cartItems.length === 0) {
      showError(VALIDATION_MESSAGES.CART_EMPTY);
      return;
    }

    setIsSubmitting(true);
    checkoutEventTracker.trackNavigation(CHECKOUT_CONFIG.STEP_NAME, "completed");

    try {
      const result = await checkoutService.createOrder(
        {
          name: name.trim(),
          shippingAddress: shippingAddress.trim(),
          shippingPhone: shippingPhone.trim().replace(/\s/g, ""),
          paymentMethod,
          note: note.trim() || undefined,
        },
        idempotencyKeyRef.current,
      );

      // Đơn đã được tạo — khoá cũ không dùng lại cho đơn tiếp theo
      idempotencyKeyRef.current = newIdempotencyKey();

      // Làm mới giỏ (COD/bank đã bị xoá khỏi giỏ phía server)
      useCartStore.getState().clearCart();
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["orders", "my-orders"] });

      if (result.paymentUrl) {
        // Chuyển thẳng tới cổng thanh toán; cổng sẽ đưa khách về /order-completed?id=
        window.location.href = result.paymentUrl;
        return;
      }

      router.push(`${CHECKOUT_CONFIG.ORDER_COMPLETED_ROUTE}?id=${result.orderId}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : VALIDATION_MESSAGES.ORDER_ERROR;
      showError(message);
      setIsSubmitting(false);
    }
  }, [
    isSubmitting,
    name,
    shippingAddress,
    shippingPhone,
    note,
    cartItems,
    paymentMethod,
    router,
    queryClient,
  ]);

  return {
    state: {
      name,
      shippingPhone,
      shippingAddress,
      note,
      selectedAddressId,
      paymentMethod,
      cartItems,
      cartTotal,
      isCreatingOrder: isSubmitting,
      isNavigating: isSubmitting,
      showAlert,
      alertMessage,
      alertType,
      errors,
    },
    actions: {
      setName,
      setShippingPhone,
      setShippingAddress,
      setNote,
      setPaymentMethod,
      handleAddressSelect,
      handleConfirmOrder,
      setShowAlert,
    },
  };
}
