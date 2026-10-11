"use client";

import React, { FC, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, Camera, Calendar, Package, ChevronRight, Loader2, Save } from "lucide-react";
import { User } from "@/stores/auth.store";
import { useAddresses } from "../hooks/useAddresses";
import { useUpdateProfile, useUploadAvatar } from "../hooks/useProfile";
import { AddressCard } from "./AddressCard";
import { ORDER_STATUS_MAP } from "../constants/profile.constants";
import { MyOrder } from "@/types/profile";
import { getErrorMessage } from "@/utils/httpError";

interface ProfileDashboardProps {
  user: User | null;
  orders: MyOrder[];
  onNavigateTab: (tab: "orders" | "address") => void;
  onViewOrder?: (orderId: string) => void;
}

const PHONE_REGEX = /^(0|\+84)[35789][0-9]{8}$/;
const MAX_AVATAR_BYTES = 3 * 1024 * 1024;

const PAYMENT_LABEL: Record<string, string> = {
  cod: "Thanh toán khi nhận hàng",
  bank: "Chuyển khoản ngân hàng",
  vnpay: "VNPay",
  zalopay: "ZaloPay",
};

export const ProfileDashboard: FC<ProfileDashboardProps> = ({ user, orders, onNavigateTab, onViewOrder = () => {} }) => {
  const { addresses, isLoading: isAddressesLoading } = useAddresses({ limit: 2 });
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();

  // Form hồ sơ — đồng bộ lại khi hồ sơ trong store đổi (sau khi lưu / tab khác cập nhật)
  const profileKey = `${user?.fullName ?? ""}|${user?.name ?? ""}|${user?.phone ?? ""}`;
  const [syncedKey, setSyncedKey] = useState(profileKey);
  const [fullName, setFullName] = useState(user?.fullName || user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [formError, setFormError] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (syncedKey !== profileKey) {
    setSyncedKey(profileKey);
    setFullName(user?.fullName || user?.name || "");
    setPhone(user?.phone || "");
  }

  const isDirty = fullName.trim() !== (user?.fullName || user?.name || "") || phone.trim() !== (user?.phone || "");

  const avatarSrc =
    user?.avatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=ec4899&color=ffffff`;

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(price);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("vi-VN", { year: "numeric", month: "short", day: "numeric" });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormMessage("");
    const name = fullName.trim();
    const normalizedPhone = phone.trim().replace(/[\s.-]/g, "");
    if (name.length < 2) return setFormError("Họ và tên tối thiểu 2 ký tự");
    if (normalizedPhone && !PHONE_REGEX.test(normalizedPhone)) return setFormError("Số điện thoại không hợp lệ");
    try {
      await updateProfile.mutateAsync({ fullName: name, ...(normalizedPhone ? { phone: normalizedPhone } : {}) });
      setFormMessage("Đã lưu thay đổi");
      setTimeout(() => setFormMessage(""), 2500);
    } catch (err) {
      setFormError(getErrorMessage(err, "Không cập nhật được hồ sơ"));
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFormError("");
    if (!file.type.startsWith("image/")) return setFormError("Ảnh đại diện phải là tệp hình ảnh");
    if (file.size > MAX_AVATAR_BYTES) return setFormError("Ảnh đại diện tối đa 3MB");
    try {
      await uploadAvatar.mutateAsync(file);
      setFormMessage("Đã đổi ảnh đại diện");
      setTimeout(() => setFormMessage(""), 2500);
    } catch (err) {
      setFormError(getErrorMessage(err, "Không tải được ảnh đại diện"));
    }
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-1">Chào {user?.name?.split(" ").pop() || "bạn"} 👋</h1>
        <p className="text-slate-500 text-sm">Quản lý thông tin cá nhân và cài đặt giao hàng của bạn.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ảnh đại diện */}
        <div className="bg-white rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)] flex flex-col items-center text-center justify-center border border-slate-100">
          <div className="relative mb-4">
            <div className="size-24 rounded-full border-4 border-slate-50 overflow-hidden shadow-sm bg-slate-100">
              <Image src={avatarSrc} width={96} height={96} alt="Avatar" className="size-full object-cover" unoptimized />
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadAvatar.isPending}
              className="absolute bottom-0 right-0 size-8 bg-[#EE2B5B] rounded-full flex items-center justify-center text-white border-2 border-white shadow-sm hover:scale-110 transition-transform disabled:opacity-60"
              aria-label="Đổi ảnh đại diện"
            >
              {uploadAvatar.isPending ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </div>
          <h2 className="font-bold text-lg text-slate-900">{user?.name}</h2>
          <p className="text-slate-500 text-sm mb-6 break-all">{user?.email}</p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadAvatar.isPending}
            className="px-6 py-2 rounded-full border border-[#EE2B5B] text-[#EE2B5B] text-sm font-semibold hover:bg-[#EE2B5B]/5 transition-colors w-full max-w-[200px] disabled:opacity-60"
          >
            {uploadAvatar.isPending ? "Đang tải lên..." : "Đổi ảnh đại diện"}
          </button>
        </div>

        {/* Thông tin cá nhân */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)] border border-slate-100"
        >
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-bold text-lg text-slate-900">Thông tin cá nhân</h2>
            <button
              type="submit"
              disabled={!isDirty || updateProfile.isPending}
              className="text-[#EE2B5B] text-sm font-semibold flex items-center gap-1.5 hover:underline disabled:opacity-40 disabled:no-underline"
            >
              {updateProfile.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Lưu thay đổi
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Họ và tên</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={150}
                className="w-full bg-slate-100 border-transparent rounded-lg px-4 py-2.5 text-sm font-medium text-slate-900 focus:bg-white focus:border-[#EE2B5B] focus:ring-1 focus:ring-[#EE2B5B] outline-none transition-all"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</label>
              <input
                type="email"
                value={user?.email || ""}
                readOnly
                title="Email dùng để đăng nhập, không thể thay đổi"
                className="w-full bg-slate-50 border-transparent rounded-lg px-4 py-2.5 text-sm font-medium text-slate-500 outline-none cursor-not-allowed"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Số điện thoại</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ví dụ: 0901234567"
                className="w-full bg-slate-100 border-transparent rounded-lg px-4 py-2.5 text-sm font-medium text-slate-900 focus:bg-white focus:border-[#EE2B5B] focus:ring-1 focus:ring-[#EE2B5B] outline-none transition-all"
              />
            </div>
          </div>

          {formError && <p className="mt-4 text-sm font-medium text-red-600">{formError}</p>}
          {formMessage && <p className="mt-4 text-sm font-medium text-emerald-600">{formMessage}</p>}
        </form>
      </div>

      {/* Sổ địa chỉ */}
      <div>
        <div className="flex justify-between items-end mb-4">
          <div>
            <h2 className="font-bold text-lg text-slate-900">Sổ địa chỉ</h2>
            <p className="text-slate-500 text-sm">Chúng tôi nên giao hoa đến đâu?</p>
          </div>
          <button
            onClick={() => onNavigateTab("address")}
            className="text-[#EE2B5B] text-sm font-bold flex items-center gap-1 hover:underline"
          >
            Xem tất cả địa chỉ <ArrowRight size={16} />
          </button>
        </div>

        {isAddressesLoading ? (
          <div className="animate-pulse flex gap-4">
            <div className="h-32 bg-slate-200 rounded-2xl flex-1"></div>
            <div className="h-32 bg-slate-200 rounded-2xl flex-1"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.slice(0, 2).map((address) => (
              <AddressCard
                key={address.id}
                address={address}
                isLoading={false}
                onEdit={() => onNavigateTab("address")}
                onDelete={() => {}}
                onSetDefault={() => {}}
              />
            ))}
            {addresses.length === 0 && (
              <div className="col-span-2 text-center py-8 bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                <p className="text-slate-500 mb-2">Chưa có địa chỉ nào.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Đơn hàng gần đây */}
      <div>
        <div className="flex flex-wrap justify-between items-end gap-2 mb-4">
          <div>
            <h2 className="font-bold text-lg text-slate-900">Đơn hàng gần đây</h2>
            <p className="text-slate-500 text-sm">Lịch sử các thiết kế hoa đã đặt.</p>
          </div>
          <button
            onClick={() => onNavigateTab("orders")}
            className="text-[#EE2B5B] text-sm font-bold flex items-center gap-1 hover:underline shrink-0"
          >
            Xem tất cả <ArrowRight size={16} />
          </button>
        </div>

        {orders.length > 0 ? (
          <div className="flex flex-col gap-4">
            {orders.slice(0, 3).map((order) => {
              const statusConfig = ORDER_STATUS_MAP[order.status] || {
                label: order.status,
                styles: "bg-slate-100 text-slate-700",
              };
              const firstItem = order.items?.[0];
              const itemName = firstItem?.productName || "Đơn hàng hoa";
              const itemCount = order.items?.length || 1;

              return (
                <div
                  key={order.id}
                  onClick={() => onViewOrder(order.id)}
                  className="group bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:border-[#EE2B5B]/20 transition-all duration-300 cursor-pointer flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6"
                >
                  <div className="flex-1 min-w-0 flex flex-col gap-1 sm:gap-1.5">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-[#EE2B5B] uppercase tracking-wider font-mono">{order.orderCode}</span>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusConfig.styles}`}
                      >
                        <span className="size-1.5 rounded-full bg-current mr-1.5 opacity-60"></span>
                        {statusConfig.label}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 line-clamp-1 group-hover:text-[#EE2B5B] transition-colors">
                      {itemName}
                      {itemCount > 1 && ` và ${itemCount - 1} sản phẩm khác`}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-500 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={14} className="opacity-70" />
                        <span>{formatDate(order.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Package size={14} className="opacity-70" />
                        <span>{PAYMENT_LABEL[order.paymentMethod ?? ""] || "Chuyển khoản / Ví"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 pt-4 sm:pt-0 border-t sm:border-t-0 border-slate-50 sm:pl-6 sm:border-l sm:border-slate-100">
                    <div className="flex flex-col items-start sm:items-end">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Tổng thanh toán</span>
                      <span className="text-lg sm:text-xl font-black text-slate-900">{formatPrice(order.totalPrice || 0)}</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewOrder(order.id);
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-600 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-[#EE2B5B] hover:text-white transition-all shadow-sm group/btn"
                    >
                      <span>Chi tiết</span>
                      <ChevronRight size={14} className="group-hover/btn:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.04)] border border-slate-100 px-6 py-10 text-center text-slate-500 text-sm">
            Chưa có đơn hàng nào
          </div>
        )}
      </div>
    </div>
  );
};
