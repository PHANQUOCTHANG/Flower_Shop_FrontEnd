import React from "react";

interface StatusBadgeProps {
  label: string;
  type?: "payment" | "status" | "method";
}

const paymentStyles: Record<string, string> = {
  paid: "bg-green-100 text-green-700",
  unpaid: "bg-red-100 text-red-700",
  refunded: "bg-purple-100 text-purple-700",
};

const statusStyles: Record<string, string> = {
  pending_payment: "bg-amber-100 text-amber-700",
  pending: "bg-orange-100 text-orange-700",
  processing: "bg-blue-100 text-blue-700",
  shipping: "bg-indigo-100 text-indigo-700",
  completed: "bg-primary/10 text-green-700",
  cancelled: "bg-slate-100 text-slate-600",
};

const methodStyles: Record<string, string> = {
  bank: "bg-blue-50 text-blue-600 border border-blue-100",
  wallet: "bg-purple-50 text-purple-600 border border-purple-100",
  vnpay: "bg-sky-50 text-sky-700 border border-sky-100",
  zalopay: "bg-cyan-50 text-cyan-700 border border-cyan-100",
  cod: "bg-orange-50 text-orange-600 border border-orange-100",
};

export const paymentLabels: Record<string, string> = {
  paid: "Đã thanh toán",
  unpaid: "Chưa thanh toán",
  refunded: "Đã hoàn tiền",
};

export const statusLabels: Record<string, string> = {
  pending_payment: "Chờ thanh toán",
  pending: "Chờ xác nhận",
  processing: "Đang xử lý",
  shipping: "Đang giao",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
};

export const methodLabels: Record<string, string> = {
  bank: "Chuyển khoản",
  wallet: "Ví điện tử",
  vnpay: "VNPay",
  zalopay: "ZaloPay",
  cod: "Tiền mặt (COD)",
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  type = "status",
}) => {
  const displayLabel =
    type === "payment"
      ? paymentLabels[label] || label
      : type === "method"
        ? methodLabels[label] || label
        : statusLabels[label] || label;

  const styleClass =
    type === "payment"
      ? paymentStyles[label]
      : type === "method"
        ? methodStyles[label]
        : statusStyles[label];

  const finalStyle = styleClass || "bg-slate-100 text-slate-600";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${finalStyle}`}
    >
      {displayLabel}
    </span>
  );
};


