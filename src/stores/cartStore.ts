import { create } from "zustand";
export interface CartItem { id: string; name: string; price: number; quantity: number; image?: string; slug?: string }
interface CartState { items: CartItem[]; addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void; removeItem: (id: string) => void; updateQuantity: (id: string, quantity: number) => void; clearCart: () => void }
export const useCartStore = create<CartState>((set) => ({
  items: [],
  addItem: (item, quantity = 1) => set((state) => { const found = state.items.find((x) => x.id === item.id); return { items: found ? state.items.map((x) => x.id === item.id ? { ...x, quantity: x.quantity + quantity } : x) : [...state.items, { ...item, quantity }] }; }),
  removeItem: (id) => set((state) => ({ items: state.items.filter((x) => x.id !== id) })),
  updateQuantity: (id, quantity) => set((state) => ({ items: quantity <= 0 ? state.items.filter((x) => x.id !== id) : state.items.map((x) => x.id === id ? { ...x, quantity } : x) })),
  clearCart: () => set({ items: [] }),
}));
