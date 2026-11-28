export type AppRole = "super_admin" | "store_manager" | "product_manager" | "order_manager";
export interface Profile { id: string; full_name: string | null; phone: string | null }
export interface Category { id: string; name: string; slug: string; description?: string | null; image_url?: string | null }
export interface Product { id: string; category_id?: string | null; name: string; slug: string; description: string; regular_price: number; sale_price: number | null; currency: string; sku: string; is_demo: boolean; is_active: boolean; is_featured: boolean; is_best_seller: boolean; is_new: boolean; is_trending: boolean; category?: Category; image_url?: string }
