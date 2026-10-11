import { useEffect, useState } from "react";

// Trả về giá trị sau khi ngừng thay đổi `delay` ms (dùng cho query phụ thuộc đầu vào gõ tay)
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
