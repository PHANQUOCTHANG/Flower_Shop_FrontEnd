import { RecipientForm, PaymentMethodSection } from "./index";
import { ValidationErrors } from "../utils/formValidation";
import type { Address } from "@/types/profile";
import type { PaymentMethodValue } from "@/types/order";
import { Landmark } from "lucide-react";

interface CheckoutFormProps {
  name: string;
  shippingPhone: string;
  shippingAddress: string;
  note: string;
  paymentMethod: PaymentMethodValue;
  errors: ValidationErrors;
  selectedAddressId?: string;
  onNameChange: (value: string) => void;
  onShippingPhoneChange: (value: string) => void;
  onShippingAddressChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onPaymentMethodChange: (method: PaymentMethodValue) => void;
  onAddressSelect: (address: Address) => void;
}

/**
 * CheckoutForm: Form chính của trang thanh toán
 * Gồm: Thông tin giao hàng, Phương thức thanh toán.
 * Thông tin chuyển khoản (số tiền + mã đơn + QR) chỉ hiển thị SAU khi đơn đã tạo.
 */
export function CheckoutForm({
  name,
  shippingPhone,
  shippingAddress,
  note,
  paymentMethod,
  errors,
  selectedAddressId,
  onNameChange,
  onShippingPhoneChange,
  onShippingAddressChange,
  onNoteChange,
  onPaymentMethodChange,
  onAddressSelect,
}: CheckoutFormProps) {
  return (
    <div className="flex-1 space-y-6 sm:space-y-8 md:space-y-10">
      <RecipientForm
        name={name}
        shippingPhone={shippingPhone}
        shippingAddress={shippingAddress}
        note={note}
        errors={errors}
        selectedAddressId={selectedAddressId}
        onNameChange={onNameChange}
        onShippingPhoneChange={onShippingPhoneChange}
        onShippingAddressChange={onShippingAddressChange}
        onNoteChange={onNoteChange}
        onAddressSelect={onAddressSelect}
      />

      <PaymentMethodSection paymentMethod={paymentMethod} onPaymentMethodChange={onPaymentMethodChange} />

      {paymentMethod === "bank" && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3 text-sm text-blue-900">
          <Landmark className="w-5 h-5 shrink-0 mt-0.5" />
          <p>
            Sau khi bấm <strong>Xác nhận đặt hàng</strong>, bạn sẽ nhận được số tài khoản, số tiền và mã đơn để
            chuyển khoản (kèm mã QR). Đơn được xác nhận ngay khi shop nhận được tiền.
          </p>
        </div>
      )}
    </div>
  );
}
