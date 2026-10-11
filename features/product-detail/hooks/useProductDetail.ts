import { productDetailService } from "@/features/product-detail/services/productDetailService";
import { useQuery } from "@tanstack/react-query";
import { useAddToCart } from "@/features/cart/hooks";

export const useProductDetail = (params?: { slug?: string; id?: string }) => {
  // Query lấy chi tiết sản phẩm
  const productQuery = useQuery({
    queryKey: ["product-detail", params],
    queryFn: () => productDetailService.getProductDetail(params),
    enabled: !!(params?.slug || params?.id),
    placeholderData: (previousData) => previousData,
  });

  // Query lấy sản phẩm cùng danh mục
  const relatedProductsQuery = useQuery({
    queryKey: ["related-products", productQuery.data?.product?.categories[0]?.slug],
    queryFn: () =>
      productDetailService.getRelatedProducts(
        productQuery.data?.product?.categories[0]?.slug || "",
        4,
      ),
    enabled: !!productQuery.data?.product?.categories[0]?.slug,
  });

  // Mutation thêm vào giỏ hàng (có ảnh chụp sản phẩm cho giỏ khách vãng lai)
  const { mutateAsync: addToCart, isPending: isAddingToCart } = useAddToCart();

  const handleAddToCart = async (quantity: number = 1) => {
    const product = productQuery.data?.product;
    if (!product?.id) return;

    await addToCart({
      productId: product.id,
      quantity,
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        salePrice: product.salePrice ?? undefined,
        thumbnailUrl: product.thumbnailUrl ?? "",
        stockQuantity: product.stockQuantity ?? null,
        isAvailable: product.isAvailable,
        status: product.status,
      },
    });
  };

  // Loại bỏ chính sản phẩm đang xem khỏi danh sách liên quan
  const relatedProducts = relatedProductsQuery.data?.filter(
    (item) => item.slug !== params?.slug,
  );

  return {
    product: productQuery.data?.product,
    similarProducts: relatedProducts || [],
    loading: productQuery.isPending,
    fetching: productQuery.isFetching,
    relatedLoading: relatedProductsQuery.isPending,
    error: productQuery.error ?? null,
    refetch: productQuery.refetch,
    addToCart: handleAddToCart,
    isAddingToCart,
  };
};
