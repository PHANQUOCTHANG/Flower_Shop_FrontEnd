import React from "react";
import { Mail, FileText } from "lucide-react";
import { CARD_MESSAGE_TEMPLATES, CHECKOUT_CONFIG } from "../constants/checkoutConfig";

interface CardMessageSectionProps {
  cardMessage: string;
  note: string;
  errors?: Record<string, string>;
  onCardMessageChange: (value: string) => void;
  onNoteChange: (value: string) => void;
}

export const CardMessageSection: React.FC<CardMessageSectionProps> = ({
  cardMessage,
  note,
  errors = {},
  onCardMessageChange,
  onNoteChange,
}) => {
  const max = CHECKOUT_CONFIG.CARD_MESSAGE_MAX;
  return (
    <section className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-gray-100 space-y-6">
      <div>
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <Mail className="w-5 h-5 text-[#EE2B5B]" />
            <h2 className="text-[17px] font-bold text-gray-800">Lời nhắn trên thiệp</h2>
          </div>
          <span className="text-[11px] text-gray-400 font-medium">
            {cardMessage.length}/{max}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          {CARD_MESSAGE_TEMPLATES.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => onCardMessageChange(t.text)}
              className="px-3 py-1.5 rounded-full border border-gray-200 text-[12px] font-semibold text-gray-600 hover:border-[#EE2B5B] hover:text-[#EE2B5B] transition-colors"
            >
              {t.label}
            </button>
          ))}
        </div>

        <textarea
          rows={4}
          value={cardMessage}
          maxLength={max}
          onChange={(e) => onCardMessageChange(e.target.value)}
          placeholder="Shop sẽ viết tay lời nhắn này lên thiệp đi kèm (miễn phí). Để trống nếu không cần thiệp."
          className={`w-full p-4 rounded-xl border bg-[#F9F9F9] transition-all outline-none text-[13.5px] resize-none placeholder:text-gray-400 ${
            errors.cardMessage ? "border-red-400 focus:border-red-500" : "border-gray-100 focus:border-[#EE2B5B]"
          }`}
        />
        {errors.cardMessage && <p className="text-[11px] text-red-500 mt-1 font-medium">{errors.cardMessage}</p>}
      </div>

      <div>
        <label className="text-[13px] font-bold text-gray-700 mb-1.5 flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#EE2B5B]" />
          Ghi chú cho shop (tuỳ chọn)
        </label>
        <textarea
          rows={2}
          value={note}
          maxLength={CHECKOUT_CONFIG.NOTE_MAX}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder="Ví dụ: giao trước 9h, không dùng hoa ly, gọi bảo vệ toà nhà..."
          className={`w-full p-4 rounded-xl border bg-[#F9F9F9] transition-all outline-none text-[13.5px] resize-none placeholder:text-gray-400 ${
            errors.note ? "border-red-400 focus:border-red-500" : "border-gray-100 focus:border-[#EE2B5B]"
          }`}
        />
        {errors.note && <p className="text-[11px] text-red-500 mt-1 font-medium">{errors.note}</p>}
      </div>
    </section>
  );
};
