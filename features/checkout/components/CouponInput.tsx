import React from "react";
import { Ticket, X, Check } from "lucide-react";

interface CouponInputProps {
  value: string;
  appliedCode: string;
  isValid: boolean;
  error?: string;
  isChecking?: boolean;
  onChange: (value: string) => void;
  onApply: () => void;
  onRemove: () => void;
}

export const CouponInput: React.FC<CouponInputProps> = ({
  value,
  appliedCode,
  isValid,
  error,
  isChecking,
  onChange,
  onApply,
  onRemove,
}) => {
  const applied = !!appliedCode && isValid;
  return (
    <div className="space-y-2">
      <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
        <Ticket className="w-3.5 h-3.5 text-[#EE2B5B]" /> Mã giảm giá
      </label>
      {applied ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
          <span className="text-[13px] font-bold text-emerald-700 flex items-center gap-1.5 font-mono">
            <Check className="w-4 h-4" /> {appliedCode}
          </span>
          <button type="button" onClick={onRemove} className="text-emerald-700 hover:text-red-500" aria-label="Bỏ mã">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onApply();
          }}
        >
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            placeholder="Nhập mã"
            className={`flex-1 h-[42px] px-3 rounded-xl border bg-white text-[13px] font-mono uppercase outline-none ${
              error ? "border-red-300 focus:border-red-400" : "border-gray-200 focus:border-[#EE2B5B]"
            }`}
          />
          <button
            type="submit"
            disabled={!value.trim() || isChecking}
            className="h-[42px] px-4 rounded-xl bg-gray-900 text-white text-[12px] font-bold disabled:opacity-40"
          >
            {isChecking ? "..." : "Áp dụng"}
          </button>
        </form>
      )}
      {error && !applied && <p className="text-[11px] text-red-500 font-medium">{error}</p>}
    </div>
  );
};
