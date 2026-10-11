"use client";
import { forwardRef } from "react";
import { ToggleLeft, PackageCheck } from "lucide-react";

import { SectionHeading } from "./SectionHeading";

interface StatusSectionProps {
  status: "active" | "hidden" | "draft";
  onStatusChange: (value: "active" | "hidden" | "draft") => void;
  // GĐ3: còn hàng / tồn kho
  isAvailable?: boolean;
  onIsAvailableChange?: (value: boolean) => void;
  stockQuantity?: string;
  onStockQuantityChange?: (value: string) => void;
}

const StatusSection = forwardRef<HTMLDivElement, StatusSectionProps>(
  ({ status, onStatusChange, isAvailable = true, onIsAvailableChange, stockQuantity = "", onStockQuantityChange }, ref) => {
    const statuses = [
      { value: "active", label: "Hoạt động", icon: "✓", color: "text-green-600" },
      { value: "hidden", label: "Ẩn", icon: "ⓘ", color: "text-slate-600" },
      { value: "draft", label: "Nháp", icon: "✎", color: "text-amber-600" },
    ] as const;

    return (
      <section ref={ref} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div>
          <SectionHeading icon={ToggleLeft} title="Trạng thái" />
          <div className="space-y-3">
            {statuses.map((s) => (
              <label key={s.value} className="flex items-center cursor-pointer hover:bg-slate-50 p-3 rounded-lg transition-colors">
                <input
                  type="radio"
                  name="status"
                  value={s.value}
                  checked={status === s.value}
                  onChange={(e) => onStatusChange(e.target.value as "active" | "hidden" | "draft")}
                  className="w-4 h-4 accent-[#13ec5b] cursor-pointer"
                />
                <span className={`ml-3 font-medium ${s.color}`}>{s.icon}</span>
                <span className="ml-2 text-sm font-medium text-slate-700">{s.label}</span>
              </label>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-4">Chỉ sản phẩm trạng thái &quot;Hoạt động&quot; mới hiển thị cho khách hàng</p>
        </div>

        {onIsAvailableChange && (
          <div className="border-t border-slate-100 pt-5">
            <SectionHeading icon={PackageCheck} title="Còn hàng & tồn kho" />
            <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 cursor-pointer">
              <span className="text-sm font-medium text-slate-700">
                Còn hàng
                <span className="block text-xs text-slate-400 font-normal">Tắt để khách thấy &quot;Tạm hết hàng&quot; nhưng vẫn xem được sản phẩm</span>
              </span>
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => onIsAvailableChange(e.target.checked)}
                className="w-5 h-5 accent-[#13ec5b] cursor-pointer"
              />
            </label>
            <div className="mt-3">
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Tồn kho (tuỳ chọn)</label>
              <input
                type="number"
                min={0}
                step={1}
                value={stockQuantity}
                onChange={(e) => onStockQuantityChange?.(e.target.value)}
                placeholder="Để trống = không giới hạn"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#13ec5b] focus:ring-1 focus:ring-[#13ec5b] outline-none transition-colors"
              />
              <p className="text-xs text-slate-500 mt-1.5">
                Khi nhập số, hệ thống tự trừ khi khách đặt và hoàn lại khi đơn bị huỷ; về 0 sẽ hiển thị hết hàng.
              </p>
            </div>
          </div>
        )}
      </section>
    );
  },
);

StatusSection.displayName = "StatusSection";

export default StatusSection;
