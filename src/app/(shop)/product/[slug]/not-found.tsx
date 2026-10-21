import { ProductUnavailable } from "@/features/catalog/components/product/ProductUnavailable";

// Removed (soft-deleted) or unknown products: status 404 (PRODUCT-PAGE.md section 11).
export default function ProductNotFound() {
  return <ProductUnavailable />;
}
