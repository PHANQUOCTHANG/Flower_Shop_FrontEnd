import { useState, useCallback } from "react";
import { useParams } from "next/navigation";
// Dùng hook chuyên biệt của feature product-detail (có sẵn addToCart, similarProducts)
import { useProductDetail } from "@/features/product-detail/hooks/useProductDetail";
import { getMaxPurchaseQty, isProductPurchasable } from "@/types/product";

export function useProductDetailLogic() {
  const params = useParams();
  const slug = params.slug as string;

  const {
    product,
    similarProducts,
    loading,
    error,
    addToCart,
    isAddingToCart,
  } = useProductDetail({ slug });

  const [activeTab, setActiveTab] = useState<"description" | "reviews">("description");
  const [rawQuantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Còn mua được không + tối đa bao nhiêu (tồn kho / 50 mỗi dòng)
  const isAvailable = product ? isProductPurchasable(product) : true;
  const maxQuantity = product ? getMaxPurchaseQty(product) : 50;
  // Tồn kho giảm trong lúc xem → số lượng hiển thị không vượt mức còn mua được
  const quantity = Math.max(1, Math.min(rawQuantity, Math.max(1, maxQuantity)));

  const showAlert = useCallback((type: "success" | "error", message: string) => {
    setAlert({ type, message });
  }, []);

  const handleQuantityChange = useCallback(
    (type: "inc" | "dec") => {
      setQuantity((prev) => {
        if (type === "inc") return Math.min(prev + 1, maxQuantity);
        if (type === "dec" && prev > 1) return prev - 1;
        return prev;
      });
    },
    [maxQuantity],
  );

  // Thêm vào giỏ — khách vãng lai cũng được (giỏ lưu trình duyệt, gộp khi đăng nhập)
  const handleAddToCart = useCallback(
    async (qty: number) => {
      if (!isAvailable) {
        showAlert("error", "Sản phẩm tạm hết hàng");
        return;
      }
      try {
        await addToCart(qty);
        showAlert("success", "Thêm vào giỏ hàng thành công!");
        setQuantity(1);
      } catch (err) {
        showAlert("error", err instanceof Error ? err.message : "Có lỗi xảy ra khi thêm vào giỏ hàng");
      }
    },
    [isAvailable, addToCart, showAlert],
  );

  return {
    state: {
      slug,
      product,
      similarProducts,
      loading,
      error,
      activeTab,
      quantity,
      activeImage,
      alert,
      isAdding: isAddingToCart,
      isAvailable,
      maxQuantity,
    },
    actions: {
      setActiveTab,
      setQuantity,
      setActiveImage,
      setAlert,
      handleQuantityChange,
      handleAddToCart,
    },
  };
}
