"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { useProvinces, useDistricts } from "@/features/profile/hooks/useLocation";
import type { ShippingZone, ShippingZoneInput } from "../services/shippingService";

interface ShippingZoneModalProps {
  zone?: ShippingZone | null;
  isSaving: boolean;
  onSubmit: (data: ShippingZoneInput) => Promise<void>;
  onClose: () => void;
}

const inputClass =
  "w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#13ec5b] focus:ring-1 focus:ring-[#13ec5b]";

export function ShippingZoneModal({ zone, isSaving, onSubmit, onClose }: ShippingZoneModalProps) {
  const [provinceCode, setProvinceCode] = useState(zone?.provinceCode ?? "");
  const [provinceName, setProvinceName] = useState(zone?.provinceName ?? "");
  const [districtCode, setDistrictCode] = useState(zone?.districtCode ?? "");
  const [districtName, setDistrictName] = useState(zone?.districtName ?? "");
  const [fee, setFee] = useState(zone ? String(Number(zone.fee)) : "");
  const [expressFee, setExpressFee] = useState(zone?.expressFee != null ? String(Number(zone.expressFee)) : "");
  const [isActive, setIsActive] = useState(zone?.isActive ?? true);
  const [error, setError] = useState("");

  const { data: provinces = [], isLoading: provincesLoading } = useProvinces();
  const { data: districts = [], isLoading: districtsLoading } = useDistricts(provinceCode);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!provinceCode) return setError("Vui lòng chọn tỉnh/thành");
    const feeNum = Number(fee);
    if (!Number.isFinite(feeNum) || feeNum < 0) return setError("Phí giao không hợp lệ");
    try {
      await onSubmit({
        provinceCode,
        provinceName,
        districtCode: districtCode || null,
        districtName: districtCode ? districtName : null,
        fee: feeNum,
        expressFee: expressFee === "" ? null : Number(expressFee),
        isActive,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-lg font-black text-slate-900">{zone ? "Sửa vùng giao hàng" : "Thêm vùng giao hàng"}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-200">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}

          <Select
            label="Tỉnh/Thành phố"
            value={provinceCode}
            onChange={(id) => {
              const p = provinces.find((x) => x.id === id);
              if (!p) return;
              setProvinceCode(p.code);
              setProvinceName(p.name);
              setDistrictCode("");
              setDistrictName("");
            }}
            options={provinces}
            isLoading={provincesLoading}
            displayValue={provinceName}
            placeholder="Chọn tỉnh/thành"
            required
          />
          <Select
            label="Quận/Huyện (để trống = áp cho cả tỉnh)"
            value={districtCode}
            onChange={(id) => {
              const d = districts.find((x) => x.id === id);
              if (!d) return;
              setDistrictCode(d.code);
              setDistrictName(d.name);
            }}
            options={districts}
            isLoading={districtsLoading}
            displayValue={districtName}
            placeholder={provinceCode ? "Toàn tỉnh (hoặc chọn quận)" : "Chọn tỉnh trước"}
            disabled={!provinceCode}
          />
          {districtCode && (
            <button type="button" onClick={() => { setDistrictCode(""); setDistrictName(""); }} className="text-xs font-bold text-slate-500 hover:underline -mt-2">
              Bỏ chọn quận → áp cho cả tỉnh
            </button>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Phí giao (đ)</label>
              <input type="number" min={0} step={1000} value={fee} onChange={(e) => setFee(e.target.value)} className={inputClass} required />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Phí hoả tốc (đ, tuỳ chọn)</label>
              <input type="number" min={0} step={1000} value={expressFee} onChange={(e) => setExpressFee(e.target.value)} className={inputClass} placeholder="= phí thường" />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-[#13ec5b] w-4 h-4" />
            Đang áp dụng
          </label>
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-700 hover:bg-white">
            Huỷ
          </button>
          <button type="submit" disabled={isSaving} className="flex-1 py-2.5 rounded-xl bg-slate-900 text-[#13ec5b] text-sm font-bold disabled:opacity-50">
            {isSaving ? "Đang lưu..." : zone ? "Cập nhật" : "Thêm vùng"}
          </button>
        </div>
      </form>
    </div>
  );
}
