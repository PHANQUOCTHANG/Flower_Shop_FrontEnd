"use client";

import React, { useState } from "react";
import { FileText, Save, Plus, Trash2 } from "lucide-react";
import type { PoliciesConfig } from "../types/settings.types";

interface PoliciesSettingsProps {
  data?: PoliciesConfig;
  onSave: (data: PoliciesConfig) => void;
  saving: boolean;
}

const EMPTY: PoliciesConfig = { shipping: "", returns: "", privacy: "", terms: "", payment: "", faq: [] };

const FIELDS: { key: keyof Omit<PoliciesConfig, "faq">; label: string; hint: string }[] = [
  { key: "shipping", label: "Chính sách giao hàng", hint: "Khu vực, thời gian, phí, trường hợp giao không thành công..." },
  { key: "returns", label: "Chính sách đổi trả / hoàn tiền", hint: "Điều kiện đổi hoa, thời hạn khiếu nại, cách hoàn tiền..." },
  { key: "payment", label: "Chính sách thanh toán", hint: "COD, chuyển khoản, VNPay/ZaloPay, thời hạn giữ đơn chờ thanh toán..." },
  { key: "privacy", label: "Chính sách bảo mật", hint: "Dữ liệu thu thập, mục đích sử dụng, liên hệ xoá dữ liệu..." },
  { key: "terms", label: "Điều khoản sử dụng", hint: "Quyền và nghĩa vụ hai bên khi đặt hàng trên website..." },
];

export default function PoliciesSettings({ data, onSave, saving }: PoliciesSettingsProps) {
  const [form, setForm] = useState<PoliciesConfig>({ ...EMPTY, ...(data ?? {}), faq: data?.faq ?? [] });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...form, faq: form.faq.filter((f) => f.q.trim() && f.a.trim()) });
  };

  return (
    <form onSubmit={submit} className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
            <FileText size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">Chính sách & FAQ</h3>
            <p className="text-xs text-slate-400">Hiển thị ở footer website (/policies/...) và được trợ lý AI dùng để trả lời khách.</p>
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

      <div className="grid grid-cols-1 gap-6">
        {FIELDS.map((f) => (
          <div key={f.key} className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700">{f.label}</label>
            <textarea
              value={form[f.key]}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              rows={5}
              maxLength={20000}
              placeholder={f.hint}
              className="w-full px-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#13ec5b]/20 focus:border-[#13ec5b] outline-none transition-all text-sm leading-relaxed"
            />
            <p className="text-[11px] text-slate-400">Hỗ trợ HTML cơ bản (&lt;p&gt;, &lt;ul&gt;, &lt;strong&gt;...). Nội dung được lọc an toàn trước khi hiển thị.</p>
          </div>
        ))}
      </div>

      <div className="space-y-3 border-t border-slate-100 pt-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-slate-700">Câu hỏi thường gặp</p>
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, faq: [...p.faq, { q: "", a: "" }] }))}
            className="text-xs font-bold text-[#0d8a36] flex items-center gap-1 hover:underline"
          >
            <Plus size={14} /> Thêm câu hỏi
          </button>
        </div>
        {form.faq.map((item, i) => (
          <div key={i} className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2">
            <div className="flex gap-2">
              <input
                value={item.q}
                onChange={(e) => setForm((p) => ({ ...p, faq: p.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) }))}
                maxLength={300}
                placeholder="Câu hỏi"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-semibold outline-none focus:border-[#13ec5b]"
              />
              <button type="button" onClick={() => setForm((p) => ({ ...p, faq: p.faq.filter((_, j) => j !== i) }))} className="text-red-500 p-2">
                <Trash2 size={16} />
              </button>
            </div>
            <textarea
              value={item.a}
              onChange={(e) => setForm((p) => ({ ...p, faq: p.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) }))}
              rows={2}
              maxLength={3000}
              placeholder="Trả lời"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm outline-none focus:border-[#13ec5b]"
            />
          </div>
        ))}
        {form.faq.length === 0 && <p className="text-sm text-slate-400">Chưa có câu hỏi nào.</p>}
      </div>
    </form>
  );
}
