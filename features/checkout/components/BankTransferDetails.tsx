"use client";

import React, { useState } from "react";
import { Building2, Copy, Check, MessageCircle, QrCode } from "lucide-react";
import { useSettingStore } from "@/stores/setting.store";
import { formatCurrency } from "@/utils/format";

interface BankTransferDetailsProps {
  // Mã đơn làm nội dung chuyển khoản — chỉ hiển thị sau khi đơn đã được tạo
  orderCode: string;
  amount: number;
}

// Tên ngân hàng trong Settings có thể là tên dài; VietQR cần mã ngân hàng (vd MB, VCB, TCB)
const BANK_CODE_HINTS: Array<[RegExp, string]> = [
  [/\bMB\b|quân đội|military/i, "MB"],
  [/vietcombank|\bVCB\b/i, "VCB"],
  [/techcombank|\bTCB\b/i, "TCB"],
  [/\bACB\b|á châu/i, "ACB"],
  [/vietinbank|\bCTG\b|\bICB\b/i, "ICB"],
  [/\bBIDV\b/i, "BIDV"],
  [/\bVPBank\b|\bVPB\b/i, "VPB"],
  [/\bTPBank\b|\bTPB\b/i, "TPB"],
  [/sacombank|\bSTB\b/i, "STB"],
  [/agribank|\bVBA\b/i, "VBA"],
  [/\bMSB\b|hàng hải/i, "MSB"],
  [/\bOCB\b|phương đông/i, "OCB"],
  [/\bHDBank\b|\bHDB\b/i, "HDB"],
  [/\bVIB\b/i, "VIB"],
  [/\bSHB\b/i, "SHB"],
  [/\bEximbank\b|\bEIB\b/i, "EIB"],
  [/\bSeABank\b|\bSEAB\b/i, "SEAB"],
  [/\bLPBank\b|lienviet|\bLPB\b/i, "LPB"],
];

const detectBankCode = (bankName?: string, bankCode?: string, qrCodeUrl?: string): string | null => {
  if (bankCode) return bankCode.toUpperCase();
  // Dùng lại mã ngân hàng trong URL VietQR cũ nếu admin đã cấu hình (…/image/MB-0931…)
  const fromUrl = qrCodeUrl?.match(/img\.vietqr\.io\/image\/([A-Za-z0-9]+)-/)?.[1];
  if (fromUrl) return fromUrl.toUpperCase();
  if (!bankName) return null;
  for (const [pattern, code] of BANK_CODE_HINTS) if (pattern.test(bankName)) return code;
  return null;
};

export const buildVietQrUrl = (
  bankCode: string,
  accountNumber: string,
  amount: number,
  addInfo: string,
  accountName?: string,
) => {
  const params = new URLSearchParams({
    amount: String(Math.round(amount)),
    addInfo,
    ...(accountName ? { accountName } : {}),
  });
  return `https://img.vietqr.io/image/${bankCode}-${accountNumber}-compact2.png?${params.toString()}`;
};

/**
 * Hướng dẫn chuyển khoản sau khi đã có đơn: số tiền đúng, nội dung = mã đơn,
 * VietQR động. Thông tin tài khoản lấy từ Settings; chưa cấu hình → không hiển thị.
 */
export const BankTransferDetails: React.FC<BankTransferDetailsProps> = ({ orderCode, amount }) => {
  const { settings } = useSettingStore();
  const [copied, setCopied] = useState<"account" | "content" | null>(null);

  const bankInfo = settings?.paymentConfig?.bankTransfer as
    | { bankName?: string; bankCode?: string; accountNumber?: string; accountName?: string; qrCodeUrl?: string }
    | undefined;
  const zaloLink = settings?.socialLinks?.zalo;

  if (!bankInfo?.accountNumber) {
    return (
      <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-sm text-amber-800">
        Shop chưa cấu hình tài khoản nhận chuyển khoản. Vui lòng liên hệ shop để được hướng dẫn thanh toán.
      </section>
    );
  }

  const bankCode = detectBankCode(bankInfo.bankName, bankInfo.bankCode, bankInfo.qrCodeUrl);
  const qrUrl = bankCode
    ? buildVietQrUrl(bankCode, bankInfo.accountNumber, amount, orderCode, bankInfo.accountName)
    : bankInfo.qrCodeUrl || "";

  const copy = async (value: string, which: "account" | "content") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* trình duyệt không hỗ trợ clipboard */
    }
  };

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-4 sm:p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <Building2 className="w-5 h-5 text-[#EE2B5B] flex-shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-gray-800">Thông tin chuyển khoản</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gradient-to-r from-[#FFF4F6] to-white rounded-xl p-4 sm:p-5 border border-[#FCE9ED] space-y-4">
            <div>
              <p className="text-xs text-gray-500 font-medium mb-1">Ngân hàng</p>
              <p className="text-sm sm:text-base font-bold text-gray-800">{bankInfo.bankName || bankCode}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium mb-1">Chủ tài khoản</p>
              <p className="text-sm sm:text-base font-bold text-gray-800">{bankInfo.accountName}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium mb-1">Số tài khoản</p>
              <div className="flex items-center gap-2">
                <p className="text-base sm:text-lg font-mono font-bold text-[#EE2B5B] tracking-wider break-all">
                  {bankInfo.accountNumber}
                </p>
                <button
                  type="button"
                  onClick={() => copy(bankInfo.accountNumber!, "account")}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-[#EE2B5B] hover:border-[#EE2B5B]/40"
                  aria-label="Sao chép số tài khoản"
                >
                  {copied === "account" ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium mb-1">Số tiền</p>
              <p className="text-lg font-black text-gray-900">{formatCurrency(amount)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium mb-1">Nội dung chuyển khoản</p>
              <div className="flex items-center gap-2">
                <p className="text-base font-mono font-black text-gray-900 bg-gray-100 px-3 py-1.5 rounded-lg">{orderCode}</p>
                <button
                  type="button"
                  onClick={() => copy(orderCode, "content")}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-[#EE2B5B] hover:border-[#EE2B5B]/40"
                  aria-label="Sao chép nội dung chuyển khoản"
                >
                  {copied === "content" ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              <p className="text-[11px] text-gray-500 mt-1.5">
                Ghi đúng mã đơn vào nội dung để shop xác nhận tự động và nhanh nhất.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center">
            <div className="w-full max-w-xs aspect-square bg-gray-50 rounded-xl border border-gray-200 p-2 flex items-center justify-center">
              {qrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrUrl} alt={`Mã QR chuyển khoản đơn ${orderCode}`} className="w-full h-full object-contain bg-white rounded-lg" />
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <QrCode size={64} className="text-gray-200" />
                  <p className="text-[10px] text-gray-400 font-medium">Chưa có mã QR</p>
                </div>
              )}
            </div>
            <p className="text-[11px] text-gray-500 mt-2 text-center">
              Quét bằng ứng dụng ngân hàng — số tiền và nội dung đã được điền sẵn.
            </p>
          </div>
        </div>

        <div className="mt-5 bg-green-50 border border-green-200 rounded-xl p-4 text-xs sm:text-sm text-green-900">
          <p className="font-semibold mb-1 flex items-center gap-2">
            <MessageCircle className="w-4 h-4" /> Sau khi chuyển khoản
          </p>
          <p className="text-green-800">
            Shop sẽ xác nhận trong giờ làm việc. Để được xác nhận nhanh hơn, bạn có thể gửi ảnh giao dịch qua Zalo.
          </p>
          {zaloLink && zaloLink !== "#" && (
            <a
              href={zaloLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-3 bg-white border border-gray-200 text-gray-700 py-2 px-4 rounded-xl hover:border-[#0068ff] hover:text-[#0068ff] transition-all text-xs font-semibold"
            >
              <MessageCircle className="w-4 h-4 text-[#0068ff]" /> Gửi qua Zalo
            </a>
          )}
        </div>
      </div>
    </section>
  );
};
