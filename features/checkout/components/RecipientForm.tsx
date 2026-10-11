import React from "react";
import { Truck, PhoneCall } from "lucide-react";
import { AddressSelector } from "./AddressSelector";
import { AddressFields } from "./AddressFields";
import type { Address } from "@/types/profile";
import type { StructuredAddress } from "../hooks/useCheckoutPageLogic";

interface RecipientFormProps {
  name: string;
  shippingPhone: string;
  address: StructuredAddress;
  isRecipient: boolean;
  callBeforeDelivery: boolean;
  errors?: Record<string, string>;
  selectedAddressId?: string;
  onNameChange: (value: string) => void;
  onShippingPhoneChange: (value: string) => void;
  onAddressChange: (patch: Partial<StructuredAddress>) => void;
  onAddressSelect: (address: Address) => void;
  onIsRecipientChange: (value: boolean) => void;
  onCallBeforeDeliveryChange: (value: boolean) => void;
}

const inputClass = (hasError: boolean) =>
  `w-full h-[48px] px-4 rounded-xl border bg-white transition-all outline-none text-[13.5px] placeholder:text-gray-400 ${
    hasError ? "border-red-400 focus:border-red-500" : "border-gray-100 focus:border-[#EE2B5B]"
  }`;

export const RecipientForm: React.FC<RecipientFormProps> = ({
  name,
  shippingPhone,
  address,
  isRecipient,
  callBeforeDelivery,
  errors = {},
  selectedAddressId,
  onNameChange,
  onShippingPhoneChange,
  onAddressChange,
  onAddressSelect,
  onIsRecipientChange,
  onCallBeforeDeliveryChange,
}) => {
  return (
    <section className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2.5">
          <Truck className="w-5 h-5 text-[#EE2B5B]" />
          <h2 className="text-[17px] font-bold text-gray-800">Người nhận hoa</h2>
        </div>
        <label className="flex items-center gap-2 text-[13px] font-semibold text-gray-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isRecipient}
            onChange={(e) => onIsRecipientChange(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 accent-[#EE2B5B]"
          />
          Tôi là người nhận
        </label>
      </div>

      <div className="space-y-6">
        <AddressSelector selectedAddressId={selectedAddressId} onAddressSelect={onAddressSelect} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-[13px] font-bold text-gray-700 mb-1.5 block">Tên người nhận</label>
            <input
              type="text"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Họ và tên người nhận"
              className={inputClass(!!errors.name)}
            />
            {errors.name && <p className="text-[11px] text-red-500 mt-1 font-medium">{errors.name}</p>}
          </div>
          <div>
            <label className="text-[13px] font-bold text-gray-700 mb-1.5 block">Số điện thoại người nhận</label>
            <input
              type="tel"
              value={shippingPhone}
              onChange={(e) => onShippingPhoneChange(e.target.value)}
              placeholder="Ví dụ: 0901234567"
              className={inputClass(!!errors.shippingPhone)}
            />
            {errors.shippingPhone && (
              <p className="text-[11px] text-red-500 mt-1 font-medium">{errors.shippingPhone}</p>
            )}
          </div>
        </div>

        <AddressFields address={address} errors={errors} onChange={onAddressChange} />

        <label className="flex items-start gap-3 p-3 rounded-xl bg-[#F9F9F9] border border-gray-100 cursor-pointer">
          <input
            type="checkbox"
            checked={callBeforeDelivery}
            onChange={(e) => onCallBeforeDeliveryChange(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-gray-300 accent-[#EE2B5B]"
          />
          <span className="text-[13px] text-gray-700">
            <span className="font-semibold flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-[#EE2B5B]" /> Gọi cho người nhận trước khi giao
            </span>
            <span className="text-gray-500 block mt-0.5">
              Bỏ chọn nếu bạn muốn tạo bất ngờ — shop sẽ chỉ gọi khi không tìm được địa chỉ.
            </span>
          </span>
        </label>
      </div>
    </section>
  );
};
