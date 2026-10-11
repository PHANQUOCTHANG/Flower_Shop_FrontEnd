"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Alert from "@/components/ui/Alert";

// Hooks & utilities
import { useCreateProduct } from "@/features/admin/products/hooks/useProducts";
import { useProductForm } from "@/features/admin/products/hooks/useProductForm";
import { logFormData } from "@/features/admin/products/utils/formSubmission";
import { resolveThumbnailForSubmit } from "@/features/admin/products/utils/resolveThumbnail";

// Components
import {
  ProductDetailHeader,
  ProductDetailFormContent,
  ProductDetailSidebar,
  ProductDetailFooter,
} from "@/features/admin/products/components/form";

// Constants
import {
  PRODUCT_CONFIG,
  PRODUCT_MESSAGES,
} from "@/features/admin/products/constants/productConfig";

// Trang tạo sản phẩm mới

export default function AddNewProductPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Lấy hàm tạo sản phẩm
  const {
    createProductAsync: createProductHook,
    isPending: isProductCreating,
  } = useCreateProduct();

  // Hooks cho form management
  const { refs, state, actions } = useProductForm();

  // Destructure refs
  const { basicInfoRef, shortDescEditorRef, descEditorRef } = refs;

  // Destructure state
  const {
    alertState,
    name,
    status,
    price,
    comparePrice,
    sku,
    isAvailable,
    stockQuantity,
    categories,
    selectedCategoryIds,
    images,
    isDragging,
    initialPrimaryImageId,
    hadInitialThumbnail,
    loadingCategories,
  } = state;

  // Destructure actions
  const {
    setAlertState,
    setName,
    setStatus,
    setPrice,
    setComparePrice,
    setSku,
    setIsAvailable,
    setStockQuantity,
    addFiles,
    handleRemoveImage,
    reorderImages,
    setPrimaryImage,
    handleAddCategory,
    handleSelectCategory,
    setIsDragging,
    resetForm,
    validateForm,
  } = actions;

  // Xử lý submit form - validate & tạo sản phẩm
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProductCreating) return;

    // Validate form
    const errorMsg = validateForm();
    if (errorMsg) {
      setAlertState({ type: "error", message: errorMsg });
      return;
    }

    startTransition(async () => {
      try {
        // Lấy HTML content từ các editor
        const shortDesc = shortDescEditorRef.current?.getHTML() ?? "";
        const desc = descEditorRef.current?.getHTML() ?? "";

        // Tạo FormData chứa files thực tế
        const formDataToSend = new FormData();

        // Thêm text fields
        formDataToSend.append("name", name.trim());
        if (shortDesc.trim())
          formDataToSend.append(
            "shortDescription",
            shortDesc.trim(),
          );
        if (desc.trim()) formDataToSend.append("description", desc.trim());
        formDataToSend.append("price", String(parseFloat(price) || 0));
        if (comparePrice)
          formDataToSend.append(
            "comparePrice",
            String(parseFloat(comparePrice)),
          );
        if (sku.trim()) formDataToSend.append("sku", sku.trim());
        formDataToSend.append("status", status);
        formDataToSend.append("isAvailable", isAvailable ? "true" : "false");
        formDataToSend.append("stockQuantity", stockQuantity.trim());

        // Thêm categories
        selectedCategoryIds.forEach((id) => {
          formDataToSend.append("categoryIds", id);
        });

        // Thêm thumbnail — suy ra từ ảnh đầu tiên trong thư viện
        const thumbnailResult = await resolveThumbnailForSubmit({
          images,
          initialPrimaryImageId,
          hadInitialThumbnail,
        });
        if (thumbnailResult.file) {
          formDataToSend.append("thumbnail", thumbnailResult.file);
        }

        // Thêm gallery images
        images.forEach((img) => {
          if (img.file) {
            formDataToSend.append("images", img.file);
          }
        });

        // Log dữ liệu cho debugging
        console.log("📦 Dữ liệu tạo sản phẩm mới:");
        logFormData(formDataToSend as any);

        // Gọi API tạo
        await createProductHook(formDataToSend as any);

        setAlertState({
          type: "success",
          message: PRODUCT_MESSAGES.CREATE_SUCCESS,
        });

        // Reset form
        resetForm();
        setTimeout(
          () => router.push(PRODUCT_CONFIG.PRODUCTS_LIST_ROUTE),
          PRODUCT_CONFIG.REDIRECT_DELAY,
        );
      } catch (error) {
        console.error("❌ Lỗi tạo sản phẩm:", error);
        setAlertState({
          type: "error",
          message: PRODUCT_MESSAGES.CREATE_ERROR,
        });
      }
    });
  };

  return (
    <div
      className="min-h-full flex flex-col font-sans text-slate-900"
      style={{ backgroundColor: PRODUCT_CONFIG.BACKGROUND_COLOR }}
    >
      {/* Alert */}
      {alertState && (
        <div className="fixed top-4 right-4 z-50">
          <Alert
            type={alertState.type}
            message={alertState.message}
            onClose={() => setAlertState(null)}
            autoClose={true}
            duration={PRODUCT_CONFIG.ALERT_DURATION}
          />
        </div>
      )}

      {/* Header */}
      <ProductDetailHeader isEdit={false} />

      {/* Form container */}
      <div className="flex-1 px-4 sm:px-6 md:px-8 py-6 md:py-8 max-w-[1400px] mx-auto w-full">
        <form
          id="product-form"
          className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          onSubmit={handleSubmit}
        >
          {/* Cột trái: Form sections */}
          <ProductDetailFormContent
            basicInfoRef={basicInfoRef}
            shortDescEditorRef={shortDescEditorRef}
            descEditorRef={descEditorRef}
            name={name}
            onNameChange={setName}
            price={price}
            onPriceChange={setPrice}
            comparePrice={comparePrice}
            onComparePriceChange={setComparePrice}
            sku={sku}
            onSkuChange={setSku}
            images={images}
            onFilesAdd={addFiles}
            onImageRemove={handleRemoveImage}
            onReorderImages={reorderImages}
            onSetPrimaryImage={setPrimaryImage}
            isDragging={isDragging}
            onDragEnter={() => setIsDragging(true)}
            onDragLeave={() => setIsDragging(false)}
          />

          {/* Cột phải: Settings (không hiển thị delete button) */}
          <ProductDetailSidebar
            status={status}
            onStatusChange={setStatus}
            isAvailable={isAvailable}
            onIsAvailableChange={setIsAvailable}
            stockQuantity={stockQuantity}
            onStockQuantityChange={setStockQuantity}
            categories={categories}
            selectedCategoryIds={selectedCategoryIds}
            onSelectCategory={handleSelectCategory}
            onAddCategory={handleAddCategory}
            isLoadingCategories={loadingCategories}
          />
        </form>
      </div>

      {/* Bottom action bar */}
      <ProductDetailFooter
        isUpdating={isProductCreating || isPending}
        onCancel={() => router.back()}
        onSubmit={() =>
          document
            .getElementById("product-form")
            ?.dispatchEvent(new Event("submit", { bubbles: true }))
        }
        submitLabel={PRODUCT_MESSAGES.PUBLISH_PRODUCT}
      />
    </div>
  );
}
