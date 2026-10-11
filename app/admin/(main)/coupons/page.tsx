"use client";

import React, { useState } from "react";
import { Ticket, Plus, Pencil, Trash2, Search } from "lucide-react";
import { useCoupons, useCouponMutations } from "@/features/admin/coupons/hooks/useCoupons";
import { CouponModal } from "@/features/admin/coupons/components/CouponModal";
import type { Coupon, CouponListParams } from "@/features/admin/coupons/services/couponService";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import Alert from "@/components/ui/Alert";
import { Pagination } from "@/components/ui/Pagination";
import { formatCurrency, formatDate } from "@/utils/format";
import { getErrorMessage } from "@/utils/httpError";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

const describe = (c: Coupon) => {
  if (c.type === "FREE_SHIPPING") return "Miễn phí giao hàng";
  if (c.type === "PERCENTAGE") return `Giảm ${Number(c.value)}%${c.maxDiscount != null ? ` (tối đa ${formatCurrency(Number(c.maxDiscount))})` : ""}`;
  return `Giảm ${formatCurrency(Number(c.value))}`;
};

const statusOf = (c: Coupon) => {
  const now = Date.now();
  if (!c.isActive) return { label: "Tạm tắt", cls: "bg-slate-100 text-slate-500" };
  if (new Date(c.endDate).getTime() < now) return { label: "Hết hạn", cls: "bg-red-50 text-red-600" };
  if (new Date(c.startDate).getTime() > now) return { label: "Sắp diễn ra", cls: "bg-blue-50 text-blue-600" };
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return { label: "Hết lượt", cls: "bg-amber-50 text-amber-700" };
  return { label: "Đang chạy", cls: "bg-emerald-50 text-emerald-700" };
};

export default function CouponsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CouponListParams["status"]>(undefined);
  const debouncedSearch = useDebouncedValue(search, 300);
  const { data, isPending } = useCoupons({ page, limit: 20, search: debouncedSearch || undefined, status });
  const { create, update, remove } = useCouponMutations();

  const [modal, setModal] = useState<{ open: boolean; coupon: Coupon | null }>({ open: false, coupon: null });
  const [deleting, setDeleting] = useState<Coupon | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const coupons = data?.coupons ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;

  return (
    <div className="p-4 md:p-6 lg:p-10 space-y-6 min-h-screen bg-white">
      {message && (
        <div className="fixed top-4 right-4 z-50">
          <Alert type={message.type} message={message.text} onClose={() => setMessage(null)} />
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-[#13ec5b] flex items-center justify-center">
            <Ticket size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Mã giảm giá</h1>
            <p className="text-sm font-medium text-slate-400">Khách nhập mã ở bước thanh toán; lượt dùng được hoàn khi đơn bị huỷ.</p>
          </div>
        </div>
        <button
          onClick={() => setModal({ open: true, coupon: null })}
          className="inline-flex items-center gap-2 bg-slate-900 text-[#13ec5b] px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-800"
        >
          <Plus size={18} /> Tạo mã
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo mã..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#13ec5b]"
          />
        </div>
        <select
          value={status ?? ""}
          onChange={(e) => {
            setStatus((e.target.value || undefined) as CouponListParams["status"]);
            setPage(1);
          }}
          className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none"
        >
          <option value="">Tất cả</option>
          <option value="active">Đang kích hoạt</option>
          <option value="inactive">Tạm tắt</option>
          <option value="expired">Hết hạn</option>
        </select>
      </div>

      {isPending ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 bg-slate-100 rounded-xl" />
          ))}
        </div>
      ) : coupons.length === 0 ? (
        <div className="text-center py-16 text-slate-500 border border-dashed border-slate-200 rounded-2xl">Chưa có mã giảm giá nào.</div>
      ) : (
        <div className="rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead className="text-xs uppercase text-slate-500 bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 text-left">Mã</th>
                <th className="px-5 py-3 text-left">Ưu đãi</th>
                <th className="px-5 py-3 text-left">Điều kiện</th>
                <th className="px-5 py-3 text-left">Thời gian</th>
                <th className="px-5 py-3 text-center">Đã dùng</th>
                <th className="px-5 py-3 text-center">Trạng thái</th>
                <th className="px-5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.map((c) => {
                const st = statusOf(c);
                return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-mono font-black text-slate-900">{c.code}</p>
                      {c.description && <p className="text-xs text-slate-400 line-clamp-1">{c.description}</p>}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-800">{describe(c)}</td>
                    <td className="px-5 py-3 text-xs text-slate-600 space-y-0.5">
                      {c.minOrderValue != null && <p>Đơn từ {formatCurrency(Number(c.minOrderValue))}</p>}
                      {c.firstOrderOnly && <p>Chỉ đơn đầu</p>}
                      {c.excludeSaleItems && <p>Không áp hàng sale</p>}
                      <p>{c.perUserLimit} lượt/khách</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {formatDate(c.startDate)} → {formatDate(c.endDate)}
                    </td>
                    <td className="px-5 py-3 text-center font-bold">
                      {c.usedCount}
                      {c.usageLimit != null ? ` / ${c.usageLimit}` : ""}
                    </td>
                    <td className="px-5 py-3 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${st.cls}`}>{st.label}</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => setModal({ open: true, coupon: c })} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600" aria-label="Sửa">
                          <Pencil size={16} />
                        </button>
                        <button onClick={() => setDeleting(c)} className="p-2 rounded-lg hover:bg-red-50 text-red-500" aria-label="Xoá">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      {modal.open && (
        <CouponModal
          coupon={modal.coupon}
          isSaving={create.isPending || update.isPending}
          onClose={() => setModal({ open: false, coupon: null })}
          onSubmit={async (data) => {
            if (modal.coupon) await update.mutateAsync({ id: modal.coupon.id, data });
            else await create.mutateAsync(data);
            setModal({ open: false, coupon: null });
            setMessage({ type: "success", text: modal.coupon ? "Đã cập nhật mã" : "Đã tạo mã giảm giá" });
          }}
        />
      )}

      <ConfirmDialog
        isOpen={!!deleting}
        title="Xoá mã giảm giá"
        message={`Xoá mã "${deleting?.code}"? Mã đã có đơn sử dụng sẽ chỉ bị vô hiệu hoá để giữ lịch sử.`}
        confirmLabel="Xoá"
        type="danger"
        isLoading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => {
              setDeleting(null);
              setMessage({ type: "success", text: "Đã xoá / vô hiệu hoá mã" });
            },
            onError: (e) => setMessage({ type: "error", text: getErrorMessage(e) }),
          });
        }}
      />
    </div>
  );
}
