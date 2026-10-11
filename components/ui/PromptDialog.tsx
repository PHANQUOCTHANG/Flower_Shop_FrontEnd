"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";

interface PromptDialogProps {
  isOpen: boolean;
  title: string;
  message?: string;
  label?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  isLoading?: boolean;
  type?: "danger" | "warning" | "info";
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

// Hộp thoại nhập một đoạn văn bản (vd. lý do huỷ đơn, ghi chú thanh toán)
export const PromptDialog: React.FC<PromptDialogProps> = (props) => {
  if (!props.isOpen) return null;
  // Remount khi mở lại để ô nhập luôn trống (không cần setState trong effect)
  return <PromptDialogBody key="open" {...props} />;
};

const PromptDialogBody: React.FC<PromptDialogProps> = ({
  title,
  message,
  label = "Nội dung",
  placeholder,
  confirmLabel = "Xác nhận",
  cancelLabel = "Hủy",
  required = true,
  minLength = 3,
  maxLength = 500,
  isLoading = false,
  type = "warning",
  onConfirm,
  onCancel,
}) => {
  const [value, setValue] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isLoading, onCancel]);

  const trimmed = value.trim();
  const invalid = required && trimmed.length < minLength;
  const buttonClass =
    type === "danger"
      ? "bg-red-500 hover:bg-red-600"
      : type === "info"
        ? "bg-blue-500 hover:bg-blue-600"
        : "bg-amber-500 hover:bg-amber-600";

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prompt-dialog-title"
    >
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 id="prompt-dialog-title" className="text-base font-black text-slate-900">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4 space-y-3">
          {message && <p className="text-sm text-slate-600">{message}</p>}
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
            {label}
            <textarea
              autoFocus
              value={value}
              maxLength={maxLength}
              onChange={(e) => setValue(e.target.value)}
              placeholder={placeholder}
              rows={3}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-slate-400 resize-none"
            />
          </label>
          <p className="text-[11px] text-slate-400 text-right">
            {trimmed.length}/{maxLength}
          </p>
        </div>
        <div className="flex gap-3 px-5 py-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold hover:bg-slate-200 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(trimmed)}
            disabled={isLoading || invalid}
            className={`flex-1 py-2.5 rounded-xl text-white text-sm font-bold disabled:opacity-50 ${buttonClass}`}
          >
            {isLoading ? "Đang xử lý..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
