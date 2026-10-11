import React from "react";
import { UserRound, EyeOff } from "lucide-react";

interface SenderSectionProps {
  senderName: string;
  senderPhone: string;
  isAnonymous: boolean;
  errors?: Record<string, string>;
  onSenderNameChange: (value: string) => void;
  onSenderPhoneChange: (value: string) => void;
  onIsAnonymousChange: (value: boolean) => void;
}

const inputClass = (hasError: boolean) =>
  `w-full h-[48px] px-4 rounded-xl border bg-white transition-all outline-none text-[13.5px] placeholder:text-gray-400 ${
    hasError ? "border-red-400 focus:border-red-500" : "border-gray-100 focus:border-[#EE2B5B]"
  }`;

// Người đặt hoa (khác người nhận khi tặng) — shop liên hệ người đặt khi có vấn đề về đơn
export const SenderSection: React.FC<SenderSectionProps> = ({
  senderName,
  senderPhone,
  isAnonymous,
  errors = {},
  onSenderNameChange,
  onSenderPhoneChange,
  onIsAnonymousChange,
}) => {
  return (
    <section className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-gray-100">
      <div className="flex items-center gap-2.5 mb-5">
        <UserRound className="w-5 h-5 text-[#EE2B5B]" />
        <h2 className="text-[17px] font-bold text-gray-800">Người đặt hoa</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-[13px] font-bold text-gray-700 mb-1.5 block">Tên người đặt</label>
          <input
            type="text"
            value={senderName}
            onChange={(e) => onSenderNameChange(e.target.value)}
            placeholder="Tên của bạn"
            className={inputClass(false)}
          />
        </div>
        <div>
          <label className="text-[13px] font-bold text-gray-700 mb-1.5 block">Số điện thoại liên hệ</label>
          <input
            type="tel"
            value={senderPhone}
            onChange={(e) => onSenderPhoneChange(e.target.value)}
            placeholder="Shop gọi số này khi cần xác nhận đơn"
            className={inputClass(!!errors.senderPhone)}
          />
          {errors.senderPhone && <p className="text-[11px] text-red-500 mt-1 font-medium">{errors.senderPhone}</p>}
        </div>
      </div>

      <label className="mt-4 flex items-start gap-3 p-3 rounded-xl bg-[#F9F9F9] border border-gray-100 cursor-pointer">
        <input
          type="checkbox"
          checked={isAnonymous}
          onChange={(e) => onIsAnonymousChange(e.target.checked)}
          className="mt-0.5 w-4 h-4 rounded border-gray-300 accent-[#EE2B5B]"
        />
        <span className="text-[13px] text-gray-700">
          <span className="font-semibold flex items-center gap-1.5">
            <EyeOff className="w-3.5 h-3.5 text-[#EE2B5B]" /> Giao ẩn danh
          </span>
          <span className="text-gray-500 block mt-0.5">
            Người giao sẽ không tiết lộ tên và số điện thoại của bạn cho người nhận.
          </span>
        </span>
      </label>
    </section>
  );
};
