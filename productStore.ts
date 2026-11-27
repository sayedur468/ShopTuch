import { create } from "zustand";
import type { Product } from "../types";
import { supabase } from "../lib/supabase";
interface ProductState { products: Product[]; loading: boolean; error: string | null; fetchProducts: () => Promise<void>; setProducts: (products: Product[]) => void }
export const useProductStore = create<ProductState>((set) => ({
  products: [], loading: false, error: null,
  setProducts: (products) => set({ products }),
  fetchProducts: async () => {
    if (!supabase) { set({ loading: false, error: "Supabase is not configured." }); return; }
    set({ loading: true, error: null });
    const { data, error } = await supabase.from("products").select("*").eq("is_active", true);
    if (error) set({ loading: false, error: error.message });
    else set({ products: (data ?? []) as Product[], loading: false });
  },
}));
