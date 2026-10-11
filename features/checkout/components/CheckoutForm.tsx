import { Landmark } from "lucide-react";
import { RecipientForm } from "./RecipientForm";
import { SenderSection } from "./SenderSection";
import { DeliveryTimeSection } from "./DeliveryTimeSection";
import { CardMessageSection } from "./CardMessageSection";
import { PaymentMethodSection } from "./PaymentMethodSection";
import type { CheckoutState, CheckoutActions } from "../hooks/useCheckoutPageLogic";

interface CheckoutFormProps {
  state: CheckoutState;
  actions: CheckoutActions;
}

/**
 * CheckoutForm: cột trái trang thanh toán
 * Người nhận + địa chỉ → Người đặt → Thời gian giao → Thiệp/ghi chú → Phương thức thanh toán.
 * Thông tin chuyển khoản (số tiền + mã đơn + QR) chỉ hiển thị SAU khi đơn đã tạo.
 */
export function CheckoutForm({ state, actions }: CheckoutFormProps) {
  return (
    <div className="flex-1 space-y-6 sm:space-y-8">
      <RecipientForm
        name={state.name}
        shippingPhone={state.shippingPhone}
        address={state.address}
        isRecipient={state.isRecipient}
        callBeforeDelivery={state.callBeforeDelivery}
        errors={state.errors}
        selectedAddressId={state.selectedAddressId}
        onNameChange={actions.setName}
        onShippingPhoneChange={actions.setShippingPhone}
        onAddressChange={actions.updateAddress}
        onAddressSelect={actions.handleAddressSelect}
        onIsRecipientChange={actions.setIsRecipient}
        onCallBeforeDeliveryChange={actions.setCallBeforeDelivery}
      />

      <SenderSection
        senderName={state.senderName}
        senderPhone={state.senderPhone}
        isAnonymous={state.isAnonymous}
        errors={state.errors}
        onSenderNameChange={actions.setSenderName}
        onSenderPhoneChange={actions.setSenderPhone}
        onIsAnonymousChange={actions.setIsAnonymous}
      />

      <DeliveryTimeSection
        days={state.deliveryDays}
        isLoading={state.deliveryLoading}
        deliveryDate={state.deliveryDate}
        deliverySlot={state.deliverySlot}
        error={state.errors.delivery}
        onDateChange={actions.setDeliveryDate}
        onSlotChange={actions.setDeliverySlot}
      />

      <CardMessageSection
        cardMessage={state.cardMessage}
        note={state.note}
        errors={state.errors}
        onCardMessageChange={actions.setCardMessage}
        onNoteChange={actions.setNote}
      />

      <PaymentMethodSection paymentMethod={state.paymentMethod} onPaymentMethodChange={actions.setPaymentMethod} />

      {state.paymentMethod === "bank" && (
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
