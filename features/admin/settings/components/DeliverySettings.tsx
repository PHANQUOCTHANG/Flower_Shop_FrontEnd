"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CalendarClock, Save, Plus, Trash2, Truck, ExternalLink } from "lucide-react";
import type { DeliveryConfig, DeliverySlotConfig, PeakDayConfig, ShippingConfig } from "../types/settings.types";

interface DeliverySettingsProps {
  delivery?: DeliveryConfig;
  shipping?: ShippingConfig;
  onSaveDelivery: (data: DeliveryConfig) => void;
  onSaveShipping: (data: ShippingConfig) => void;
  saving: boolean;
}

const DEFAULT_DELIVERY: DeliveryConfig = {
  slots: [],
  sameDayCutoff: "16:00",
  minLeadHours: 2,
  maxDaysAhead: 14,
  holidays: [],
  peakDays: [],
};

const inputClass =
  "w-full px-3 py-2.5 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#13ec5b]/20 focus:border-[#13ec5b] outline-none transition-all text-sm";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 30) || `slot-${Date.now()}`;

export default function DeliverySettings({ delivery, shipping, onSaveDelivery, onSaveShipping, saving }: DeliverySettingsProps) {
  const [form, setForm] = useState<DeliveryConfig>({ ...DEFAULT_DELIVERY, ...(delivery ?? {}) });
  const [ship, setShip] = useState<ShippingConfig>({
    defaultFee: shipping?.defaultFee ?? null,
    freeShippingThreshold: shipping?.freeShippingThreshold ?? null,
  });
  const [error, setError] = useState("");

  const updateSlot = (index: number, patch: Partial<DeliverySlotConfig>) =>
    setForm((prev) => ({ ...prev, slots: prev.slots.map((s, i) => (i === index ? { ...s, ...patch } : s)) }));

  const addSlot = () =>
    setForm((prev) => ({
      ...prev,
      slots: [...prev.slots, { id: `slot-${prev.slots.length + 1}`, label: "", start: "08:00", end: "11:00", surcharge: 0, isExpress: false }],
    }));

  const updatePeak = (index: number, patch: Partial<PeakDayConfig>) =>
    setForm((prev) => ({ ...prev, peakDays: prev.peakDays.map((p, i) => (i === index ? { ...p, ...patch } : p)) }));

  const submitDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.slots.length === 0) return setError("Cần ít nhất một khung giờ giao");
    for (const s of form.slots) {
      if (!s.label.trim()) return setError("Khung giờ nào cũng cần tên hiển thị");
      if (s.start >= s.end) return setError(`Khung "${s.label}": giờ bắt đầu phải trước giờ kết thúc`);
    }
    const ids = form.slots.map((s) => s.id);
    if (new Set(ids).size !== ids.length) return setError("Mã khung giờ bị trùng");
    onSaveDelivery({
      ...form,
      slots: form.slots.map((s) => ({ ...s, id: s.id || slugify(s.label), surcharge: Number(s.surcharge) || 0 })),
      holidays: form.holidays.filter(Boolean),
      peakDays: form.peakDays.filter((p) => p.date),
    });
  };

  const submitShipping = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveShipping(ship);
  };

  return (
    <div className="space-y-12">
      {/* Khung giờ giao */}
      <form onSubmit={submitDelivery} className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <CalendarClock size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Khung giờ giao hoa</h3>
              <p className="text-xs text-slate-400">Khách chọn ngày + khung giờ khi đặt. Khung đã qua giờ chốt sẽ tự ẩn.</p>
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-slate-900 text-[#13ec5b] px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-800 transition-all disabled:opacity-50"
          >
            <Save size={18} /> {saving ? "ĐANG LƯU..." : "LƯU"}
          </button>
        </div>

        {error && <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Giờ chốt đơn giao trong ngày</label>
            <input type="time" value={form.sameDayCutoff} onChange={(e) => setForm({ ...form, sameDayCutoff: e.target.value })} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Thời gian chuẩn bị tối thiểu (giờ)</label>
            <input type="number" min={0} max={72} value={form.minLeadHours} onChange={(e) => setForm({ ...form, minLeadHours: Number(e.target.value) })} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Đặt trước tối đa (ngày)</label>
            <input type="number" min={1} max={60} value={form.maxDaysAhead} onChange={(e) => setForm({ ...form, maxDaysAhead: Number(e.target.value) })} className={inputClass} />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-slate-700">Các khung giờ</p>
            <button type="button" onClick={addSlot} className="text-xs font-bold text-[#0d8a36] flex items-center gap-1 hover:underline">
              <Plus size={14} /> Thêm khung giờ
            </button>
          </div>
          <div className="space-y-2">
            {form.slots.map((slot, i) => (
              <div key={i} className="grid grid-cols-2 md:grid-cols-12 gap-2 items-center bg-slate-50 border border-slate-100 rounded-xl p-3">
                <input
                  value={slot.label}
                  onChange={(e) => updateSlot(i, { label: e.target.value, id: slot.id.startsWith("slot-") ? slugify(e.target.value) : slot.id })}
                  placeholder="Tên hiển thị (vd: Sáng 8h–11h)"
                  className={`${inputClass} col-span-2 md:col-span-4`}
                />
                <input type="time" value={slot.start} onChange={(e) => updateSlot(i, { start: e.target.value })} className={`${inputClass} md:col-span-2`} />
                <input type="time" value={slot.end} onChange={(e) => updateSlot(i, { end: e.target.value })} className={`${inputClass} md:col-span-2`} />
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={slot.surcharge ?? 0}
                  onChange={(e) => updateSlot(i, { surcharge: Number(e.target.value) })}
                  placeholder="Phụ thu"
                  className={`${inputClass} md:col-span-2`}
                  title="Phụ thu (đ)"
                />
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 md:col-span-1">
                  <input type="checkbox" checked={!!slot.isExpress} onChange={(e) => updateSlot(i, { isExpress: e.target.checked })} className="accent-[#13ec5b]" />
                  Hoả tốc
                </label>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, slots: p.slots.filter((_, j) => j !== i) }))}
                  className="text-red-500 hover:bg-red-50 rounded-lg p-2 justify-self-end md:col-span-1"
                  aria-label="Xoá khung giờ"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {form.slots.length === 0 && <p className="text-sm text-slate-400">Chưa có khung giờ nào.</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-700">Ngày nghỉ (không nhận giao)</p>
            {form.holidays.map((d, i) => (
              <div key={i} className="flex gap-2">
                <input type="date" value={d} onChange={(e) => setForm((p) => ({ ...p, holidays: p.holidays.map((x, j) => (j === i ? e.target.value : x)) }))} className={inputClass} />
                <button type="button" onClick={() => setForm((p) => ({ ...p, holidays: p.holidays.filter((_, j) => j !== i) }))} className="text-red-500 p-2">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setForm((p) => ({ ...p, holidays: [...p.holidays, ""] }))} className="text-xs font-bold text-[#0d8a36] flex items-center gap-1 hover:underline">
              <Plus size={14} /> Thêm ngày nghỉ
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-700">Ngày lễ phụ thu (8/3, 20/10, Valentine...)</p>
            {form.peakDays.map((p, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center">
                <input type="date" value={p.date} onChange={(e) => updatePeak(i, { date: e.target.value })} className={`${inputClass} col-span-4`} />
                <input value={p.label ?? ""} onChange={(e) => updatePeak(i, { label: e.target.value })} placeholder="Tên" className={`${inputClass} col-span-3`} />
                <input type="number" min={0} max={100} value={p.surchargePercent ?? ""} onChange={(e) => updatePeak(i, { surchargePercent: e.target.value === "" ? undefined : Number(e.target.value) })} placeholder="%" className={`${inputClass} col-span-2`} title="Phụ thu theo % tạm tính" />
                <input type="number" min={0} step={1000} value={p.surchargeAmount ?? ""} onChange={(e) => updatePeak(i, { surchargeAmount: e.target.value === "" ? undefined : Number(e.target.value) })} placeholder="đ" className={`${inputClass} col-span-2`} title="Phụ thu cố định (đ)" />
                <button type="button" onClick={() => setForm((f) => ({ ...f, peakDays: f.peakDays.filter((_, j) => j !== i) }))} className="text-red-500 p-2 col-span-1 justify-self-end">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setForm((f) => ({ ...f, peakDays: [...f.peakDays, { date: "", label: "" }] }))} className="text-xs font-bold text-[#0d8a36] flex items-center gap-1 hover:underline">
              <Plus size={14} /> Thêm ngày lễ
            </button>
          </div>
        </div>
      </form>

      {/* Phí giao hàng */}
      <form onSubmit={submitShipping} className="space-y-6 border-t border-slate-100 pt-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Truck size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Phí giao hàng</h3>
              <p className="text-xs text-slate-400">Phí theo quận/tỉnh cấu hình ở trang Vận chuyển; dưới đây là phí mặc định và mốc miễn phí.</p>
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-slate-900 text-[#13ec5b] px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-800 transition-all disabled:opacity-50"
          >
            <Save size={18} /> {saving ? "ĐANG LƯU..." : "LƯU"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Phí mặc định khi không khớp vùng nào (đ)</label>
            <input
              type="number"
              min={0}
              step={1000}
              value={ship.defaultFee ?? ""}
              onChange={(e) => setShip({ ...ship, defaultFee: e.target.value === "" ? null : Number(e.target.value) })}
              placeholder="Để trống = không hỗ trợ giao ngoài vùng"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">Miễn phí giao cho đơn từ (đ)</label>
            <input
              type="number"
              min={0}
              step={10000}
              value={ship.freeShippingThreshold ?? ""}
              onChange={(e) => setShip({ ...ship, freeShippingThreshold: e.target.value === "" ? null : Number(e.target.value) })}
              placeholder="Để trống = không miễn phí"
              className={inputClass}
            />
          </div>
        </div>

        <Link href="/admin/shipping" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:underline">
          Quản lý vùng giao hàng theo quận/tỉnh <ExternalLink size={14} />
        </Link>
      </form>
    </div>
  );
}
