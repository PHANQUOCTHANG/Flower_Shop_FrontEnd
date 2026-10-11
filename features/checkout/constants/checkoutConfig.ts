// Config cho trang checkout
export const CHECKOUT_CONFIG = {
  ROUTE: "/checkout" as const,
  CART_ROUTE: "/cart" as const,
  HOME_ROUTE: "/" as const,
  ORDER_COMPLETED_ROUTE: "/order-completed" as const,
  STEP_NAME: "checkout" as const,
  NAVIGATION_DELAY: 2000,
  ALERT_DURATION_ERROR: 4000,
  ALERT_DURATION_SUCCESS: 2000,
  CARD_MESSAGE_MAX: 500,
  NOTE_MAX: 500,
} as const;

// Màu sắc trang checkout
export const CHECKOUT_COLORS = {
  BACKGROUND: "#fcfbf9",
  TEXT: "#1b0d11",
  BORDER: "#FCE9ED",
  BORDER_GRAY: "gray-100",
  ACCENT: "#EE2B5B",
  ACCENT_HOVER: "#B3163B",
} as const;

// Validation messages
export const VALIDATION_MESSAGES = {
  NAME_REQUIRED: "Tên người nhận không được để trống",
  NAME_MAX: "Tên tối đa 150 ký tự",
  ADDRESS_REQUIRED: "Vui lòng chọn Tỉnh/Thành, Quận/Huyện và Phường/Xã",
  STREET_REQUIRED: "Vui lòng nhập số nhà, tên đường",
  STREET_MIN: "Địa chỉ chi tiết quá ngắn",
  PHONE_REQUIRED: "Số điện thoại không được để trống",
  PHONE_INVALID: "Số điện thoại không hợp lệ (Ví dụ: 0901234567)",
  SENDER_PHONE_INVALID: "Số điện thoại người đặt không hợp lệ",
  DELIVERY_REQUIRED: "Vui lòng chọn ngày và khung giờ giao",
  CARD_MAX: "Lời nhắn trên thiệp tối đa 500 ký tự",
  NOTE_MAX: "Ghi chú tối đa 500 ký tự",
  FORM_ERROR: "Vui lòng kiểm tra lại các trường báo đỏ ở trên",
  CART_EMPTY: "Giỏ hàng trống, vui lòng thêm sản phẩm",
  ORDER_SUCCESS: "Đặt hàng thành công!",
  ORDER_ERROR: "Có lỗi xảy ra khi đặt hàng",
} as const;

// Regex patterns
export const PATTERNS = {
  // Format: 0912345678 hoặc +84912345678
  PHONE: /^(0|\+84)[35789][0-9]{8}$/,
} as const;

// Mẫu lời nhắn trên thiệp
export const CARD_MESSAGE_TEMPLATES: { label: string; text: string }[] = [
  { label: "Sinh nhật", text: "Chúc mừng sinh nhật! Mong mọi điều tốt đẹp nhất sẽ đến với bạn trong năm mới của tuổi mới." },
  { label: "Tình yêu", text: "Gửi tới người mình yêu thương nhất. Cảm ơn vì đã luôn ở bên." },
  { label: "Cảm ơn", text: "Xin gửi lời cảm ơn chân thành nhất. Mong bạn luôn hạnh phúc và bình an." },
  { label: "Chúc mừng", text: "Chúc mừng thành công của bạn! Chặng đường phía trước còn nhiều điều rực rỡ hơn nữa." },
  { label: "Chia buồn", text: "Thành kính phân ưu cùng gia quyến. Mong gia đình sớm vượt qua nỗi đau này." },
  { label: "Sức khoẻ", text: "Chúc bạn mau khoẻ lại. Mọi người đều đang mong chờ ngày gặp lại bạn." },
];
