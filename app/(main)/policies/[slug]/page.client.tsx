"use client";

import React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { SafeHtml } from "@/components/ui/SafeHtml";
import { useSettingStore } from "@/stores/setting.store";
import { POLICY_PAGES, POLICY_LINKS, type PolicySlug } from "@/features/policies/policyPages";

export default function PolicyPageClient({ slug }: { slug: PolicySlug }) {
  const settings = useSettingStore((s) => s.settings);
  const loading = useSettingStore((s) => s.loading);
  const page = POLICY_PAGES[slug];
  const policies = settings?.policies;

  const html = slug === "faq" ? "" : ((policies?.[page.key] as string | undefined) ?? "");
  const faq = slug === "faq" ? policies?.faq ?? [] : [];
  const isEmpty = slug === "faq" ? faq.length === 0 : !html.trim();

  return (
    <div className="min-h-screen bg-[#fcfbf9]">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: page.title }]} />

        <div className="mt-6 flex flex-col lg:flex-row gap-8 items-start">
          {/* Điều hướng giữa các chính sách */}
          <aside className="w-full lg:w-64 shrink-0">
            <nav className="bg-white rounded-2xl border border-gray-100 p-2 flex lg:flex-col gap-1 overflow-x-auto">
              {POLICY_LINKS.map((link) => {
                const active = link.href === `/policies/${slug}`;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`whitespace-nowrap px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      active ? "bg-[#EE2B5B] text-white" : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </aside>

          <article className="flex-1 bg-white rounded-2xl border border-gray-100 p-6 sm:p-10">
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">{page.title}</h1>
            <p className="text-sm text-gray-500 mb-8">{page.description}</p>

            {loading && !settings ? (
              <div className="space-y-3 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-4 bg-gray-100 rounded w-full" />
                ))}
              </div>
            ) : isEmpty ? (
              <p className="text-gray-500 text-sm">Nội dung đang được cập nhật. Vui lòng liên hệ shop nếu bạn cần hỗ trợ.</p>
            ) : slug === "faq" ? (
              <div className="divide-y divide-gray-100">
                {faq.map((item, i) => (
                  <details key={i} className="group py-4">
                    <summary className="flex items-center justify-between gap-4 cursor-pointer list-none">
                      <span className="font-bold text-gray-800">{item.q}</span>
                      <ChevronDown className="w-4 h-4 text-gray-400 transition-transform group-open:rotate-180" />
                    </summary>
                    <p className="mt-3 text-[15px] text-gray-600 leading-relaxed whitespace-pre-line">{item.a}</p>
                  </details>
                ))}
              </div>
            ) : (
              <SafeHtml className="prose prose-sm sm:prose max-w-none text-gray-700" html={html} />
            )}
          </article>
        </div>
      </main>
    </div>
  );
}
