
import { create } from "zustand";
import type { Category, Product } from "../types";
import { supabase } from "../lib/supabase";

interface ProductState {
  products: Product[];
  loading: boolean;
  error: string | null;
  fetchProducts: () => Promise<void>;
  setProducts: (products: Product[]) => void;
}

export const useProductStore = create<ProductState>((set) => ({
  products: [],
  loading: false,
  error: null,

  setProducts: (products) => set({ products }),

  fetchProducts: async () => {
    if (!supabase) {
      set({
        loading: false,
        error: "Supabase is not configured.",
      });
      return;
    }

    set({ loading: true, error: null });

    try {
      // Load active products
      const { data: productData, error: productError } =
        await supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: false });

      if (productError) throw productError;

      const products = productData ?? [];

      if (products.length === 0) {
        set({
          products: [],
          loading: false,
          error: null,
        });
        return;
      }

      // Collect category IDs
      const categoryIds = [
        ...new Set(
          products
            .map((product) => product.category_id)
            .filter((id): id is string => Boolean(id))
        ),
      ];

      // Load categories
      const categoryMap = new Map<string, Category>();

      if (categoryIds.length > 0) {
        const { data: categoryData, error: categoryError } =
          await supabase
            .from("categories")
            .select("id, name, slug, description, image_url")
            .in("id", categoryIds);

        if (categoryError) throw categoryError;

        (categoryData ?? []).forEach((category) => {
          categoryMap.set(category.id, category as Category);
        });
      }

      // Load product images
      const { data: imageData, error: imageError } =
        await supabase
          .from("product_images")
          .select("id, product_id, url, alt, sort_order")
          .in(
            "product_id",
            products.map((product) => product.id)
          )
          .order("sort_order", { ascending: true });

      if (imageError) throw imageError;

      // Keep the first image of each product
      const imageMap = new Map<string, string>();

      (imageData ?? []).forEach((image) => {
        if (!imageMap.has(image.product_id)) {
          imageMap.set(image.product_id, image.url);
        }
      });

      // Combine products, categories and images
      const formattedProducts = products.map((product) => ({
        ...product,
        category: product.category_id
          ? categoryMap.get(product.category_id)
          : undefined,
        image_url: imageMap.get(product.id) ?? undefined,
      })) as Product[];

      set({
        products: formattedProducts,
        loading: false,
        error: null,
      });
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load products.",
      });
    }
  },
}));
