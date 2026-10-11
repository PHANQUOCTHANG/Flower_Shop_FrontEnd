"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Truck, Plus, Pencil, Trash2, Settings2 } from "lucide-react";
import { useShippingZones, useShippingZoneMutations } from "@/features/admin/shipping/hooks/useShippingZones";
import { ShippingZoneModal } from "@/features/admin/shipping/components/ShippingZoneModal";
import type { ShippingZone } from "@/features/admin/shipping/services/shippingService";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import Alert from "@/components/ui/Alert";
import { formatCurrency } from "@/utils/format";
import { getErrorMessage } from "@/utils/httpError";

export default function ShippingZonesPage() {
  const { data: zones = [], isPending } = useShippingZones();
  const { create, update, remove } = useShippingZoneMutations();
  const [modal, setModal] = useState<{ open: boolean; zone: ShippingZone | null }>({ open: false, zone: null });
  const [deleting, setDeleting] = useState<ShippingZone | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const grouped = zones.reduce<Record<string, ShippingZone[]>>((acc, z) => {
    (acc[z.provinceName] ||= []).push(z);
    return acc;
  }, {});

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
            <Truck size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Vùng giao hàng</h1>
            <p className="text-sm font-medium text-slate-400">Phí giao theo quận/tỉnh. Ưu tiên khớp quận, rồi tới cả tỉnh, cuối cùng là phí mặc định.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/settings" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50">
            <Settings2 size={16} /> Phí mặc định & miễn phí
          </Link>
          <button
            onClick={() => setModal({ open: true, zone: null })}
            className="inline-flex items-center gap-2 bg-slate-900 text-[#13ec5b] px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-800"
          >
            <Plus size={18} /> Thêm vùng
          </button>
        </div>
      </div>

      {isPending ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 bg-slate-100 rounded-xl" />
          ))}
        </div>
      ) : zones.length === 0 ? (
        <div className="text-center py-16 text-slate-500 border border-dashed border-slate-200 rounded-2xl">
          Chưa có vùng giao hàng nào. Nếu không cấu hình, hệ thống dùng phí mặc định trong Cài đặt → Giao hàng.
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([province, list]) => (
            <div key={province} className="rounded-2xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-5 py-3 font-black text-slate-800">{province}</div>
              <table className="w-full text-sm">
                <thead className="text-xs uppercase text-slate-500 bg-white border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-3 text-left">Khu vực</th>
                    <th className="px-5 py-3 text-right">Phí giao</th>
                    <th className="px-5 py-3 text-right">Phí hoả tốc</th>
                    <th className="px-5 py-3 text-center">Trạng thái</th>
                    <th className="px-5 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...list]
                    .sort((a, b) => (a.districtName ?? "").localeCompare(b.districtName ?? ""))
                    .map((z) => (
                      <tr key={z.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-semibold text-slate-800">
                          {z.districtName ?? <span className="italic text-slate-500">Toàn tỉnh (mặc định)</span>}
                        </td>
                        <td className="px-5 py-3 text-right font-bold">{formatCurrency(Number(z.fee))}</td>
                        <td className="px-5 py-3 text-right text-slate-600">{z.expressFee != null ? formatCurrency(Number(z.expressFee)) : "—"}</td>
                        <td className="px-5 py-3 text-center">
                          <button
                            onClick={() =>
                              update.mutate(
                                { id: z.id, data: { isActive: !z.isActive } },
                                { onError: (e) => setMessage({ type: "error", text: getErrorMessage(e) }) },
                              )
                            }
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${z.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}
                          >
                            {z.isActive ? "Đang áp dụng" : "Tạm tắt"}
                          </button>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex gap-1">
                            <button onClick={() => setModal({ open: true, zone: z })} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600" aria-label="Sửa">
                              <Pencil size={16} />
                            </button>
                            <button onClick={() => setDeleting(z)} className="p-2 rounded-lg hover:bg-red-50 text-red-500" aria-label="Xoá">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {modal.open && (
        <ShippingZoneModal
          zone={modal.zone}
          isSaving={create.isPending || update.isPending}
          onClose={() => setModal({ open: false, zone: null })}
          onSubmit={async (data) => {
            if (modal.zone) await update.mutateAsync({ id: modal.zone.id, data });
            else await create.mutateAsync(data);
            setModal({ open: false, zone: null });
            setMessage({ type: "success", text: modal.zone ? "Đã cập nhật vùng giao hàng" : "Đã thêm vùng giao hàng" });
          }}
        />
      )}

      <ConfirmDialog
        isOpen={!!deleting}
        title="Xoá vùng giao hàng"
        message={`Xoá "${deleting?.districtName ?? "Toàn tỉnh"} – ${deleting?.provinceName}"? Đơn mới sẽ dùng phí tỉnh/mặc định.`}
        confirmLabel="Xoá"
        type="danger"
        isLoading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => {
              setDeleting(null);
              setMessage({ type: "success", text: "Đã xoá vùng giao hàng" });
            },
            onError: (e) => setMessage({ type: "error", text: getErrorMessage(e) }),
          });
        }}
      />
    </div>
  );
}
