import React from "react";
import { CalendarClock, Zap } from "lucide-react";
import type { DeliveryDayInfo } from "@/types/order";
import { formatCurrency } from "@/utils/format";

interface DeliveryTimeSectionProps {
  days: DeliveryDayInfo[];
  isLoading: boolean;
  deliveryDate: string;
  deliverySlot: string;
  error?: string;
  onDateChange: (date: string) => void;
  onSlotChange: (slotId: string) => void;
}

const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

const formatDay = (dateKey: string, todayKey: string) => {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const weekday = dateKey === todayKey ? "Hôm nay" : WEEKDAYS[dt.getDay()];
  return { weekday, dayMonth: `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}` };
};

const todayKey = () => {
  const now = new Date();
  // Theo giờ VN (UTC+7)
  const vn = new Date(now.getTime() + (7 * 60 + now.getTimezoneOffset()) * 60_000);
  return `${vn.getFullYear()}-${String(vn.getMonth() + 1).padStart(2, "0")}-${String(vn.getDate()).padStart(2, "0")}`;
};

export const DeliveryTimeSection: React.FC<DeliveryTimeSectionProps> = ({
  days,
  isLoading,
  deliveryDate,
  deliverySlot,
  error,
  onDateChange,
  onSlotChange,
}) => {
  const today = todayKey();
  const selectedDay = days.find((d) => d.date === deliveryDate);

  return (
    <section className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-gray-100">
      <div className="flex items-center gap-2.5 mb-5">
        <CalendarClock className="w-5 h-5 text-[#EE2B5B]" />
        <h2 className="text-[17px] font-bold text-gray-800">Thời gian giao hoa</h2>
      </div>

      {isLoading ? (
        <div className="flex gap-2 animate-pulse">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 w-20 rounded-xl bg-gray-100" />
          ))}
        </div>
      ) : days.length === 0 ? (
        <p className="text-sm text-gray-500">Shop tạm thời chưa nhận lịch giao. Vui lòng liên hệ hỗ trợ.</p>
      ) : (
        <>
          {/* Ngày */}
          <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
            {days.map((day) => {
              const { weekday, dayMonth } = formatDay(day.date, today);
              const active = day.date === deliveryDate;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => onDateChange(day.date)}
                  className={`shrink-0 w-[84px] py-2.5 rounded-xl border text-center transition-all ${
                    active
                      ? "bg-[#EE2B5B] border-[#EE2B5B] text-white shadow-md shadow-[#EE2B5B]/20"
                      : "bg-white border-gray-200 text-gray-700 hover:border-[#EE2B5B]"
                  }`}
                >
                  <span className="block text-[11px] font-semibold uppercase opacity-80">{weekday}</span>
                  <span className="block text-[15px] font-black">{dayMonth}</span>
                  {day.isPeakDay && (
                    <span className={`block text-[9px] font-bold mt-0.5 ${active ? "text-white/90" : "text-amber-600"}`}>
                      {day.peakLabel || "Ngày lễ"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Khung giờ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            {selectedDay?.slots.map((slot) => {
              const active = slot.id === deliverySlot;
              return (
                <label
                  key={slot.id}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all ${
                    !slot.available
                      ? "opacity-50 cursor-not-allowed bg-gray-50 border-gray-100"
                      : active
                        ? "bg-[#FFF4F6] border-[#EE2B5B] cursor-pointer"
                        : "bg-white border-gray-200 hover:border-gray-300 cursor-pointer"
                  }`}
                >
                  <input
                    type="radio"
                    name="delivery-slot"
                    disabled={!slot.available}
                    checked={active}
                    onChange={() => onSlotChange(slot.id)}
                    className="w-4 h-4 accent-[#EE2B5B]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-bold text-gray-800 flex items-center gap-1.5">
                      {slot.label}
                      {slot.isExpress && <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />}
                    </p>
                    <p className="text-[12px] text-gray-500">
                      {slot.available
                        ? slot.surcharge
                          ? `Phụ thu ${formatCurrency(slot.surcharge)}`
                          : "Không phụ thu"
                        : slot.reason || "Không còn nhận"}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
          {selectedDay?.isPeakDay && (
            <p className="text-[12px] text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mt-3">
              {selectedDay.peakLabel || "Ngày lễ"}: có thể áp dụng phụ thu — số tiền chính xác hiển thị ở phần tổng kết.
            </p>
          )}
        </>
      )}
      {error && <p className="text-[11px] text-red-500 mt-2 font-medium">{error}</p>}
    </section>
  );
};
