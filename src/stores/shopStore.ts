
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DemoProduct } from "../data/demoProducts";
import type { Product } from "../types";

export interface CartProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  sku: string;
  tag?: string;
  image: string;
  description: string;
  currency?: string;
}

export interface CartLine {
  product: CartProduct;
  quantity: number;
  size: string;
  color: string;
  variantId?: string;
}

interface ShopState {
  cart: CartLine[];
  wishlist: string[];
  addToCart: (
    product: DemoProduct | Product,
    size: string,
    color: string,
    quantity?: number,
    variantId?: string
  ) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
}

const normalizeProduct = (
  product: DemoProduct | Product
): CartProduct => {
  if ("regular_price" in product) {
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      category: product.category?.name ?? "",
      price: product.sale_price ?? product.regular_price,
      sku: product.sku,
      image: product.image_url ?? "",
      description: product.description ?? "",
      currency: product.currency,
    };
  }

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    category: product.category,
    price: product.price,
    sku: product.sku,
    tag: product.tag,
    image: product.image,
    description: product.description,
  };
};

export const cartKey = (
  line: Pick<CartLine, "product" | "size" | "color" | "variantId">
) =>
  line.variantId
    ? `${line.product.id}::variant::${line.variantId}`
    : `${line.product.id}::${line.size}::${line.color}`;

export const useShopStore = create<ShopState>()(
  persist(
    (set) => ({
      cart: [],
      wishlist: [],

      addToCart: (
        product,
        size,
        color,
        quantity = 1,
        variantId
      ) =>
        set((state) => {
          const normalizedProduct = normalizeProduct(product);

          const newLine: CartLine = {
            product: normalizedProduct,
            size,
            color,
            quantity,
            ...(variantId ? { variantId } : {}),
          };

          const key = cartKey(newLine);

          const existing = state.cart.find(
            (line) => cartKey(line) === key
          );

          return {
            cart: existing
              ? state.cart.map((line) =>
                  cartKey(line) === key
                    ? {
                        ...line,
                        quantity: line.quantity + quantity,
                      }
                    : line
                )
              : [...state.cart, newLine],
          };
        }),

      updateQuantity: (key, quantity) =>
        set((state) => ({
          cart:
            quantity < 1
              ? state.cart.filter((line) => cartKey(line) !== key)
              : state.cart.map((line) =>
                  cartKey(line) === key
                    ? {
                        ...line,
                        quantity: Math.min(99, quantity),
                      }
                    : line
                ),
        })),

      removeFromCart: (key) =>
        set((state) => ({
          cart: state.cart.filter(
            (line) => cartKey(line) !== key
          ),
        })),

      clearCart: () => set({ cart: [] }),

      toggleWishlist: (productId) =>
        set((state) => ({
          wishlist: state.wishlist.includes(productId)
            ? state.wishlist.filter((id) => id !== productId)
            : [...state.wishlist, productId],
        })),
    }),
    {
      name: "shoptuch-shopping-v1",
    }
  )
);
