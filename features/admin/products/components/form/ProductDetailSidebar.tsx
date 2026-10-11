// Sidebar component - cột phải với status, tồn kho, category
import { Trash2 } from "lucide-react";
import { StatusSection, CategorySection } from "./index";
import type { Category } from "./index";

type ProductStatus = "active" | "hidden" | "draft";

interface ProductDetailSidebarProps {
  status: ProductStatus;
  onStatusChange: (value: ProductStatus) => void;
  isAvailable: boolean;
  onIsAvailableChange: (value: boolean) => void;
  stockQuantity: string;
  onStockQuantityChange: (value: string) => void;
  categories: Category[];
  selectedCategoryIds: string[];
  onSelectCategory: (categoryId: string) => void;
  onAddCategory: (categoryName: string, thumbFile: File | null, parentId: string | null) => Promise<void>;
  isLoadingCategories: boolean;
  onDeleteProduct?: () => void;
  isDeletingProduct?: boolean;
}

// Cột phải: Settings & actions
export function ProductDetailSidebar({
  status,
  onStatusChange,
  isAvailable,
  onIsAvailableChange,
  stockQuantity,
  onStockQuantityChange,
  categories,
  selectedCategoryIds,
  onSelectCategory,
  onAddCategory,
  isLoadingCategories,
  onDeleteProduct,
  isDeletingProduct,
}: ProductDetailSidebarProps) {
  return (
    <div className="space-y-6 sm:space-y-8">
      <StatusSection
        status={status}
        onStatusChange={onStatusChange}
        isAvailable={isAvailable}
        onIsAvailableChange={onIsAvailableChange}
        stockQuantity={stockQuantity}
        onStockQuantityChange={onStockQuantityChange}
      />

      <CategorySection
        categories={categories}
        selectedCategoryIds={selectedCategoryIds}
        onSelectCategory={onSelectCategory}
        onAddCategory={onAddCategory}
        isLoadingCategories={isLoadingCategories}
      />

      {onDeleteProduct && (
        <div className="border-t border-slate-200 pt-6">
          <button
            type="button"
            onClick={onDeleteProduct}
            disabled={isDeletingProduct}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-danger border border-danger/40 rounded-lg hover:bg-danger/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Trash2 size={16} />
            Xóa sản phẩm
          </button>
        </div>
      )}
    </div>
  );
}
