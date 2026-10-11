"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cartService } from "@/features/cart/services/cartService";
import { useCartStore } from "@/stores/cart.store";
import { useGuestCartStore, type GuestCartProduct } from "@/stores/guestCart.store";
import { useAuthStore } from "@/stores/auth.store";
import { CartItemResponse } from "@/types/cart";
import { getEffectivePrice } from "@/utils/price";

// ─── Types ────────────────────────────────────────────────────────────────────

interface CartQueryData {
  data: {
    items: CartItemResponse[];
  };
}

export interface AddToCartVariables {
  productId: string;
  quantity: number;
  // Ảnh chụp sản phẩm để giỏ khách vãng lai hiển thị được (không bắt buộc khi đã đăng nhập)
  product?: GuestCartProduct;
}

// ─── Constants ────────────────────────────────────────────────────────────────

export const CART_QUERY_KEY = ["cart"] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const patchQuantityInCache = (
  old: CartQueryData | undefined,
  productId: string,
  quantity: number,
): CartQueryData | undefined => {
  if (!old?.data?.items) return old;
  return {
    ...old,
    data: {
      ...old.data,
      items: old.data.items.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item,
      ),
    },
  };
};

const useIsGuest = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isSessionReady = useAuthStore((s) => s.isSessionReady);
  return isSessionReady && !isAuthenticated;
};

// ─── Hook: Fetch cart ─────────────────────────────────────────────────────────

export const useFetchCart = (enabled = true) => {
  const { setItems, setLoading, setError } = useCartStore();

  return useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: async () => {
      setLoading(true);
      try {
        const data = await cartService.fetchCart();
        setItems(data.data.items);
        setError(null);
        return data;
      } catch (error: unknown) {
        const errorMsg =
          error instanceof Error ? error.message : "Lỗi khi lấy giỏ hàng";
        setError(errorMsg);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    enabled,
    refetchOnWindowFocus: false,
  });
};

// ─── Hook: Gộp giỏ khách vãng lai sau đăng nhập ───────────────────────────────

export const useMergeGuestCart = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const guest = useGuestCartStore.getState();
      const payload = guest.toMergePayload();
      if (payload.length === 0) return null;
      const result = await cartService.mergeCart(payload);
      guest.clear();
      return result;
    },
    onSettled: async () => {
      await queryClient.refetchQueries({ queryKey: CART_QUERY_KEY });
    },
  });
};

// ─── Hook: Add to cart ────────────────────────────────────────────────────────

export const useAddToCart = () => {
  const queryClient = useQueryClient();
  const { setError } = useCartStore();
  const isGuest = useIsGuest();

  return useMutation({
    mutationFn: async ({ productId, quantity, product }: AddToCartVariables) => {
      if (isGuest) {
        if (!product) throw new Error("Thiếu thông tin sản phẩm");
        useGuestCartStore.getState().addItem(product, quantity);
        return;
      }
      await cartService.addItem(productId, quantity);
    },
    onSuccess: async () => {
      if (!isGuest) await queryClient.refetchQueries({ queryKey: CART_QUERY_KEY });
      setError(null);
    },
    onError: (error: unknown) => {
      const errorMsg =
        error instanceof Error
          ? error.message
          : "Lỗi khi thêm sản phẩm vào giỏ";
      setError(errorMsg);
    },
  });
};

// ─── Hook: Remove from cart ───────────────────────────────────────────────────

export const useRemoveFromCart = () => {
  const queryClient = useQueryClient();
  const { removeItem, setError, setItems } = useCartStore();
  const isGuest = useIsGuest();

  return useMutation({
    mutationFn: async (productId: string) => {
      if (isGuest) {
        useGuestCartStore.getState().removeItem(productId);
        return;
      }
      await cartService.removeItem(productId);
    },

    onMutate: async (productId) => {
      if (isGuest) return { previousData: undefined };
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previousData =
        queryClient.getQueryData<CartQueryData>(CART_QUERY_KEY);

      queryClient.setQueryData<CartQueryData>(CART_QUERY_KEY, (old) => {
        if (!old?.data?.items) return old;
        return {
          ...old,
          data: {
            ...old.data,
            items: old.data.items.filter(
              (item) => item.product.id !== productId,
            ),
          },
        };
      });

      removeItem(productId);
      setError(null);

      return { previousData };
    },

    onError: (error: unknown, _productId, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(CART_QUERY_KEY, context.previousData);
        setItems(context.previousData.data.items);
      }
      const errorMsg =
        error instanceof Error ? error.message : "Lỗi khi xóa sản phẩm";
      setError(errorMsg);
    },
  });
};

// ─── Hook: Update quantity ────────────────────────────────────────────────────

export const useUpdateCartQuantity = () => {
  const queryClient = useQueryClient();
  const { updateQuantity, setError, setItems } = useCartStore();
  const isGuest = useIsGuest();

  return useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      if (isGuest) {
        useGuestCartStore.getState().updateQuantity(productId, quantity);
        return;
      }
      await cartService.updateQuantity(productId, quantity);
    },

    onMutate: async ({ productId, quantity }) => {
      if (isGuest) return { previousData: undefined };
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previousData =
        queryClient.getQueryData<CartQueryData>(CART_QUERY_KEY);

      queryClient.setQueryData<CartQueryData>(CART_QUERY_KEY, (old) =>
        patchQuantityInCache(old, productId, quantity),
      );

      updateQuantity(productId, quantity);
      setError(null);

      return { previousData };
    },

    onError: (error: unknown, _variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(CART_QUERY_KEY, context.previousData);
        setItems(context.previousData.data.items);
      }
      const errorMsg =
        error instanceof Error ? error.message : "Lỗi khi cập nhật số lượng";
      setError(errorMsg);
    },
  });
};

// ─── Hook: Clear cart ─────────────────────────────────────────────────────────

export const useClearCart = () => {
  const queryClient = useQueryClient();
  const { clearCart, setError, setItems } = useCartStore();
  const isGuest = useIsGuest();

  return useMutation({
    mutationFn: async () => {
      if (isGuest) {
        useGuestCartStore.getState().clear();
        return;
      }
      await cartService.clearCart();
    },

    onMutate: async () => {
      if (isGuest) return { previousData: undefined };
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previousData =
        queryClient.getQueryData<CartQueryData>(CART_QUERY_KEY);

      queryClient.setQueryData<CartQueryData>(CART_QUERY_KEY, (old) => {
        if (!old) return old;
        return { ...old, data: { ...old.data, items: [] } };
      });

      clearCart();
      setError(null);

      return { previousData };
    },

    onError: (error: unknown, _variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(CART_QUERY_KEY, context.previousData);
        setItems(context.previousData.data.items);
      }
      const errorMsg =
        error instanceof Error ? error.message : "Lỗi khi xóa giỏ hàng";
      setError(errorMsg);
    },
  });
};

// ─── Hook: Read cart state ────────────────────────────────────────────────────
// Đã đăng nhập → giỏ server (Zustand cart.store); khách vãng lai → giỏ trình duyệt.

export const useCart = () => {
  const isGuest = useIsGuest();
  const serverItems = useCartStore((state) => state.items);
  const isLoading = useCartStore((state) => state.isLoading);
  const error = useCartStore((state) => state.error);
  const guestItems = useGuestCartStore((state) => state.items);

  const items = isGuest ? guestItems : serverItems;
  const total = items.reduce((acc, item) => acc + getEffectivePrice(item.product) * item.quantity, 0);
  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);

  return { items, total, itemCount, isLoading: isGuest ? false : isLoading, error, isGuest };
};
