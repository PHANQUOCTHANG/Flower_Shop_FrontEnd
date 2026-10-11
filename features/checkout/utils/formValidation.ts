import { VALIDATION_MESSAGES, PATTERNS, CHECKOUT_CONFIG } from "../constants/checkoutConfig";

export interface ValidationErrors {
  [key: string]: string;
}

export interface FormData {
  name: string;
  shippingPhone: string;
  provinceCode: string;
  districtCode: string;
  wardCode: string;
  streetDetail: string;
  senderPhone: string;
  cardMessage: string;
  note: string;
  deliveryDate: string;
  deliverySlot: string;
}

const normalizePhone = (value: string) => value.trim().replace(/[\s.-]/g, "");

// Validate form data & return errors (khớp CheckoutSchema ở backend)
export function validateCheckoutForm(data: FormData): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!data.name || data.name.trim().length === 0) {
    errors.name = VALIDATION_MESSAGES.NAME_REQUIRED;
  } else if (data.name.trim().length > 150) {
    errors.name = VALIDATION_MESSAGES.NAME_MAX;
  }

  if (!data.shippingPhone || data.shippingPhone.trim().length === 0) {
    errors.shippingPhone = VALIDATION_MESSAGES.PHONE_REQUIRED;
  } else if (!PATTERNS.PHONE.test(normalizePhone(data.shippingPhone))) {
    errors.shippingPhone = VALIDATION_MESSAGES.PHONE_INVALID;
  }

  if (data.senderPhone && !PATTERNS.PHONE.test(normalizePhone(data.senderPhone))) {
    errors.senderPhone = VALIDATION_MESSAGES.SENDER_PHONE_INVALID;
  }

  if (!data.provinceCode || !data.districtCode || !data.wardCode) {
    errors.address = VALIDATION_MESSAGES.ADDRESS_REQUIRED;
  }

  if (!data.streetDetail || data.streetDetail.trim().length === 0) {
    errors.streetDetail = VALIDATION_MESSAGES.STREET_REQUIRED;
  } else if (data.streetDetail.trim().length < 3) {
    errors.streetDetail = VALIDATION_MESSAGES.STREET_MIN;
  }

  if (!data.deliveryDate || !data.deliverySlot) {
    errors.delivery = VALIDATION_MESSAGES.DELIVERY_REQUIRED;
  }

  if (data.cardMessage && data.cardMessage.trim().length > CHECKOUT_CONFIG.CARD_MESSAGE_MAX) {
    errors.cardMessage = VALIDATION_MESSAGES.CARD_MAX;
  }

  if (data.note && data.note.trim().length > CHECKOUT_CONFIG.NOTE_MAX) {
    errors.note = VALIDATION_MESSAGES.NOTE_MAX;
  }

  return errors;
}
