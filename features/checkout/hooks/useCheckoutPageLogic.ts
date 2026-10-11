import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCart } from "@/features/cart/hooks";
import { CART_QUERY_KEY } from "@/features/cart/hooks/useCart";
import { useCartStore } from "@/stores/cart.store";
import { checkoutEventTracker } from "@/features/checkout/hooks/checkoutEventTracker";
import { useDefaultAddress } from "@/features/checkout/hooks/useAddressesForCheckout";
import { validateCheckoutForm, type FormData } from "@/features/checkout/utils/formValidation";
import { CHECKOUT_CONFIG, VALIDATION_MESSAGES } from "@/features/checkout/constants/checkoutConfig";
import { checkoutService } from "@/features/checkout/services/checkoutService";
import type { Address } from "@/types/profile";
import type { PaymentMethodValue, OrderPreview } from "@/types/order";
import { useAuthStore } from "@/stores/auth.store";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

const newIdempotencyKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export interface StructuredAddress {
  provinceCode: string;
  provinceName: string;
  districtCode: string;
  districtName: string;
  wardCode: string;
  wardName: string;
  streetDetail: string;
}

const EMPTY_ADDRESS: StructuredAddress = {
  provinceCode: "",
  provinceName: "",
  districtCode: "",
  districtName: "",
  wardCode: "",
  wardName: "",
  streetDetail: "",
};

export function useCheckoutPageLogic() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // --- Dữ liệu giỏ hàng & hồ sơ ---
  const { items: cartItems, total: cartTotal } = useCart();
  const defaultAddress = useDefaultAddress();
  const user = useAuthStore((s) => s.user);

  // --- Người nhận ---
  const [name, setName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [address, setAddress] = useState<StructuredAddress>(EMPTY_ADDRESS);
  const [selectedAddressId, setSelectedAddressId] = useState<string | undefined>();

  // --- Người đặt ---
  const [isRecipient, setIsRecipient] = useState(false); // "Tôi là người nhận"
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [callBeforeDelivery, setCallBeforeDelivery] = useState(true);

  // --- Thiệp & ghi chú ---
  const [cardMessage, setCardMessage] = useState("");
  const [note, setNote] = useState("");

  // --- Giao hàng / thanh toán / mã ---
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliverySlot, setDeliverySlot] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodValue>("cod");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");

  // --- UI ---
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState<"success" | "error">("success");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const idempotencyKeyRef = useRef<string>(newIdempotencyKey());
  const prefilledRef = useRef(false);

  useEffect(() => {
    checkoutEventTracker.trackStepStart(CHECKOUT_CONFIG.STEP_NAME);
    return () => {
      checkoutEventTracker.trackStepComplete(CHECKOUT_CONFIG.STEP_NAME);
    };
  }, []);

  // Người đặt mặc định = chủ tài khoản
  useEffect(() => {
    if (!user) return;
    setSenderName((prev) => prev || user.fullName || user.name || "");
    setSenderPhone((prev) => prev || user.phone || "");
  }, [user]);

  // Tự điền người nhận từ địa chỉ mặc định (một lần)
  useEffect(() => {
    if (prefilledRef.current || !defaultAddress) return;
    prefilledRef.current = true;
    applyAddress(defaultAddress);
    setSelectedAddressId(defaultAddress.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultAddress]);

  // "Tôi là người nhận" → đồng bộ tên/sđt người nhận từ người đặt
  useEffect(() => {
    if (!isRecipient) return;
    if (senderName) setName(senderName);
    if (senderPhone) setShippingPhone(senderPhone);
  }, [isRecipient, senderName, senderPhone]);

  const applyAddress = (a: Address) => {
    setName(a.name);
    setShippingPhone(a.phone);
    setAddress({
      provinceCode: a.provinceCode,
      provinceName: a.provinceName,
      districtCode: a.districtCode,
      districtName: a.districtName,
      wardCode: a.wardCode,
      wardName: a.wardName,
      streetDetail: a.streetDetail,
    });
  };

  const handleAddressSelect = useCallback(
    (a: Address) => {
      if (selectedAddressId === a.id) {
        setSelectedAddressId(undefined);
        return;
      }
      setSelectedAddressId(a.id);
      setIsRecipient(false);
      applyAddress(a);
    },
    [selectedAddressId],
  );

  // Sửa tay địa chỉ → bỏ liên kết với địa chỉ đã lưu
  const updateAddress = useCallback((patch: Partial<StructuredAddress>) => {
    setAddress((prev) => ({ ...prev, ...patch }));
    setSelectedAddressId(undefined);
  }, []);

  // --- Khung giờ giao ---
  const deliveryDaysQuery = useQuery({
    queryKey: ["delivery", "days"],
    queryFn: checkoutService.getDeliveryDays,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  });
  const deliveryDays = deliveryDaysQuery.data ?? [];

  // Chọn sẵn ngày đầu còn khung giờ; bỏ chọn khung giờ nếu nó vừa hết hạn
  useEffect(() => {
    if (deliveryDays.length === 0) return;
    const day = deliveryDays.find((d) => d.date === deliveryDate) ?? deliveryDays[0];
    if (day.date !== deliveryDate) setDeliveryDate(day.date);
    const slot = day.slots.find((s) => s.id === deliverySlot);
    if (!slot || !slot.available) setDeliverySlot("");
  }, [deliveryDays, deliveryDate, deliverySlot]);

  // --- Xem trước tiền (server tính, debounce theo đầu vào) ---
  const previewInput = useMemo(
    () => ({
      provinceCode: address.provinceCode || undefined,
      districtCode: address.districtCode || undefined,
      deliveryDate: deliveryDate || undefined,
      deliverySlot: deliverySlot || undefined,
      paymentMethod,
      couponCode: appliedCoupon || undefined,
    }),
    [address.provinceCode, address.districtCode, deliveryDate, deliverySlot, paymentMethod, appliedCoupon],
  );
  const debouncedPreviewInput = useDebouncedValue(previewInput, 350);

  const previewQuery = useQuery<OrderPreview>({
    queryKey: ["orders", "preview", debouncedPreviewInput, cartItems.map((i) => `${i.product.id}:${i.quantity}`).join(",")],
    queryFn: () => checkoutService.preview(debouncedPreviewInput),
    enabled: cartItems.length > 0,
    placeholderData: (prev) => prev,
    retry: false,
  });
  const preview = previewQuery.data ?? null;

  // Mã không hợp lệ → báo ngay dưới ô nhập (giữ mã để khách sửa)
  const couponError = preview?.coupon && !preview.coupon.valid ? preview.coupon.reason || "Mã không hợp lệ" : "";

  const applyCoupon = useCallback(() => {
    setAppliedCoupon(couponInput.trim().toUpperCase());
  }, [couponInput]);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon("");
    setCouponInput("");
  }, []);

  const showError = (message: string) => {
    setAlertType("error");
    setAlertMessage(message);
    setShowAlert(true);
  };

  // Đặt hàng
  const handleConfirmOrder = useCallback(async () => {
    if (isSubmitting) return;

    const formData: FormData = {
      name,
      shippingPhone,
      provinceCode: address.provinceCode,
      districtCode: address.districtCode,
      wardCode: address.wardCode,
      streetDetail: address.streetDetail,
      senderPhone,
      cardMessage,
      note,
      deliveryDate,
      deliverySlot,
    };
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
    if (preview && preview.errors.length > 0) {
      showError(preview.errors.join(". "));
      return;
    }
    if (appliedCoupon && preview?.coupon && !preview.coupon.valid) {
      showError(preview.coupon.reason || "Mã giảm giá không hợp lệ");
      return;
    }

    setIsSubmitting(true);
    checkoutEventTracker.trackNavigation(CHECKOUT_CONFIG.STEP_NAME, "completed");

    try {
      const result = await checkoutService.createOrder(
        {
          name: name.trim(),
          shippingPhone: shippingPhone.trim().replace(/[\s.-]/g, ""),
          provinceCode: address.provinceCode,
          provinceName: address.provinceName,
          districtCode: address.districtCode,
          districtName: address.districtName,
          wardCode: address.wardCode,
          wardName: address.wardName,
          streetDetail: address.streetDetail.trim(),
          senderName: senderName.trim() || undefined,
          senderPhone: senderPhone.trim().replace(/[\s.-]/g, "") || undefined,
          isAnonymous,
          callBeforeDelivery,
          cardMessage: cardMessage.trim() || undefined,
          note: note.trim() || undefined,
          deliveryDate,
          deliverySlot,
          paymentMethod,
          couponCode: appliedCoupon || undefined,
        },
        idempotencyKeyRef.current,
      );

      idempotencyKeyRef.current = newIdempotencyKey();

      useCartStore.getState().clearCart();
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["orders", "my-orders"] });

      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }

      router.push(`${CHECKOUT_CONFIG.ORDER_COMPLETED_ROUTE}?id=${result.orderId}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : VALIDATION_MESSAGES.ORDER_ERROR;
      showError(message);
      setIsSubmitting(false);
      // Giá/khung giờ có thể vừa đổi → tính lại
      previewQuery.refetch();
    }
  }, [
    isSubmitting,
    name,
    shippingPhone,
    address,
    senderName,
    senderPhone,
    isAnonymous,
    callBeforeDelivery,
    cardMessage,
    note,
    deliveryDate,
    deliverySlot,
    paymentMethod,
    appliedCoupon,
    cartItems,
    preview,
    router,
    queryClient,
    previewQuery,
  ]);

  return {
    state: {
      name,
      shippingPhone,
      address,
      selectedAddressId,
      isRecipient,
      senderName,
      senderPhone,
      isAnonymous,
      callBeforeDelivery,
      cardMessage,
      note,
      deliveryDate,
      deliverySlot,
      deliveryDays,
      deliveryLoading: deliveryDaysQuery.isPending,
      paymentMethod,
      couponInput,
      appliedCoupon,
      couponError,
      cartItems,
      cartTotal,
      preview,
      previewLoading: previewQuery.isPending || previewQuery.isFetching,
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
      updateAddress,
      handleAddressSelect,
      setIsRecipient,
      setSenderName,
      setSenderPhone,
      setIsAnonymous,
      setCallBeforeDelivery,
      setCardMessage,
      setNote,
      setDeliveryDate,
      setDeliverySlot,
      setPaymentMethod,
      setCouponInput,
      applyCoupon,
      removeCoupon,
      handleConfirmOrder,
      setShowAlert,
    },
  };
}

export type CheckoutState = ReturnType<typeof useCheckoutPageLogic>["state"];
export type CheckoutActions = ReturnType<typeof useCheckoutPageLogic>["actions"];
