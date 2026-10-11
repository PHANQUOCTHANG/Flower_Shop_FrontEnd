import React from "react";
import { MapPin } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { useProvinces, useDistricts, useWards } from "@/features/profile/hooks/useLocation";
import type { StructuredAddress } from "../hooks/useCheckoutPageLogic";

interface AddressFieldsProps {
  address: StructuredAddress;
  errors?: Record<string, string>;
  onChange: (patch: Partial<StructuredAddress>) => void;
}

// Địa chỉ có cấu trúc: Tỉnh → Quận → Phường + số nhà. Mã tỉnh/quận dùng để tính phí giao.
// Nguồn địa giới trả id == code nên dùng thẳng code làm giá trị chọn.
export const AddressFields: React.FC<AddressFieldsProps> = ({ address, errors = {}, onChange }) => {
  const { data: provinces = [], isLoading: provincesLoading } = useProvinces();
  const { data: districts = [], isLoading: districtsLoading } = useDistricts(address.provinceCode);
  const { data: wards = [], isLoading: wardsLoading } = useWards(address.districtCode);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Select
          label="Tỉnh/Thành phố"
          value={address.provinceCode}
          onChange={(value) => {
            const p = provinces.find((x) => x.id === value);
            if (!p) return;
            onChange({
              provinceCode: p.code,
              provinceName: p.name,
              districtCode: "",
              districtName: "",
              wardCode: "",
              wardName: "",
            });
          }}
          options={provinces}
          isLoading={provincesLoading}
          placeholder="Chọn tỉnh/thành"
          displayValue={address.provinceName}
          required
        />
        <Select
          label="Quận/Huyện"
          value={address.districtCode}
          onChange={(value) => {
            const d = districts.find((x) => x.id === value);
            if (!d) return;
            onChange({ districtCode: d.code, districtName: d.name, wardCode: "", wardName: "" });
          }}
          options={districts}
          isLoading={districtsLoading}
          placeholder={!address.provinceCode ? "Chọn tỉnh trước" : "Chọn quận/huyện"}
          displayValue={address.districtName}
          disabled={!address.provinceCode}
          required
        />
        <Select
          label="Phường/Xã"
          value={address.wardCode}
          onChange={(value) => {
            const w = wards.find((x) => x.id === value);
            if (!w) return;
            onChange({ wardCode: w.code, wardName: w.name });
          }}
          options={wards}
          isLoading={wardsLoading}
          placeholder={!address.districtCode ? "Chọn quận trước" : "Chọn phường/xã"}
          displayValue={address.wardName}
          disabled={!address.districtCode}
          required
        />
      </div>
      {errors.address && <p className="text-[11px] text-red-500 font-medium -mt-2">{errors.address}</p>}

      <div>
        <label className="text-[13px] font-bold text-gray-700 mb-1.5 block">Số nhà, tên đường</label>
        <div className="relative">
          <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#EE2B5B]" />
          <input
            type="text"
            value={address.streetDetail}
            onChange={(e) => onChange({ streetDetail: e.target.value })}
            placeholder="Ví dụ: 273 An Dương Vương, toà nhà B, tầng 3"
            className={`w-full h-[48px] pl-10 pr-4 rounded-xl border bg-white transition-all outline-none text-[13.5px] placeholder:text-gray-400 ${
              errors.streetDetail ? "border-red-400 focus:border-red-500" : "border-gray-100 focus:border-[#EE2B5B]"
            }`}
          />
        </div>
        {errors.streetDetail && <p className="text-[11px] text-red-500 mt-1 font-medium">{errors.streetDetail}</p>}
      </div>
    </div>
  );
};
