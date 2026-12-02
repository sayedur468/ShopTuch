import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Link } from "react-router-dom";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { useAuthStore } from "../stores/authStore";

type Tab = "overview" | "products" | "orders" | "categories" | "coupons" | "banners" | "settings" | "staff";
type Role = "super_admin" | "store_manager" | "product_manager" | "order_manager";
type Product = {
  id: string; name: string; slug: string; sku: string | null; description: string;
  regular_price: number; sale_price: number | null; category_id: string | null;
  specs: Record<string, unknown>; is_active: boolean; is_featured: boolean;
  is_best_seller: boolean; is_new: boolean; is_trending: boolean; created_at: string;
};
type Category = { id: string; name: string; slug: string; description: string | null; image_url: string | null; parent_id: string | null; sort_order: number; is_active: boolean };
type ProductImage = { id: string; product_id: string; url: string; alt: string; sort_order: number };
type Variant = { id: string; product_id: string; sku: string; size: string | null; color: string | null; price_override: number | null; is_active: boolean; quantity: number };
type Order = { id: string; order_number: string; status: string; payment_status: string; payment_method: string; grand_total: number; currency: string; guest_email: string | null; created_at: string };
type Coupon = { id: string; code: string; type: "percent" | "fixed"; value: number; min_subtotal: number | null; max_uses: number | null; used_count: number; expires_at: string | null; is_active: boolean };
type Banner = { id: string; image_url: string; alt: string; link_url: string | null; sort_order: number; is_active: boolean };
type ProductForm = {
  name: string; slug: string; sku: string; description: string; regular_price: string; sale_price: string;
  category_id: string; vendor: string; product_type: string; tags: string; seo_title: string; seo_description: string;
  barcode: string; cost_per_item: string; track_quantity: boolean; is_active: boolean;
  is_featured: boolean; is_best_seller: boolean; is_new: boolean; is_trending: boolean;
};
type VariantForm = { sku: string; size: string; color: string; price_override: string; quantity: string };
const emptyProduct: ProductForm = {
  name: "", slug: "", sku: "", description: "", regular_price: "", sale_price: "", category_id: "",
  vendor: "", product_type: "", tags: "", seo_title: "", seo_description: "", barcode: "",
  cost_per_item: "", track_quantity: true, is_active: false, is_featured: false,
  is_best_seller: false, is_new: false, is_trending: false,
};
const emptyVariant: VariantForm = { sku: "", size: "One Size", color: "Default", price_override: "", quantity: "0" };
const input: CSSProperties = { width: "100%", boxSizing: "border-box", padding: "11px 12px", border: "1px solid #d7d7d7", borderRadius: 6, background: "#fff", color: "#171717", font: "inherit", marginTop: 5 };
const button: CSSProperties = { border: 0, borderRadius: 6, padding: "10px 14px", background: "#171717", color: "#fff", cursor: "pointer", font: "inherit", fontSize: 13 };
const secondary: CSSProperties = { ...button, background: "#eee", color: "#171717" };
const panel: CSSProperties = { background: "#fff", border: "1px solid #e8e8e8", borderRadius: 10, padding: 16, marginBottom: 16 };
const label: CSSProperties = { display: "block", fontSize: 13, fontWeight: 600, marginBottom: 12 };
const money = (value: number, currency = "USD") => {
  try { return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(Number(value || 0)); }
  catch { return `${currency} ${Number(value || 0).toFixed(2)}`; }
};
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `product-${Date.now()}`;
const makeSku = (base: string, index = 0) => `${(base || "SHOP").toUpperCase().replace(/[^A-Z0-9]+/g, "-").slice(0, 18)}-${Date.now().toString(36).toUpperCase()}-${index}`;

function Field({ title, value, onChange, type = "text", placeholder = "" }: { title: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string }) {
  return <label style={label}>{title}<input style={input} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>;
}
function Check({ title, checked, onChange }: { title: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label style={{ display: "inline-flex", alignItems: "center", gap: 7, margin: "5px 14px 5px 0", fontSize: 13 }}><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{title}</label>;
}
function Notice({ children, danger = false }: { children: string; danger?: boolean }) {
  return <div role="status" style={{ padding: 12, borderRadius: 7, marginBottom: 12, background: danger ? "#fff0f0" : "#edf8ef", color: danger ? "#a11" : "#176b2c", fontSize: 13 }}>{children}</div>;
}

export default function AdminPage() {
  const roles = useAuthStore((state) => state.roles) as Role[];
  const db = useCallback(() => {
    if (!supabase) throw new Error("Supabase is not configured. Add your Supabase URL and anon key first.");
    return supabase;
  }, []);
  const isSuper = roles.includes("super_admin");
  const canCatalog = roles.some((role) => ["super_admin", "store_manager", "product_manager"].includes(role));
  const canOrders = roles.some((role) => ["super_admin", "store_manager", "order_manager"].includes(role));
  const canContent = canCatalog;
  const canSettings = roles.some((role) => ["super_admin", "store_manager"].includes(role));
  const [tab, setTab] = useState<Tab>("overview");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [staff, setStaff] = useState<{ user_id: string; role: Role }[]>([]);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProduct);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [variantForm, setVariantForm] = useState<VariantForm>(emptyVariant);
  const [newCategory, setNewCategory] = useState({ name: "", slug: "", description: "", image_url: "" });
  const [couponForm, setCouponForm] = useState({ code: "", type: "percent" as "percent" | "fixed", value: "", min_subtotal: "", max_uses: "", expires_at: "" });
  const [bannerForm, setBannerForm] = useState({ image_url: "", alt: "", link_url: "", sort_order: "0" });
  const [settingKey, setSettingKey] = useState("store");
  const [settingValue, setSettingValue] = useState('{\n  "name": "ShopTuch"\n}');
  const [staffUserId, setStaffUserId] = useState("");
  const [staffRole, setStaffRole] = useState<Role>("store_manager");

  const tabs = useMemo(() => [
    { id: "overview" as Tab, title: "Overview", show: true },
    { id: "products" as Tab, title: "Products", show: canCatalog },
    { id: "orders" as Tab, title: "Orders", show: canOrders },
    { id: "categories" as Tab, title: "Categories", show: canCatalog },
    { id: "coupons" as Tab, title: "Coupons", show: canCatalog },
    { id: "banners" as Tab, title: "Banners", show: canContent },
    { id: "settings" as Tab, title: "Settings", show: canSettings },
    { id: "staff" as Tab, title: "Staff", show: isSuper },
  ].filter((item) => item.show), [canCatalog, canOrders, canContent, canSettings, isSuper]);

  const load = useCallback(async () => {
    if (!supabase) return;
    setBusy(true); setError("");
    try {
      const client = db();
      const tasks: Promise<void>[] = [];
      if (canCatalog) {
        tasks.push((async () => { const { data, error: e } = await client.from("products").select("*").order("created_at", { ascending: false }).limit(200); if (e) throw e; setProducts((data ?? []) as Product[]); })());
        tasks.push((async () => { const { data, error: e } = await client.from("categories").select("*").order("sort_order"); if (e) throw e; setCategories((data ?? []) as Category[]); })());
        tasks.push((async () => { const { data, error: e } = await client.from("coupons").select("*").order("created_at", { ascending: false }); if (e) throw e; setCoupons((data ?? []) as Coupon[]); })());
      }
      if (canOrders) tasks.push((async () => { const { data, error: e } = await client.from("orders").select("id,order_number,status,payment_status,payment_method,grand_total,currency,guest_email,created_at").order("created_at", { ascending: false }).limit(200); if (e) throw e; setOrders((data ?? []) as Order[]); })());
      if (canContent) tasks.push((async () => { const { data, error: e } = await client.from("banners").select("*").order("sort_order"); if (e) throw e; setBanners((data ?? []) as Banner[]); })());
      if (isSuper) tasks.push((async () => { const { data, error: e } = await client.from("user_roles").select("user_id,role").order("user_id"); if (e) throw e; setStaff((data ?? []) as { user_id: string; role: Role }[]); })());
      await Promise.all(tasks);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load dashboard data."); }
    finally { setBusy(false); }
  }, [db, canCatalog, canOrders, canContent, isSuper]);

  useEffect(() => { void load(); }, [load]);

  async function perform(action: () => Promise<void>) {
    setBusy(true); setError(""); setMessage("");
    try { await action(); setMessage("Saved successfully."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "The action could not be completed."); }
    finally { setBusy(false); }
  }

  function updateProduct<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    setProductForm((current) => ({ ...current, [key]: value }));
  }
  function resetProduct() {
    setProductForm(emptyProduct); setEditingId(null); setImages([]); setSelectedImages([]); setVariants([]); setVariantForm(emptyVariant);
  }
  async function uploadProductImages(productId: string, files: File[]) {
    if (!files.length) return [];
    const client = db();
    const rows: Omit<ProductImage, "id">[] = [];
    for (const [index, file] of files.entries()) {
      if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not an image file.`);
      if (file.size > 10 * 1024 * 1024) throw new Error(`${file.name} is larger than 10 MB. Choose a smaller image.`);
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const storagePath = `${productId}/${Date.now()}-${index}-${safeName}`;
      const { error: uploadError } = await client.storage.from("product-images").upload(storagePath, file, {
        cacheControl: "3600", upsert: false, contentType: file.type,
      });
      if (uploadError) throw uploadError;
      const { data: publicData } = client.storage.from("product-images").getPublicUrl(storagePath);
      rows.push({
        product_id: productId, url: publicData.publicUrl,
        alt: productForm.name.trim() || "ShopTuch product image",
        sort_order: images.length + index,
      });
    }
    const { data, error: insertError } = await client.from("product_images").insert(rows).select("*");
    if (insertError) throw insertError;
    return (data ?? []) as ProductImage[];
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const regular = Number(productForm.regular_price);
    const sale = productForm.sale_price.trim() ? Number(productForm.sale_price) : null;
    if (!productForm.name.trim()) { setError("Product name is required."); return; }
    if (!Number.isFinite(regular) || regular < 0) { setError("Enter a valid regular price."); return; }
    if (sale !== null && (!Number.isFinite(sale) || sale < 0 || sale > regular)) { setError("Sale price must be valid and cannot exceed regular price."); return; }
    await perform(async () => {
      const client = db();
      const slug = productForm.slug.trim() || slugify(productForm.name);
      const specs = {
        vendor: productForm.vendor.trim(), product_type: productForm.product_type.trim(),
        tags: productForm.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        seo_title: productForm.seo_title.trim(), seo_description: productForm.seo_description.trim(),
        barcode: productForm.barcode.trim(), cost_per_item: productForm.cost_per_item ? Number(productForm.cost_per_item) : null,
        track_quantity: productForm.track_quantity,
      };
      const payload = {
        name: productForm.name.trim(), slug, sku: productForm.sku.trim() || null,
        description: productForm.description, regular_price: regular, sale_price: sale,
        category_id: productForm.category_id || null, specs, is_active: productForm.is_active,
        is_featured: productForm.is_featured, is_best_seller: productForm.is_best_seller,
        is_new: productForm.is_new, is_trending: productForm.is_trending,
      };
      let productId = editingId;
      if (editingId) {
        const { error: e } = await client.from("products").update(payload).eq("id", editingId);
        if (e) throw e;
      } else {
        const { data, error: e } = await client.from("products").insert(payload).select("id").single();
        if (e) throw e;
        productId = data.id;
      }
      if (!productId) throw new Error("Product ID was not returned.");
      if (selectedImages.length) {
        await uploadProductImages(productId, selectedImages);
        setSelectedImages([]);
      }
      for (const [index, image] of images.entries()) {
        if (image.product_id !== productId) continue;
        const { error: e } = await client.from("product_images").update({ sort_order: index }).eq("id", image.id);
        if (e) throw e;
      }
      if (!editingId && variants.length) {
        for (const [index, variant] of variants.entries()) {
          const sku = variant.sku.trim() || makeSku(slug, index);
          const { data: saved, error: ve } = await client.from("product_variants").insert({
            product_id: productId, sku, size: variant.size || null, color: variant.color || null,
            price_override: variant.price_override ? Number(variant.price_override) : null, is_active: true,
          }).select("id").single();
          if (ve) throw ve;
          const { error: ie } = await client.from("inventory").upsert({ variant_id: saved.id, quantity: Math.max(0, Number(variant.quantity) || 0) }, { onConflict: "variant_id" });
          if (ie) throw ie;
        }
      }
      resetProduct();
    });
  }

  async function startEdit(product: Product) {
    setBusy(true); setError("");
    try {
      const client = db();
      const { data: full, error: pe } = await client.from("products").select("*").eq("id", product.id).single();
      if (pe) throw pe;
      const { data: imageRows, error: ie } = await client.from("product_images").select("*").eq("product_id", product.id).order("sort_order");
      if (ie) throw ie;
      const { data: variantRows, error: ve } = await client.from("product_variants").select("id,product_id,sku,size,color,price_override,is_active,inventory(quantity)").eq("product_id", product.id).order("created_at");
      if (ve) throw ve;
      const specs = (full.specs && typeof full.specs === "object" ? full.specs : {}) as Record<string, unknown>;
      setProductForm({
        ...emptyProduct, name: full.name ?? "", slug: full.slug ?? "", sku: full.sku ?? "",
        description: full.description ?? "", regular_price: String(full.regular_price ?? ""),
        sale_price: full.sale_price == null ? "" : String(full.sale_price), category_id: full.category_id ?? "",
        vendor: String(specs.vendor ?? ""), product_type: String(specs.product_type ?? ""),
        tags: Array.isArray(specs.tags) ? specs.tags.join(", ") : "",
        seo_title: String(specs.seo_title ?? ""), seo_description: String(specs.seo_description ?? ""),
        barcode: String(specs.barcode ?? ""), cost_per_item: specs.cost_per_item == null ? "" : String(specs.cost_per_item),
        track_quantity: specs.track_quantity !== false, is_active: !!full.is_active, is_featured: !!full.is_featured,
        is_best_seller: !!full.is_best_seller, is_new: !!full.is_new, is_trending: !!full.is_trending,
      });
      setEditingId(product.id); setImages((imageRows ?? []) as ProductImage[]); setSelectedImages([]);
      setVariants((variantRows ?? []).map((v: any) => ({ ...v, quantity: v.inventory?.[0]?.quantity ?? v.inventory?.quantity ?? 0 })) as Variant[]);
      setTab("products");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not open product."); }
    finally { setBusy(false); }
  }

  async function uploadImagesToExistingProduct() {
    if (!editingId || !selectedImages.length) return;
    await perform(async () => {
      const uploaded = await uploadProductImages(editingId, selectedImages);
      setImages((current) => [...current, ...uploaded]);
      setSelectedImages([]);
    });
  }
  async function deleteImage(id: string) {
    await perform(async () => { const { error: e } = await db().from("product_images").delete().eq("id", id); if (e) throw e; setImages((current) => current.filter((item) => item.id !== id)); });
  }
  async function addVariant() {
    if (!editingId) return;
    await perform(async () => {
      const sku = variantForm.sku.trim() || makeSku(productForm.sku || productForm.slug || productForm.name, variants.length);
      const { data, error: e } = await db().from("product_variants").insert({
        product_id: editingId, sku, size: variantForm.size.trim() || null, color: variantForm.color.trim() || null,
        price_override: variantForm.price_override ? Number(variantForm.price_override) : null, is_active: true,
      }).select("*").single();
      if (e) throw e;
      const { error: ie } = await db().from("inventory").upsert({ variant_id: data.id, quantity: Math.max(0, Number(variantForm.quantity) || 0) }, { onConflict: "variant_id" });
      if (ie) throw ie;
      setVariants((current) => [...current, { ...data, quantity: Math.max(0, Number(variantForm.quantity) || 0) }]); setVariantForm(emptyVariant);
    });
  }
  async function saveVariant(variant: Variant) {
    await perform(async () => {
      const { error: e } = await db().from("product_variants").update({ sku: variant.sku, size: variant.size, color: variant.color, price_override: variant.price_override, is_active: variant.is_active }).eq("id", variant.id);
      if (e) throw e;
      const { error: ie } = await db().from("inventory").upsert({ variant_id: variant.id, quantity: Math.max(0, Number(variant.quantity) || 0) }, { onConflict: "variant_id" });
      if (ie) throw ie;
    });
  }
  async function deleteVariant(id: string) {
    if (!window.confirm("Delete this variant and its inventory?")) return;
    await perform(async () => { const { error: e } = await db().from("product_variants").delete().eq("id", id); if (e) throw e; setVariants((current) => current.filter((v) => v.id !== id)); });
  }

  async function toggleProduct(product: Product, key: "is_active" | "is_featured" | "is_best_seller" | "is_new" | "is_trending") {
    await perform(async () => { const { error: e } = await db().from("products").update({ [key]: !product[key] }).eq("id", product.id); if (e) throw e; });
  }
  async function updateOrder(order: Order, status: string) {
    await perform(async () => { const { error: e } = await db().from("orders").update({ status }).eq("id", order.id); if (e) throw e; });
  }
  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await perform(async () => {
      const { error: e } = await db().from("categories").insert({
        name: newCategory.name.trim(), slug: newCategory.slug.trim() || slugify(newCategory.name),
        description: newCategory.description || null, image_url: newCategory.image_url || null,
        sort_order: categories.length, is_active: true,
      });
      if (e) throw e; setNewCategory({ name: "", slug: "", description: "", image_url: "" });
    });
  }
  async function toggleCategory(category: Category) {
    await perform(async () => { const { error: e } = await db().from("categories").update({ is_active: !category.is_active }).eq("id", category.id); if (e) throw e; });
  }
  async function createCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(couponForm.value);
    if (!couponForm.code.trim() || !Number.isFinite(value) || value <= 0) { setError("Enter a coupon code and a value greater than zero."); return; }
    await perform(async () => {
      const { error: e } = await db().from("coupons").insert({
        code: couponForm.code.trim().toUpperCase(), type: couponForm.type, value,
        min_subtotal: couponForm.min_subtotal ? Number(couponForm.min_subtotal) : null,
        max_uses: couponForm.max_uses ? Number(couponForm.max_uses) : null,
        expires_at: couponForm.expires_at ? new Date(couponForm.expires_at).toISOString() : null,
        is_active: true,
      });
      if (e) throw e; setCouponForm({ code: "", type: "percent", value: "", min_subtotal: "", max_uses: "", expires_at: "" });
    });
  }
  async function toggleCoupon(coupon: Coupon) {
    await perform(async () => { const { error: e } = await db().from("coupons").update({ is_active: !coupon.is_active }).eq("id", coupon.id); if (e) throw e; });
  }
  async function createBanner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bannerForm.image_url.trim() || !bannerForm.alt.trim()) { setError("Banner image URL and alt text are required."); return; }
    await perform(async () => {
      const { error: e } = await db().from("banners").insert({
        image_url: bannerForm.image_url.trim(), alt: bannerForm.alt.trim(), link_url: bannerForm.link_url.trim() || null,
        sort_order: Number(bannerForm.sort_order) || 0, is_active: true,
      });
      if (e) throw e; setBannerForm({ image_url: "", alt: "", link_url: "", sort_order: "0" });
    });
  }
  async function toggleBanner(banner: Banner) {
    await perform(async () => { const { error: e } = await db().from("banners").update({ is_active: !banner.is_active }).eq("id", banner.id); if (e) throw e; });
  }
  async function saveSetting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let value: unknown;
    try { value = JSON.parse(settingValue); } catch { setError("Settings value must be valid JSON."); return; }
    await perform(async () => { const { error: e } = await db().from("store_settings").upsert({ key: settingKey.trim(), value, is_public: false }, { onConflict: "key" }); if (e) throw e; });
  }
  async function addStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!staffUserId.trim()) { setError("Enter the user's Supabase Auth UUID."); return; }
    await perform(async () => {
      const { error: e } = await db().from("user_roles").upsert({ user_id: staffUserId.trim(), role: staffRole }, { onConflict: "user_id,role" });
      if (e) throw e; setStaffUserId("");
    });
  }
  async function removeStaff(userId: string, role: Role) {
    if (!window.confirm("Remove this role from the user?")) return;
    await perform(async () => { const { error: e } = await db().from("user_roles").delete().eq("user_id", userId).eq("role", role); if (e) throw e; });
  }

  if (!isSupabaseConfigured || !supabase) {
    return <main style={{ maxWidth: 900, margin: "40px auto", padding: 20 }}><h1>ShopTuch Admin</h1><Notice danger>Supabase is not configured. Check your project environment variables.</Notice><Link to="/">Back to store</Link></main>;
  }

  return <main style={{ maxWidth: 1280, margin: "0 auto", padding: "22px 16px 60px", color: "#171717", background: "#fafafa", minHeight: "100vh" }}>
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
      <div><div style={{ fontSize: 11, letterSpacing: ".16em", color: "#777" }}>SHOPTUCH COMMERCE</div><h1 style={{ margin: "5px 0", fontSize: 28 }}>Admin Dashboard</h1><div style={{ color: "#777", fontSize: 13 }}>Manage your store, products and orders</div></div>
      <div style={{ display: "flex", gap: 8 }}><button style={secondary} onClick={() => void load()} disabled={busy}>Refresh</button><Link style={{ ...secondary, textDecoration: "none" }} to="/">View Store</Link></div>
    </header>
    {error && <Notice danger>{error}</Notice>}{message && <Notice>{message}</Notice>}
    <nav style={{ display: "flex", gap: 7, overflowX: "auto", paddingBottom: 12, marginBottom: 12 }}>{tabs.map((item) => <button key={item.id} onClick={() => setTab(item.id)} style={{ ...secondary, whiteSpace: "nowrap", background: tab === item.id ? "#171717" : "#eee", color: tab === item.id ? "#fff" : "#171717" }}>{item.title}</button>)}</nav>
    {busy && <div style={{ fontSize: 12, color: "#777", marginBottom: 10 }}>Working鈥�</div>}

    {tab === "overview" && <section>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, marginBottom: 18 }}>
        {[["Products", products.length], ["Active products", products.filter((p) => p.is_active).length], ["Orders", orders.length], ["Categories", categories.length], ["Active coupons", coupons.filter((c) => c.is_active).length]].map(([name, value]) => <div key={name} style={panel}><div style={{ color: "#777", fontSize: 12 }}>{name}</div><strong style={{ display: "block", fontSize: 27, marginTop: 8 }}>{value}</strong></div>)}
      </div>
      <div style={panel}><h2 style={{ marginTop: 0 }}>Recent orders</h2>{orders.slice(0, 8).map((order) => <div key={order.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, borderTop: "1px solid #eee", padding: "12px 0", flexWrap: "wrap" }}><span>#{order.order_number} 路 {order.guest_email || "Registered customer"}</span><strong>{money(order.grand_total, order.currency)}</strong></div>)}{!orders.length && <p style={{ color: "#777" }}>No orders found yet.</p>}</div>
    </section>}

    {tab === "products" && <section>
      <div style={panel}><h2 style={{ marginTop: 0 }}>{editingId ? "Edit product" : "Add a new product"}</h2>
        <form onSubmit={saveProduct}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "0 14px" }}>
            <Field title="Product name *" value={productForm.name} onChange={(v) => updateProduct("name", v)} />
            <Field title="URL slug (optional)" value={productForm.slug} onChange={(v) => updateProduct("slug", v)} />
            <Field title="SKU" value={productForm.sku} onChange={(v) => updateProduct("sku", v)} />
            <Field title="Regular price *" type="number" value={productForm.regular_price} onChange={(v) => updateProduct("regular_price", v)} />
            <Field title="Sale price" type="number" value={productForm.sale_price} onChange={(v) => updateProduct("sale_price", v)} />
            <label style={label}>Category<select style={input} value={productForm.category_id} onChange={(e) => updateProduct("category_id", e.target.value)}><option value="">No category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <Field title="Vendor (saved in product specs)" value={productForm.vendor} onChange={(v) => updateProduct("vendor", v)} />
            <Field title="Product type (saved in product specs)" value={productForm.product_type} onChange={(v) => updateProduct("product_type", v)} />
            <Field title="Tags (comma separated)" value={productForm.tags} onChange={(v) => updateProduct("tags", v)} />
            <Field title="Barcode (saved in product specs)" value={productForm.barcode} onChange={(v) => updateProduct("barcode", v)} />
            <Field title="Cost per item (saved in product specs)" type="number" value={productForm.cost_per_item} onChange={(v) => updateProduct("cost_per_item", v)} />
            <Field title="SEO title (saved in product specs)" value={productForm.seo_title} onChange={(v) => updateProduct("seo_title", v)} />
          </div>
          <label style={label}>Description<textarea style={{ ...input, minHeight: 90 }} value={productForm.description} onChange={(e) => updateProduct("description", e.target.value)} /></label>
          <label style={label}>SEO description (saved in product specs)<textarea style={{ ...input, minHeight: 70 }} value={productForm.seo_description} onChange={(e) => updateProduct("seo_description", e.target.value)} /></label>
          <div style={{ margin: "10px 0 16px" }}>
            <Check title="Track quantity" checked={productForm.track_quantity} onChange={(v) => updateProduct("track_quantity", v)} />
            <Check title="Active / published" checked={productForm.is_active} onChange={(v) => updateProduct("is_active", v)} />
            <Check title="Featured" checked={productForm.is_featured} onChange={(v) => updateProduct("is_featured", v)} />
            <Check title="Best seller" checked={productForm.is_best_seller} onChange={(v) => updateProduct("is_best_seller", v)} />
            <Check title="New arrival" checked={productForm.is_new} onChange={(v) => updateProduct("is_new", v)} />
            <Check title="Trending" checked={productForm.is_trending} onChange={(v) => updateProduct("is_trending", v)} />
          </div>
          {<div style={{ ...panel, background: "#fafafa" }}><h3 style={{ marginTop: 0 }}>Product gallery</h3><p style={{ color: "#777", fontSize: 12 }}>Select images directly from your phone or computer. Images up to 10 MB each. {editingId ? "Upload selected images below." : "Images will upload automatically when you create the product."}</p><label style={{ ...label, border: "1px dashed #aaa", borderRadius: 8, padding: 16, textAlign: "center", cursor: "pointer" }}><span style={{ display: "block", marginBottom: 8 }}>锛� Choose product images</span><input type="file" accept="image/*" multiple style={{ maxWidth: "100%" }} onChange={(e) => setSelectedImages(Array.from(e.target.files ?? []))} /></label>{selectedImages.length > 0 && <div style={{ fontSize: 12, margin: "8px 0" }}>{selectedImages.length} image(s) selected: {selectedImages.map((file) => file.name).join(", ")}</div>}{editingId && <button type="button" style={button} disabled={!selectedImages.length || busy} onClick={() => void uploadImagesToExistingProduct()}>Upload selected images</button>}<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, marginTop: 12 }}>{images.map((image) => <div key={image.id} style={{ border: "1px solid #ddd", borderRadius: 7, padding: 7 }}><img src={image.url} alt={image.alt} style={{ width: "100%", height: 100, objectFit: "contain" }} /><button type="button" style={{ ...secondary, width: "100%", marginTop: 5 }} onClick={() => void deleteImage(image.id)}>Delete</button></div>)}</div>
            {editingId && <><h3>Variants & inventory</h3><p style={{ color: "#777", fontSize: 12 }}>Manage sizes, colours, variant SKUs, price overrides and stock quantities.</p><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 8, alignItems: "end" }}><label style={label}>Variant SKU<input style={input} placeholder="Auto-generated if blank" value={variantForm.sku} onChange={(e) => setVariantForm({ ...variantForm, sku: e.target.value })} /></label><label style={label}>Size<input style={input} value={variantForm.size} onChange={(e) => setVariantForm({ ...variantForm, size: e.target.value })} /></label><label style={label}>Colour<input style={input} value={variantForm.color} onChange={(e) => setVariantForm({ ...variantForm, color: e.target.value })} /></label><label style={label}>Price override<input style={input} type="number" min="0" step="0.01" placeholder="Optional" value={variantForm.price_override} onChange={(e) => setVariantForm({ ...variantForm, price_override: e.target.value })} /></label><label style={label}>Stock quantity<input style={input} type="number" min="0" step="1" value={variantForm.quantity} onChange={(e) => setVariantForm({ ...variantForm, quantity: e.target.value })} /></label><button type="button" style={button} disabled={busy} onClick={() => void addVariant()}>Add variant</button></div>
              {variants.map((variant) => <div key={variant.id} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(105px,1fr))", gap: 8, alignItems: "end", borderTop: "1px solid #e5e5e5", padding: "12px 0" }}><label style={label}>SKU<input style={input} value={variant.sku} onChange={(e) => setVariants((current) => current.map((item) => item.id === variant.id ? { ...item, sku: e.target.value } : item))} /></label><label style={label}>Size<input style={input} value={variant.size ?? ""} onChange={(e) => setVariants((current) => current.map((item) => item.id === variant.id ? { ...item, size: e.target.value } : item))} /></label><label style={label}>Colour<input style={input} value={variant.color ?? ""} onChange={(e) => setVariants((current) => current.map((item) => item.id === variant.id ? { ...item, color: e.target.value } : item))} /></label><label style={label}>Price override<input style={input} type="number" min="0" step="0.01" value={variant.price_override ?? ""} onChange={(e) => setVariants((current) => current.map((item) => item.id === variant.id ? { ...item, price_override: e.target.value === "" ? null : Number(e.target.value) } : item))} /></label><label style={label}>Stock<input style={input} type="number" min="0" step="1" value={variant.quantity} onChange={(e) => setVariants((current) => current.map((item) => item.id === variant.id ? { ...item, quantity: Math.max(0, Number(e.target.value) || 0) } : item))} /></label><button type="button" style={button} disabled={busy} onClick={() => void saveVariant(variant)}>Save variant</button><button type="button" style={secondary} disabled={busy} onClick={() => void deleteVariant(variant.id)}>Delete</button></div>)}
              {!variants.length && <p style={{ color: "#777", fontSize: 13 }}>No variants added yet.</p>}</>}
          </div>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="submit" style={button} disabled={busy}>{editingId ? "Save product changes" : "Create product"}</button>{editingId && <button type="button" style={secondary} onClick={resetProduct}>Cancel editing</button>}</div>
        </form>
      </div>
      <div style={panel}><h2 style={{ marginTop: 0 }}>Product catalogue ({products.length})</h2>{products.map((p) => <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", borderTop: "1px solid #eee", padding: "12px 0" }}><div><strong>{p.name}</strong><div style={{ color: "#777", fontSize: 12 }}>{p.slug} 路 {money(p.sale_price ?? p.regular_price)} 路 {p.is_active ? "Published" : "Draft"}</div></div><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}><button style={secondary} onClick={() => void startEdit(p)}>Edit</button><button style={secondary} onClick={() => void toggleProduct(p, "is_active")}>{p.is_active ? "Unpublish" : "Publish"}</button></div></div>)}{!products.length && <p>No products yet. Add your first product above.</p>}</div>
    </section>}

    {tab === "orders" && <section style={panel}><h2 style={{ marginTop: 0 }}>Orders ({orders.length})</h2>{orders.map((order) => <div key={order.id} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 10, alignItems: "center", borderTop: "1px solid #eee", padding: "12px 0" }}><div><strong>#{order.order_number}</strong><div style={{ fontSize: 12, color: "#777" }}>{order.guest_email || "Customer account"}</div></div><div>{money(order.grand_total, order.currency)}<div style={{ fontSize: 12, color: "#777" }}>{order.payment_method} 路 {order.payment_status}</div></div><select style={input} value={order.status} onChange={(e) => void updateOrder(order, e.target.value)}>{["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"].map((s) => <option key={s}>{s}</option>)}</select><div style={{ fontSize: 12, color: "#777" }}>{new Date(order.created_at).toLocaleString()}</div></div>)}{!orders.length && <p>No orders yet.</p>}</section>}

    {tab === "categories" && <section><div style={panel}><h2 style={{ marginTop: 0 }}>Add category</h2><form onSubmit={createCategory}><Field title="Category name *" value={newCategory.name} onChange={(v) => setNewCategory({ ...newCategory, name: v })} /><Field title="Slug (optional)" value={newCategory.slug} onChange={(v) => setNewCategory({ ...newCategory, slug: v })} /><Field title="Image URL" value={newCategory.image_url} onChange={(v) => setNewCategory({ ...newCategory, image_url: v })} /><label style={label}>Description<textarea style={input} value={newCategory.description} onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })} /></label><button style={button}>Create category</button></form></div><div style={panel}><h2 style={{ marginTop: 0 }}>Categories</h2>{categories.map((c) => <div key={c.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "12px 0", borderTop: "1px solid #eee" }}><span>{c.name} <small style={{ color: "#777" }}>/{c.slug}</small></span><button style={secondary} onClick={() => void toggleCategory(c)}>{c.is_active ? "Deactivate" : "Activate"}</button></div>)}</div></section>}

    {tab === "coupons" && <section><div style={panel}><h2 style={{ marginTop: 0 }}>Create coupon</h2><form onSubmit={createCoupon}><Field title="Coupon code *" value={couponForm.code} onChange={(v) => setCouponForm({ ...couponForm, code: v })} /><label style={label}>Discount type<select style={input} value={couponForm.type} onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value as "percent" | "fixed" })}><option value="percent">Percentage</option><option value="fixed">Fixed amount</option></select></label><Field title="Discount value *" type="number" value={couponForm.value} onChange={(v) => setCouponForm({ ...couponForm, value: v })} /><Field title="Minimum subtotal" type="number" value={couponForm.min_subtotal} onChange={(v) => setCouponForm({ ...couponForm, min_subtotal: v })} /><Field title="Maximum uses" type="number" value={couponForm.max_uses} onChange={(v) => setCouponForm({ ...couponForm, max_uses: v })} /><Field title="Expiry date" type="date" value={couponForm.expires_at} onChange={(v) => setCouponForm({ ...couponForm, expires_at: v })} /><button style={button}>Create coupon</button></form></div><div style={panel}><h2 style={{ marginTop: 0 }}>Coupons</h2>{coupons.map((c) => <div key={c.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", borderTop: "1px solid #eee", padding: "12px 0" }}><span><strong>{c.code}</strong> 路 {c.type === "percent" ? `${c.value}%` : money(c.value)} 路 used {c.used_count}</span><button style={secondary} onClick={() => void toggleCoupon(c)}>{c.is_active ? "Deactivate" : "Activate"}</button></div>)}</div></section>}

    {tab === "banners" && <section><div style={panel}><h2 style={{ marginTop: 0 }}>Add homepage banner</h2><form onSubmit={createBanner}><Field title="Image URL *" value={bannerForm.image_url} onChange={(v) => setBannerForm({ ...bannerForm, image_url: v })} /><Field title="Alt text *" value={bannerForm.alt} onChange={(v) => setBannerForm({ ...bannerForm, alt: v })} /><Field title="Link URL" value={bannerForm.link_url} onChange={(v) => setBannerForm({ ...bannerForm, link_url: v })} /><Field title="Sort order" type="number" value={bannerForm.sort_order} onChange={(v) => setBannerForm({ ...bannerForm, sort_order: v })} /><button style={button}>Add banner</button></form></div><div style={panel}><h2 style={{ marginTop: 0 }}>Banners</h2>{banners.map((b) => <div key={b.id} style={{ display: "grid", gridTemplateColumns: "110px 1fr auto", gap: 12, alignItems: "center", borderTop: "1px solid #eee", padding: "12px 0" }}><img src={b.image_url} alt={b.alt} style={{ width: 110, height: 65, objectFit: "cover", borderRadius: 5 }} /><div><strong>{b.alt}</strong><div style={{ fontSize: 12, color: "#777" }}>Order: {b.sort_order}</div></div><button style={secondary} onClick={() => void toggleBanner(b)}>{b.is_active ? "Deactivate" : "Activate"}</button></div>)}</div></section>}

    {tab === "settings" && <section style={panel}><h2 style={{ marginTop: 0 }}>Store settings</h2><p style={{ fontSize: 13, color: "#777" }}>Save settings as valid JSONB. Existing keys are updated; new keys are created.</p><form onSubmit={saveSetting}><Field title="Setting key" value={settingKey} onChange={setSettingKey} /><label style={label}>JSON value<textarea style={{ ...input, minHeight: 220, fontFamily: "monospace" }} value={settingValue} onChange={(e) => setSettingValue(e.target.value)} /></label><button style={button}>Save settings</button></form></section>}

    {tab === "staff" && isSuper && <section><div style={panel}><h2 style={{ marginTop: 0 }}>Grant staff role</h2><p style={{ color: "#777", fontSize: 13 }}>The database has no staff email table. Enter the user's Supabase Auth UUID, not their email address.</p><form onSubmit={addStaff}><Field title="Supabase Auth user UUID" value={staffUserId} onChange={setStaffUserId} /><label style={label}>Role<select style={input} value={staffRole} onChange={(e) => setStaffRole(e.target.value as Role)}><option value="store_manager">Store manager</option><option value="product_manager">Product manager</option><option value="order_manager">Order manager</option></select></label><button style={button}>Grant role</button></form></div><div style={panel}><h2 style={{ marginTop: 0 }}>Assigned roles</h2>{staff.map((item) => <div key={`${item.user_id}-${item.role}`} style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", padding: "10px 0", borderTop: "1px solid #eee" }}><span>{item.user_id} 路 {item.role}</span><button style={secondary} onClick={() => void removeStaff(item.user_id, item.role)}>Remove role</button></div>)}</div></section>}
  </main>;
}
