import React from "react";

// Bước tiếp theo hợp lệ theo state machine ở backend:
// pending → processing → shipping → completed
const NEXT_STEP: Record<string, { status: string; label: string; className: string }> = {
  pending: {
    status: "processing",
    label: "Xác nhận",
    className: "bg-[#13ec5b] text-[#102216]",
  },
  processing: {
    status: "shipping",
    label: "Giao hàng",
    className: "bg-blue-500 text-white",
  },
  shipping: {
    status: "completed",
    label: "Hoàn tất",
    className: "bg-emerald-600 text-white",
  },
};

interface OrderActionButtonsProps {
  orderId: string;
  status: string;
  onStatusUpdate: (orderId: string, status: string) => void;
  size?: "sm" | "md";
  revealOnHover?: boolean;
  disabled?: boolean;
}

export const getNextOrderStep = (status: string) => NEXT_STEP[status] ?? null;

export const OrderActionButtons: React.FC<OrderActionButtonsProps> = ({
  orderId,
  status,
  onStatusUpdate,
  size = "sm",
  revealOnHover = false,
  disabled = false,
}) => {
  const next = NEXT_STEP[status];
  if (!next) return null;

  const sizeClass =
    size === "sm"
      ? "text-[10px] px-3 py-1.5 rounded-lg"
      : "flex-1 py-2 rounded-lg text-sm";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onStatusUpdate(orderId, next.status)}
      className={`${next.className} ${sizeClass} font-black uppercase shadow-sm hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
        revealOnHover ? "opacity-0 group-hover:opacity-100" : ""
      }`}
    >
      {next.label}
    </button>
  );
};
