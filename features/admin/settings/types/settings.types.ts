export interface ShopConfig {
  shopName: string;
  phone: string;
  email: string;
  address: string;
  slogan: string;
  mapIframeUrl: string;
}

export interface SocialLinks {
  zalo: string;
  facebook: string;
  instagram: string;
  tiktok: string;
}

export interface ChatSettings {
  welcomeMessage: string;
  waitMessage: string;
}

export interface HomeBanner {
  image: string;
  badgeText: string;
  title: string;
  titleHighlight: string;
  description: string;
  primaryBtn: string;
  secondaryBtn: string;
  primaryLink: string;
  secondaryLink: string;
}

export interface AboutPage {
  heroImage: string;
  badgeText: string;
  title: string;
  titleItalic: string;
  description: string[];
  coreValues: CoreValue[];
}

export interface CoreValue {
  title: string;
  description: string;
  iconName: string;
}

export interface BankTransfer {
  bankName: string;
  // Mã ngân hàng VietQR (MB, VCB, TCB, ACB, ...) — dùng sinh QR động theo mã đơn
  bankCode?: string;
  accountNumber: string;
  accountName: string;
  branch: string;
  qrCodeUrl: string;
}

export interface PaymentConfig {
  bankTransfer: BankTransfer;
  codEnabled?: boolean;
  codMaxOrderValue?: number;
}

// GĐ3: giao hàng theo khung giờ
export interface DeliverySlotConfig {
  id: string;
  label: string;
  start: string; // HH:mm
  end: string; // HH:mm
  surcharge?: number;
  isExpress?: boolean;
}

export interface PeakDayConfig {
  date: string; // YYYY-MM-DD
  label?: string;
  surchargePercent?: number;
  surchargeAmount?: number;
}

export interface DeliveryConfig {
  slots: DeliverySlotConfig[];
  sameDayCutoff: string;
  minLeadHours: number;
  maxDaysAhead: number;
  holidays: string[];
  peakDays: PeakDayConfig[];
}

export interface ShippingConfig {
  defaultFee: number | null;
  freeShippingThreshold: number | null;
}

export interface PoliciesConfig {
  shipping: string;
  returns: string;
  privacy: string;
  terms: string;
  payment: string;
  faq: { q: string; a: string }[];
}

export interface SystemSettings {
  shopConfig: ShopConfig;
  socialLinks: SocialLinks;
  chatSettings: ChatSettings;
  homeBanners: HomeBanner[];
  aboutPage: AboutPage;
  paymentConfig: PaymentConfig;
  deliveryConfig?: DeliveryConfig;
  shippingConfig?: ShippingConfig;
  policies?: PoliciesConfig;
}
