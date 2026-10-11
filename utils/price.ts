// Một nguồn duy nhất cho "giá hiệu lực" của sản phẩm trên toàn frontend.
// Backend trả `salePrice` (đã kiểm tra chiến dịch còn chạy/còn suất) — chỉ dùng
// giá sale khi nó thực sự thấp hơn giá gốc.

export interface PricedLike {
  price: number | string;
  salePrice?: number | string | null;
  comparePrice?: number | string | null;
}

const toNumber = (value: number | string | null | undefined): number => {
  if (value == null) return 0;
  const n = typeof value === "string" ? parseFloat(value) : value;
  return Number.isFinite(n) ? n : 0;
};

/** Giá khách phải trả cho một đơn vị sản phẩm. */
export const getEffectivePrice = (product: PricedLike): number => {
  const price = toNumber(product.price);
  const sale = toNumber(product.salePrice);
  return sale > 0 && sale < price ? sale : price;
};

/** Sản phẩm đang được giảm theo chiến dịch. */
export const hasActiveSale = (product: PricedLike): boolean =>
  getEffectivePrice(product) < toNumber(product.price);

/**
 * Giá "gạch ngang" để hiển thị cạnh giá hiệu lực:
 * - đang sale → giá gốc
 * - không sale → comparePrice nếu lớn hơn giá bán
 */
export const getStrikePrice = (product: PricedLike): number | null => {
  const price = toNumber(product.price);
  if (hasActiveSale(product)) return price;
  const compare = toNumber(product.comparePrice);
  return compare > price ? compare : null;
};

/** Phần trăm giảm so với giá gạch ngang (0 nếu không giảm). */
export const getDiscountPercent = (product: PricedLike): number => {
  const strike = getStrikePrice(product);
  if (!strike) return 0;
  const effective = getEffectivePrice(product);
  return Math.round(((strike - effective) / strike) * 100);
};

export const formatVnd = (amount: number | string): string =>
  `${Math.round(toNumber(amount)).toLocaleString("vi-VN")}đ`;
