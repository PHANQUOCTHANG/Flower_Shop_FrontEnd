"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import type { Coupon, CouponInput, CouponType } from "../services/couponService";

interface CouponModalProps {
  coupon?: Coupon | null;
  isSaving: boolean;
  onSubmit: (data: CouponInput) => Promise<void>;
  onClose: () => void;
}

const inputClass =
  "w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#13ec5b] focus:ring-1 focus:ring-[#13ec5b]";

// ISO → giá trị cho <input type="datetime-local"> theo giờ máy
const toLocalInput = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const TYPE_LABEL: Record<CouponType, string> = {
  PERCENTAGE: "Giảm theo %",
  FIXED_AMOUNT: "Giảm số tiền cố định",
  FREE_SHIPPING: "Miễn phí giao hàng",
};

export function CouponModal({ coupon, isSaving, onSubmit, onClose }: CouponModalProps) {
  const [code, setCode] = useState(coupon?.code ?? "");
  const [description, setDescription] = useState(coupon?.description ?? "");
  const [type, setType] = useState<CouponType>(coupon?.type ?? "PERCENTAGE");
  const [value, setValue] = useState(coupon ? String(Number(coupon.value)) : "");
  const [maxDiscount, setMaxDiscount] = useState(coupon?.maxDiscount != null ? String(Number(coupon.maxDiscount)) : "");
  const [minOrderValue, setMinOrderValue] = useState(coupon?.minOrderValue != null ? String(Number(coupon.minOrderValue)) : "");
  const [startDate, setStartDate] = useState(toLocalInput(coupon?.startDate) || toLocalInput(new Date().toISOString()));
  const [endDate, setEndDate] = useState(toLocalInput(coupon?.endDate));
  const [usageLimit, setUsageLimit] = useState(coupon?.usageLimit != null ? String(coupon.usageLimit) : "");
  const [perUserLimit, setPerUserLimit] = useState(String(coupon?.perUserLimit ?? 1));
  const [firstOrderOnly, setFirstOrderOnly] = useState(coupon?.firstOrderOnly ?? false);
  const [excludeSaleItems, setExcludeSaleItems] = useState(coupon?.excludeSaleItems ?? false);
  const [isActive, setIsActive] = useState(coupon?.isActive ?? true);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const normalizedCode = code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,30}$/.test(normalizedCode)) return setError("Mã 3–30 ký tự, chỉ chữ, số, gạch ngang/gạch dưới");
    const v = Number(value);
    if (type === "PERCENTAGE" && (v <= 0 || v > 100)) return setError("Phần trăm giảm phải trong khoảng 1–100");
    if (type === "FIXED_AMOUNT" && v <= 0) return setError("Số tiền giảm phải lớn hơn 0");
    if (!startDate || !endDate) return setError("Vui lòng chọn thời gian áp dụng");
    if (new Date(endDate) <= new Date(startDate)) return setError("Ngày kết thúc phải sau ngày bắt đầu");

    try {
      await onSubmit({
        code: normalizedCode,
        description: description.trim() || null,
        type,
        value: type === "FREE_SHIPPING" ? 0 : v,
        maxDiscount: type === "PERCENTAGE" && maxDiscount !== "" ? Number(maxDiscount) : null,
        minOrderValue: minOrderValue === "" ? null : Number(minOrderValue),
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        usageLimit: usageLimit === "" ? null : Number(usageLimit),
        perUserLimit: Math.max(1, Number(perUserLimit) || 1),
        firstOrderOnly,
        excludeSaleItems,
        isActive,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-lg font-black text-slate-900">{coupon ? "Sửa mã giảm giá" : "Tạo mã giảm giá"}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-200">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {error && <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Mã</label>
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={`${inputClass} font-mono uppercase`} placeholder="VD: HOA20" required />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Loại</label>
              <select value={type} onChange={(e) => setType(e.target.value as CouponType)} className={inputClass}>
                {(Object.keys(TYPE_LABEL) as CouponType[]).map((t) => (
                  <option key={t} value={t}>{TYPE_LABEL[t]}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Mô tả (hiển thị nội bộ)</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={255} className={inputClass} placeholder="Ví dụ: Khuyến mãi 8/3 cho khách mới" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {type !== "FREE_SHIPPING" && (
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700">{type === "PERCENTAGE" ? "Phần trăm giảm (%)" : "Số tiền giảm (đ)"}</label>
                <input type="number" min={0} step={type === "PERCENTAGE" ? 1 : 1000} value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} required />
              </div>
            )}
            {type === "PERCENTAGE" && (
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700">Giảm tối đa (đ)</label>
                <input type="number" min={0} step={1000} value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} className={inputClass} placeholder="Không giới hạn" />
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Đơn tối thiểu (đ)</label>
              <input type="number" min={0} step={10000} value={minOrderValue} onChange={(e) => setMinOrderValue(e.target.value)} className={inputClass} placeholder="Không yêu cầu" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Bắt đầu</label>
              <input type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputClass} required />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Kết thúc</label>
              <input type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputClass} required />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Tổng lượt dùng</label>
              <input type="number" min={1} value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} className={inputClass} placeholder="Không giới hạn" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Lượt dùng mỗi khách</label>
              <input type="number" min={1} max={100} value={perUserLimit} onChange={(e) => setPerUserLimit(e.target.value)} className={inputClass} required />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 p-3 rounded-xl bg-slate-50">
              <input type="checkbox" checked={firstOrderOnly} onChange={(e) => setFirstOrderOnly(e.target.checked)} className="accent-[#13ec5b] w-4 h-4" />
              Chỉ đơn đầu tiên
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 p-3 rounded-xl bg-slate-50">
              <input type="checkbox" checked={excludeSaleItems} onChange={(e) => setExcludeSaleItems(e.target.checked)} className="accent-[#13ec5b] w-4 h-4" />
              Không áp cho hàng sale
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 p-3 rounded-xl bg-slate-50">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-[#13ec5b] w-4 h-4" />
              Đang kích hoạt
            </label>
          </div>
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-700 hover:bg-white">
            Huỷ
          </button>
          <button type="submit" disabled={isSaving} className="flex-1 py-2.5 rounded-xl bg-slate-900 text-[#13ec5b] text-sm font-bold disabled:opacity-50">
            {isSaving ? "Đang lưu..." : coupon ? "Cập nhật" : "Tạo mã"}
          </button>
        </div>
      </form>
    </div>
  );
}
