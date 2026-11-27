import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DemoProduct } from "../data/demoProducts";

export interface CartLine { product: DemoProduct; quantity: number; size: string; color: string }
interface ShopState {
  cart: CartLine[];
  wishlist: string[];
  addToCart: (product: DemoProduct, size: string, color: string, quantity?: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
}
export const cartKey = (line: Pick<CartLine, "product" | "size" | "color">) => `${line.product.id}::${line.size}::${line.color}`;
export const useShopStore = create<ShopState>()(persist((set) => ({
  cart: [], wishlist: [],
  addToCart: (product, size, color, quantity = 1) => set((state) => {
    const key = cartKey({ product, size, color });
    const existing = state.cart.find((line) => cartKey(line) === key);
    return { cart: existing ? state.cart.map((line) => cartKey(line) === key ? { ...line, quantity: line.quantity + quantity } : line) : [...state.cart, { product, size, color, quantity }] };
  }),
  updateQuantity: (key, quantity) => set((state) => ({ cart: quantity < 1 ? state.cart.filter((line) => cartKey(line) !== key) : state.cart.map((line) => cartKey(line) === key ? { ...line, quantity: Math.min(99, quantity) } : line) })),
  removeFromCart: (key) => set((state) => ({ cart: state.cart.filter((line) => cartKey(line) !== key) })),
  clearCart: () => set({ cart: [] }),
  toggleWishlist: (productId) => set((state) => ({ wishlist: state.wishlist.includes(productId) ? state.wishlist.filter((id) => id !== productId) : [...state.wishlist, productId] })),
}), { name: "shoptuch-shopping-v1" }));
