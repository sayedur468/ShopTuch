import { create } from "zustand";
import { supabase } from "../lib/supabase";
export interface StoreOrder { id: string; [key: string]: unknown }
interface OrderState { orders: StoreOrder[]; loading: boolean; error: string | null; fetchOrders: () => Promise<void>; setOrders: (orders: StoreOrder[]) => void }
export const useOrderStore = create<OrderState>((set) => ({
  orders: [], loading: false, error: null, setOrders: (orders) => set({ orders }),
  fetchOrders: async () => {
    if (!supabase) { set({ loading: false, error: "Supabase is not configured." }); return; }
    set({ loading: true, error: null });
    const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (error) set({ loading: false, error: error.message });
    else set({ orders: (data ?? []) as StoreOrder[], loading: false });
  },
}));
