
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { useAuthStore } from "../stores/authStore";

type Tab =
  | "overview"
  | "products"
  | "orders"
  | "categories"
  | "coupons"
  | "banners"
  | "settings"
  | "staff";

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  regular_price: number;
  sale_price: number | null;
  is_active: boolean;
  created_at: string;
};

type ProductVariantRow = {
  id: string;
  product_id: string;
  sku: string;
  size: string | null;
  color: string | null;
  price_override: number | null;
  is_active: boolean;
  quantity: number;
};

type OrderRow = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  grand_total: number;
  currency: string;
  guest_email: string | null;
  created_at: string;
};

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
};

type CouponRow = {
  id: string;
  code: string;
  type: string;
  value: number;
  is_active: boolean;
  expires_at: string | null;
};

type BannerRow = {
  id: string;
  image_url: string;
  alt: string;
  link_url: string | null;
  sort_order: number;
  is_active: boolean;
};

type StaffRole =
  | "store_manager"
  | "product_manager"
  | "order_manager";

type StaffRow = {
  user_id: string;
  role: string;
};

const money = (n: number, c = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: c,
  }).format(Number(n || 0));

const inputStyle: CSSProperties = {
  width: "100%",
  padding: "12px",
  border: "1px solid #ddd",
  background: "white",
  font: "inherit",
  marginTop: 6,
};

const buttonStyle: CSSProperties = {
  padding: "11px 16px",
  background: "#171717",
  color: "white",
  border: 0,
  cursor: "pointer",
  fontSize: 12,
  letterSpacing: ".05em",
};

export default function AdminPage() {
  const roles = useAuthStore((s) => s.roles);

  const [tab, setTab] = useState<Tab>("overview");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [editingProduct, setEditingProduct] = useState<any>(null);
const [editImageId, setEditImageId] = useState<string | null>(null);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [productVariants, setProductVariants] = useState<ProductVariantRow[]>([]);
  const [newVariant, setNewVariant] = useState({
  sku: "",
  size: "",
  color: "",
  price_override: "",
  quantity: "0",
});

const [editingVariantId, setEditingVariantId] = useState<string | null>(null);

const [editingVariant, setEditingVariant] = useState({
  sku: "",
  size: "",
  color: "",
  price_override: "",
});
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [staff, setStaff] = useState<StaffRow[]>([]);

  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] =
    useState<StaffRole>("store_manager");

  const isSuperAdmin = roles.includes("super_admin");

  const canCatalog = roles.some((r) =>
    ["super_admin", "store_manager", "product_manager"].includes(r)
  );

  const canOrders = roles.some((r) =>
    ["super_admin", "store_manager", "order_manager"].includes(r)
  );

  const canContent = roles.some((r) =>
    ["super_admin", "store_manager", "product_manager"].includes(r)
  );

  const canSettings = roles.some((r) =>
    ["super_admin", "store_manager"].includes(r)
  );

  const tabs = useMemo(
    () =>
      [
        { id: "overview", label: "Overview", show: true },
        { id: "products", label: "Products", show: canCatalog },
        { id: "orders", label: "Orders", show: canOrders },
        { id: "categories", label: "Categories", show: canCatalog },
        { id: "coupons", label: "Coupons", show: canCatalog },
        { id: "banners", label: "Banners", show: canContent },
        { id: "settings", label: "Settings", show: canSettings },
        { id: "staff", label: "Staff Management", show: isSuperAdmin },
      ] as { id: Tab; label: string; show: boolean }[],
    [canCatalog, canOrders, canContent, canSettings, isSuperAdmin]
  );

  async function load() {
    if (!supabase) return;

    setBusy(true);
    setError("");

    const tasks: PromiseLike<any>[] = [];

    if (canCatalog) {
      tasks.push(
        supabase
          .from("products")
          .select(
            "id,name,slug,sku,regular_price,sale_price,is_active,created_at"
          )
          .order("created_at", { ascending: false })
          .limit(100)
          .then((r) => {
            if (r.error) throw r.error;
            setProducts(r.data ?? []);
          })
      );

      tasks.push(
        supabase
          .from("categories")
          .select("id,name,slug,is_active")
          .order("sort_order")
          .then((r) => {
            if (r.error) throw r.error;
            setCategories(r.data ?? []);
          })
      );

      tasks.push(
        supabase
          .from("coupons")
          .select("id,code,type,value,is_active,expires_at")
          .order("created_at", { ascending: false })
          .limit(100)
          .then((r) => {
            if (r.error) throw r.error;
            setCoupons(r.data ?? []);
          })
      );
    }

    if (canOrders) {
      tasks.push(
        supabase
          .from("orders")
          .select(
            "id,order_number,status,payment_status,payment_method,grand_total,currency,guest_email,created_at"
          )
          .order("created_at", { ascending: false })
          .limit(100)
          .then((r) => {
            if (r.error) throw r.error;
            setOrders(r.data ?? []);
          })
      );
    }

    if (canContent) {
      tasks.push(
        supabase
          .from("banners")
          .select("id,image_url,alt,link_url,sort_order,is_active")
          .order("sort_order")
          .then((r) => {
            if (r.error) throw r.error;
            setBanners(r.data ?? []);
          })
      );
    }

    if (isSuperAdmin) {
      tasks.push(
        supabase
          .from("user_roles")
          .select("user_id,role")
          .order("user_id")
          .then((r) => {
            if (r.error) throw r.error;
            setStaff(r.data ?? []);
          })
      );
    }

    try {
      await Promise.all(tasks);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not load dashboard data."
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void load();
  }, [canCatalog, canOrders, canContent, isSuperAdmin]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await action();
      setMessage("Saved successfully.");
      await load();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "The action could not be completed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function addProduct(form: HTMLFormElement) {
    const d = new FormData(form);

    if (!supabase) return;

    const name = String(d.get("name") || "").trim();
    const slug = String(d.get("slug") || "").trim();
    const price = Number(d.get("price"));
    const sku = String(d.get("sku") || "").trim().toUpperCase();
    const image = String(d.get("image") || "").trim();
    const category = String(d.get("category") || "") || null;
    const stock = Number(d.get("stock") || 0);

    if (!name || !slug || !sku || !Number.isFinite(price) || price <= 0) {
      throw new Error(
        "Product name, unique slug, SKU and valid price are required."
      );
    }

    if (!Number.isInteger(stock) || stock < 0) {
      throw new Error("Stock must be a valid non-negative whole number.");
    }

    const { data, error } = await supabase
      .from("products")
      .insert({
        name,
        slug,
        regular_price: price,
        sku,
        category_id: category,
        is_active: true,
        is_demo: false,
      })
      .select("id")
      .single();

    if (error) throw error;

    if (image) {
      const { error: imgError } = await supabase
        .from("product_images")
        .insert({
          product_id: data.id,
          url: image,
          alt: name,
          sort_order: 0,
        });

      if (imgError) throw imgError;
    }

    const { data: variant, error: variantError } = await supabase
      .from("product_variants")
      .insert({
        product_id: data.id,
        sku: `${sku}-ONE`,
        size: "One Size",
        color: "Default",
        is_active: true,
      })
      .select("id")
      .single();

    if (variantError) throw variantError;

    const { error: stockError } = await supabase
      .from("inventory")
      .insert({
        variant_id: variant.id,
        quantity: stock,
      });

    if (stockError) throw stockError;

    form.reset();
  }

  async function updateOrder(id: string, status: string) {
    if (!supabase) return;

    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", id);

    if (error) throw error;
  }

  async function toggleProduct(p: ProductRow) {
    if (!supabase) return;

    const { error } = await supabase
      .from("products")
      .update({ is_active: !p.is_active })
      .eq("id", p.id);

    if (error) throw error;
  }
async function addProductVariant() {
  const client = supabase;

  if (!client || !editingProduct) return;

  await run(async () => {
    const sku = newVariant.sku.trim().toUpperCase();
    const size = newVariant.size.trim();
    const color = newVariant.color.trim();
    const price =
      newVariant.price_override.trim() === ""
        ? null
        : Number(newVariant.price_override);
    const quantity = Number(newVariant.quantity);

    if (!sku) throw new Error("Variant SKU is required.");

    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new Error("Enter a valid stock quantity.");
    }

    if (
      price !== null &&
      (!Number.isFinite(price) || price < 0)
    ) {
      throw new Error("Enter a valid variant price.");
    }

    const { data: variant, error: variantError } = await client
      .from("product_variants")
      .insert({
        product_id: editingProduct.id,
        sku,
        size: size || null,
        color: color || null,
        price_override: price,
        is_active: true,
      })
      .select("id,product_id,sku,size,color,price_override,is_active")
      .single();

    if (variantError) throw variantError;

    const { error: inventoryError } = await client
      .from("inventory")
      .insert({
        variant_id: variant.id,
        quantity,
      });

    if (inventoryError) throw inventoryError;

    setProductVariants((current) => [
      ...current,
      { ...variant, quantity },
    ]);

    setNewVariant({
      sku: "",
      size: "",
      color: "",
      price_override: "",
      quantity: "0",
    });
  });
}
  
async function updateVariantStock(variantId: string, quantity: number) {
  const client = supabase;
  if (!client) return;

  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error("Stock must be a valid non-negative whole number.");
  }

  await run(async () => {
    const { error } = await client
      .from("inventory")
      .upsert(
        {
          variant_id: variantId,
          quantity,
        },
        { onConflict: "variant_id" }
      );

    if (error) throw error;
  });
}

async function toggleVariantStatus(variant: ProductVariantRow) {
  const client = supabase;
  if (!client) return;

  await run(async () => {
    const { error } = await client
      .from("product_variants")
      .update({ is_active: !variant.is_active })
      .eq("id", variant.id);

    if (error) throw error;

    setProductVariants((current) =>
      current.map((item) =>
        item.id === variant.id
          ? { ...item, is_active: !variant.is_active }
          : item
      )
    );
  });
}

function startEditingVariant(variant: ProductVariantRow) {
  setEditingVariantId(variant.id);
  setEditingVariant({
    sku: variant.sku,
    size: variant.size ?? "",
    color: variant.color ?? "",
    price_override:
      variant.price_override === null
        ? ""
        : String(variant.price_override),
  });
}

async function saveVariantEdit() {
  const client = supabase;
  if (!client || !editingVariantId) return;

  await run(async () => {
    const sku = editingVariant.sku.trim().toUpperCase();
    const size = editingVariant.size.trim();
    const color = editingVariant.color.trim();
    const price =
      editingVariant.price_override.trim() === ""
        ? null
        : Number(editingVariant.price_override);

    if (!sku) {
      throw new Error("Variant SKU is required.");
    }

    if (
      price !== null &&
      (!Number.isFinite(price) || price < 0)
    ) {
      throw new Error("Enter a valid variant price.");
    }

    const { error } = await client
      .from("product_variants")
      .update({
        sku,
        size: size || null,
        color: color || null,
        price_override: price,
      })
      .eq("id", editingVariantId);

    if (error) throw error;

    setProductVariants((current) =>
      current.map((item) =>
        item.id === editingVariantId
          ? {
              ...item,
              sku,
              size: size || null,
              color: color || null,
              price_override: price,
            }
          : item
      )
    );

    setEditingVariantId(null);
    setEditingVariant({
      sku: "",
      size: "",
      color: "",
      price_override: "",
    });
  });
}

  
async function openProductEditor(p: ProductRow) {
  if (!supabase) return;

  setBusy(true);
  setError("");
  setMessage("");

  try {
    const { data, error } = await supabase
      .from("products")
      .select(
        "id,name,slug,sku,description,regular_price,sale_price,category_id"
      )
      .eq("id", p.id)
      .single();

    if (error) throw error;

    const { data: image, error: imageError } = await supabase
      .from("product_images")
      .select("id,url")
      .eq("product_id", p.id)
      .order("sort_order")
      .limit(1)
      .maybeSingle();

    if (imageError) throw imageError;

    const { data: variants, error: variantsError } = await supabase
  .from("product_variants")
  .select(`
    id,
    product_id,
    sku,
    size,
    color,
    price_override,
    is_active,
    inventory(quantity)
  `)
  .eq("product_id", p.id)
  .order("created_at", { ascending: true });

if (variantsError) throw variantsError;

setProductVariants(
  (variants ?? []).map((variant: any) => ({
    id: variant.id,
    product_id: variant.product_id,
    sku: variant.sku,
    size: variant.size,
    color: variant.color,
    price_override: variant.price_override,
    is_active: variant.is_active,
    quantity: Array.isArray(variant.inventory)
  ? variant.inventory[0]?.quantity ?? 0
  : variant.inventory?.quantity ?? 0,
  }))
);

    setEditImageId(image?.id ?? null);

    setEditingProduct({
      ...data,
      image_url: image?.url ?? "",
    });
  } catch (e) {
    setError(
      e instanceof Error ? e.message : "Could not open product."
    );
  } finally {
    setBusy(false);
  }
}

async function saveProductEditor(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();

const client = supabase;
if (!client || !editingProduct) return;
  await run(async () => {
    const price = Number(editingProduct.regular_price);
    const salePrice =
      editingProduct.sale_price === "" ||
      editingProduct.sale_price === null
        ? null
        : Number(editingProduct.sale_price);

    if (!editingProduct.name.trim() || !editingProduct.slug.trim()) {
      throw new Error("Product name and slug are required.");
    }

    if (!Number.isFinite(price) || price <= 0) {
      throw new Error("Enter a valid regular price.");
    }

    if (
      salePrice !== null &&
      (!Number.isFinite(salePrice) || salePrice < 0 || salePrice > price)
    ) {
      throw new Error("Enter a valid sale price.");
    }

    const { error } = await client
      .from("products")
      .update({
        name: editingProduct.name.trim(),
        slug: editingProduct.slug.trim(),
        sku: (editingProduct.sku ?? "").trim().toUpperCase(),
        description: editingProduct.description || "",
        regular_price: price,
        sale_price: salePrice,
        category_id: editingProduct.category_id || null,
      })
      .eq("id", editingProduct.id);

    if (error) throw error;

    const imageUrl = editingProduct.image_url.trim();

    if (imageUrl) {
      if (editImageId) {
        const { error: imageError } = await client
          .from("product_images")
          .update({
            url: imageUrl,
            alt: editingProduct.name,
          })
          .eq("id", editImageId);

        if (imageError) throw imageError;
      } else {
        const { error: imageError } = await client
          .from("product_images")
          .insert({
            product_id: editingProduct.id,
            url: imageUrl,
            alt: editingProduct.name,
            sort_order: 0,
          });

        if (imageError) throw imageError;
      }
    }

    setEditingProduct(null);
    setEditImageId(null);
  });
}
  
  async function addCategory(form: HTMLFormElement) {
    if (!supabase) return;

    const d = new FormData(form);
    const name = String(d.get("name") || "").trim();
    const slug = String(d.get("slug") || "").trim();

    if (!name || !slug) {
      throw new Error("Category name and slug are required.");
    }

    const { error } = await supabase
      .from("categories")
      .insert({ name, slug, is_active: true });

    if (error) throw error;

    form.reset();
  }

  async function addCoupon(form: HTMLFormElement) {
    if (!supabase) return;

    const d = new FormData(form);
    const code = String(d.get("code") || "").trim().toUpperCase();
    const value = Number(d.get("value"));
    const type = String(d.get("type"));

    if (
      !code ||
      !Number.isFinite(value) ||
      value <= 0 ||
      (type !== "percent" && type !== "fixed")
    ) {
      throw new Error("Enter a valid coupon code and discount value.");
    }

    if (type === "percent" && value > 100) {
      throw new Error("Percentage discount cannot exceed 100%.");
    }

    const { error } = await supabase
      .from("coupons")
      .insert({
        code,
        type,
        value,
        is_active: true,
      });

    if (error) throw error;

    form.reset();
  }

  async function addBanner(form: HTMLFormElement) {
    if (!supabase) return;

    const d = new FormData(form);
    const image_url = String(d.get("image_url") || "").trim();
    const alt = String(d.get("alt") || "").trim();
    const link_url = String(d.get("link_url") || "").trim() || null;
    const sort_order = Number(d.get("sort_order") || 0);

    if (!image_url || !alt || !Number.isInteger(sort_order)) {
      throw new Error("Enter a valid image URL, alt text and sort order.");
    }

    const { error } = await supabase
      .from("banners")
      .insert({
        image_url,
        alt,
        link_url,
        sort_order,
        is_active: true,
      });

    if (error) throw error;

    form.reset();
  }

  async function saveSetting(form: HTMLFormElement) {
    if (!supabase) return;

    const d = new FormData(form);
    const key = String(d.get("key") || "").trim();
    const raw = String(d.get("value") || "").trim();

    const allowedKeys = ["payments", "tax", "store"];

    if (!allowedKeys.includes(key)) {
      throw new Error("Only payments, tax and store settings are allowed.");
    }

    if (!raw) {
      throw new Error("A JSON value is required.");
    }

    let value: unknown;

    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error("Value must be valid JSON.");
    }

    const { error } = await supabase
      .from("store_settings")
      .upsert({
        key,
        value,
        is_public: d.get("public") === "on",
      });

    if (error) throw error;

    form.reset();
  }

  async function manageStaff(action: "grant" | "revoke") {
    if (!supabase || !isSuperAdmin) {
      throw new Error("Super Admin access required.");
    }

    const email = staffEmail.trim().toLowerCase();

    if (!email || !email.includes("@")) {
      throw new Error("Enter a valid staff email address.");
    }

    const { data, error } = await supabase.rpc("manage_staff_role", {
      p_email: email,
      p_role: staffRole,
      p_action: action,
    });

    if (error) throw error;

    setMessage(
      typeof data === "string"
        ? data
        : "Staff role updated successfully."
    );

    setStaffEmail("");
  }

  if (!isSupabaseConfigured || !supabase) {
    return (
      <section className="section admin-page">
        <p className="eyebrow">SHOPTUCH MANAGEMENT</p>
        <h1>Admin Dashboard</h1>
        <div className="notice">
          Connect Supabase and configure your environment variables to use the
          admin dashboard. No demo admin access is provided.
        </div>
        <Link className="text-link" to="/">
          Return to store
        </Link>
      </section>
    );
  }

  return (
    <section className="section admin-page">
      <div className="admin-heading">
        <div>
          <p className="eyebrow">SHOPTUCH MANAGEMENT</p>
          <h1>Admin Dashboard</h1>
          <p className="muted">Signed in with: {roles.join(", ")}</p>
        </div>
        <Link to="/" className="text-link">
          View Store ↗
        </Link>
      </div>

      <nav className="admin-tabs">
        {tabs
          .filter((t) => t.show)
          .map((t) => (
            <button
              key={t.id}
              className={tab === t.id ? "active" : ""}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
      </nav>

      {message && <p className="admin-success">{message}</p>}
      {error && <p className="form-error">{error}</p>}
      {busy && <p className="muted">Updating dashboard…</p>}

      {tab === "overview" && (
        <>
          <div className="admin-stat-grid">
            <div>
              <span>Products</span>
              <strong>{products.length}</strong>
            </div>
            <div>
              <span>Orders loaded</span>
              <strong>{orders.length}</strong>
            </div>
            <div>
              <span>Categories</span>
              <strong>{categories.length}</strong>
            </div>
            <div>
              <span>Active coupons</span>
              <strong>{coupons.filter((c) => c.is_active).length}</strong>
            </div>
          </div>

          <div className="admin-panel">
            <h2>Recent orders</h2>
            {orders.slice(0, 5).map((o) => (
              <div className="admin-row" key={o.id}>
                <div>
                  <b>{o.order_number}</b>
                  <small>
                    {new Date(o.created_at).toLocaleDateString()}
                  </small>
                </div>
                <span>{o.status}</span>
                <strong>{money(o.grand_total, o.currency)}</strong>
              </div>
            ))}
            {orders.length === 0 && (
              <p className="muted">No orders found yet.</p>
            )}
          </div>

          <p className="notice">
            Staff permissions are enforced by Supabase Row Level Security.
            Staff roles can only be managed by the Super Admin.
          </p>
        </>
      )}

      {tab === "products" && (
        <div className="admin-two-col">
          <div className="admin-panel">
            <h2>Add product</h2>
            <form
              className="admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => addProduct(e.currentTarget));
              }}
            >
              <label>
                Product name
                <input name="name" required style={inputStyle} />
              </label>

              <label>
                URL slug
                <input
                  name="slug"
                  required
                  placeholder="premium-cotton-shirt"
                  style={inputStyle}
                />
              </label>

              <label>
                SKU
                <input
                  name="sku"
                  required
                  placeholder="ST-001"
                  style={inputStyle}
                />
              </label>

              <label>
                Regular price (USD)
                <input
                  name="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  style={inputStyle}
                />
              </label>

              <label>
                Category
                <select name="category" style={inputStyle}>
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Image URL
                <input
                  name="image"
                  type="url"
                  placeholder="https://…"
                  style={inputStyle}
                />
              </label>

              <label>
                Initial stock
                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue="0"
                  style={inputStyle}
                />
              </label>

              <button style={buttonStyle} disabled={busy}>
                Create product
              </button>
            </form>
          </div>

          <div className="admin-panel">
            <h2>Product catalogue ({products.length})</h2>
            {products.map((p) => (
              <div className="admin-row" key={p.id}>
                <div>
                  <b
  onClick={() => void openProductEditor(p)}
  style={{ cursor: "pointer", textDecoration: "underline" }}
>
  {p.name}
</b>
                  <small>{p.sku || p.slug}</small>
                </div>
                <strong>{money(p.sale_price ?? p.regular_price)}</strong>
                <button
                  className="admin-text-button"
                  onClick={() => void run(() => toggleProduct(p))}
                >
                  {p.is_active ? "Disable" : "Enable"}
                </button>
              </div>
            ))}
          </div>
          
{editingProduct && (
  <div
    className="admin-product-editor"
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 9999,
      background: "#fff",
      color: "#222",
      overflowY: "auto",
      padding: "24px",
    }}
  >
    <div
      style={{
        maxWidth: "1100px",
        margin: "0 auto",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <div>
          <h2>Edit Product</h2>
          <p>Manage product information, images and variants.</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setEditImageId(null);
            setProductVariants([]);
          }}
        >
          Cancel
        </button>
      </div>

      <form className="admin-form" onSubmit={saveProductEditor}>
        <div className="admin-panel">
          <h3>Product Information</h3>

          <label>Product Name</label>
          <input
            value={editingProduct.name ?? ""}
            onChange={(e) =>
              setEditingProduct({
                ...editingProduct,
                name: e.target.value,
              })
            }
            required
          />

          <label>URL Slug</label>
          <input
            value={editingProduct.slug ?? ""}
            onChange={(e) =>
              setEditingProduct({
                ...editingProduct,
                slug: e.target.value,
              })
            }
            required
          />

          <label>Product SKU</label>
          <input
            value={editingProduct.sku ?? ""}
            onChange={(e) =>
              setEditingProduct({
                ...editingProduct,
                sku: e.target.value,
              })
            }
          />

          <label>Regular Price</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={editingProduct.regular_price ?? ""}
            onChange={(e) =>
              setEditingProduct({
                ...editingProduct,
                regular_price: e.target.value,
              })
            }
            required
          />

          <label>Sale Price</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={editingProduct.sale_price ?? ""}
            onChange={(e) =>
              setEditingProduct({
                ...editingProduct,
                sale_price: e.target.value,
              })
            }
          />

          <label>Category</label>
<select
  value={editingProduct.category_id ?? ""}
  onChange={(e) =>
    setEditingProduct({
      ...editingProduct,
      category_id: e.target.value,
    })
  }
>
  <option value="">Uncategorized</option>
  {categories.map((category) => (
    <option key={category.id} value={category.id}>
      {category.name}
    </option>
  ))}
</select>

          <label>Description</label>
          <textarea
            value={editingProduct.description ?? ""}
            onChange={(e) =>
              setEditingProduct({
                ...editingProduct,
                description: e.target.value,
              })
            }
          />
        </div>

        <div className="admin-panel">
          <h3>Product Images</h3>

          <label>Product Image URL</label>
          <input
            value={editingProduct.image_url ?? ""}
            onChange={(e) =>
              setEditingProduct({
                ...editingProduct,
                image_url: e.target.value,
              })
            }
            placeholder="https://example.com/image.jpg"
          />

          {editingProduct.image_url && (
            <img
              src={editingProduct.image_url}
              alt={editingProduct.name}
              style={{
                width: "140px",
                height: "140px",
                objectFit: "cover",
                marginTop: "12px",
                borderRadius: "8px",
              }}
            />
          )}
        </div>

        <div className="admin-panel">
          <h3>Variant Management</h3>

          <p>Add product sizes, colors, SKU and variant prices.</p>

          <label>Variant SKU</label>
          <input
            value={newVariant.sku}
            onChange={(e) =>
              setNewVariant({
                ...newVariant,
                sku: e.target.value,
              })
            }
            placeholder="Example: SHIRT-BLK-M"
          />

          <label>Size</label>
          <input
            value={newVariant.size}
            onChange={(e) =>
              setNewVariant({
                ...newVariant,
                size: e.target.value,
              })
            }
            placeholder="S, M, L, XL, XXL"
          />

          <label>Color</label>
          <input
            value={newVariant.color}
            onChange={(e) =>
              setNewVariant({
                ...newVariant,
                color: e.target.value,
              })
            }
            placeholder="Black, White, Blue"
          />

          <label>Variant Price (Optional)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={newVariant.price_override}
            onChange={(e) =>
              setNewVariant({
                ...newVariant,
                price_override: e.target.value,
              })
            }
            placeholder="Leave empty to use product price"
          />

          <label>Stock Quantity</label>
          <input
            type="number"
            min="0"
            step="1"
            value={newVariant.quantity}
            onChange={(e) =>
              setNewVariant({
                ...newVariant,
                quantity: e.target.value,
              })
            }
          />

          <button
            type="button"
            onClick={() => void addProductVariant()}
            disabled={busy}
          >
            Add Variant
          </button>

          
<h3 style={{ marginTop: "24px" }}>
  Existing Variants & Inventory
</h3>

{productVariants.length === 0 ? (
  <p>No variants added yet.</p>
) : (
  <div className="variant-list-wrap">
    {editingVariantId && (
      <div className="variant-edit-box">
        <h3>Edit Variant</h3>

        <input
          placeholder="Variant SKU"
          value={editingVariant.sku}
          onChange={(e) =>
            setEditingVariant((current) => ({
              ...current,
              sku: e.target.value,
            }))
          }
        />

        <input
          placeholder="Size"
          value={editingVariant.size}
          onChange={(e) =>
            setEditingVariant((current) => ({
              ...current,
              size: e.target.value,
            }))
          }
        />

        <input
          placeholder="Color"
          value={editingVariant.color}
          onChange={(e) =>
            setEditingVariant((current) => ({
              ...current,
              color: e.target.value,
            }))
          }
        />

        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="Price Override (optional)"
          value={editingVariant.price_override}
          onChange={(e) =>
            setEditingVariant((current) => ({
              ...current,
              price_override: e.target.value,
            }))
          }
        />

        <button
          type="button"
          onClick={() => void saveVariantEdit()}
          disabled={busy}
        >
          Save Variant
        </button>

        <button
          type="button"
          onClick={() => {
            setEditingVariantId(null);
            setEditingVariant({
              sku: "",
              size: "",
              color: "",
              price_override: "",
            });
          }}
          disabled={busy}
        >
          Cancel Edit
        </button>
      </div>
    )}

    {/* Desktop and Tablet Table */}
    <div className="variant-desktop-table">
      <table>
        <thead>
          <tr>
            <th>SKU</th>
            <th>Size</th>
            <th>Color</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {productVariants.map((variant) => (
            <tr key={variant.id}>
              <td className="variant-sku">{variant.sku}</td>
              <td>{variant.size || "—"}</td>
              <td>{variant.color || "—"}</td>
              <td>{variant.price_override ?? "Product price"}</td>
              <td>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={variant.quantity}
                  onChange={(e) => {
                    const quantity = Number(e.target.value);
                    setProductVariants((current) =>
                      current.map((item) =>
                        item.id === variant.id
                          ? { ...item, quantity }
                          : item
                      )
                    );
                  }}
                />
              </td>
              <td>
                {variant.is_active ? "Active" : "Inactive"}
              </td>
              <td className="variant-actions">
                <button
                  type="button"
                  onClick={() => startEditingVariant(variant)}
                  disabled={busy}
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void updateVariantStock(variant.id, variant.quantity)
                  }
                  disabled={busy}
                >
                  Save Stock
                </button>

                <button
                  type="button"
                  onClick={() => void toggleVariantStatus(variant)}
                  disabled={busy}
                >
                  {variant.is_active ? "Deactivate" : "Activate"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    {/* Mobile Variant Cards */}
    <div className="variant-mobile-list">
      {productVariants.map((variant) => (
        <div className="variant-mobile-card" key={variant.id}>
          <div className="variant-mobile-heading">
            <strong>{variant.sku}</strong>
            <span className={variant.is_active ? "active" : "inactive"}>
              {variant.is_active ? "Active" : "Inactive"}
            </span>
          </div>

          <div className="variant-mobile-details">
            <div>
              <small>Size</small>
              <strong>{variant.size || "—"}</strong>
            </div>
            <div>
              <small>Color</small>
              <strong>{variant.color || "—"}</strong>
            </div>
            <div>
              <small>Price</small>
              <strong>{variant.price_override ?? "Product price"}</strong>
            </div>
          </div>

          <label className="variant-stock-field">
            Stock Quantity
            <input
              type="number"
              min="0"
              step="1"
              value={variant.quantity}
              onChange={(e) => {
                const quantity = Number(e.target.value);
                setProductVariants((current) =>
                  current.map((item) =>
                    item.id === variant.id
                      ? { ...item, quantity }
                      : item
                  )
                );
              }}
            />
          </label>

          <div className="variant-mobile-actions">
            <button
              type="button"
              onClick={() => startEditingVariant(variant)}
              disabled={busy}
            >
              Edit
            </button>

            <button
              type="button"
              onClick={() =>
                void updateVariantStock(variant.id, variant.quantity)
              }
              disabled={busy}
            >
              Save Stock
            </button>

            <button
              type="button"
              onClick={() => void toggleVariantStatus(variant)}
              disabled={busy}
            >
              {variant.is_active ? "Deactivate" : "Activate"}
            </button>
          </div>
        </div>
      ))}
    </div>
  </div>
)}
</div>
        <div
          style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
            marginTop: "20px",
          }}
        >
          <button type="submit" disabled={busy}>
            Save Changes
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setEditImageId(null);
              setProductVariants([]);
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
)}

        </div>
      )}

      {tab === "orders" && (
        <div className="admin-panel">
          <h2>Order management</h2>
          {orders.map((o) => (
            <div className="admin-order" key={o.id}>
              <div>
                <b>{o.order_number}</b>
                <small>
                  {o.guest_email || "Customer account"} ·{" "}
                  {new Date(o.created_at).toLocaleString()}
                </small>
                <small>
                  {money(o.grand_total, o.currency)} · {o.payment_method} ·{" "}
                  {o.payment_status}
                </small>
              </div>

              <select
                value={o.status}
                onChange={(e) =>
                  void run(() => updateOrder(o.id, e.target.value))
                }
              >
                {[
                  "pending",
                  "confirmed",
                  "processing",
                  "shipped",
                  "delivered",
                  "cancelled",
                  "refunded",
                ].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ))}

          {orders.length === 0 && (
            <p className="muted">No orders found.</p>
          )}
        </div>
      )}

      {tab === "categories" && (
        <div className="admin-two-col">
          <div className="admin-panel">
            <h2>Add category</h2>
            <form
              className="admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => addCategory(e.currentTarget));
              }}
            >
              <label>
                Name
                <input name="name" required style={inputStyle} />
              </label>
              <label>
                Slug
                <input name="slug" required style={inputStyle} />
              </label>
              <button style={buttonStyle}>Create category</button>
            </form>
          </div>

          <div className="admin-panel">
            <h2>Categories</h2>
            {categories.map((c) => (
              <div className="admin-row" key={c.id}>
                <b>{c.name}</b>
                <small>{c.slug}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "coupons" && (
        <div className="admin-two-col">
          <div className="admin-panel">
            <h2>Create coupon</h2>
            <form
              className="admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => addCoupon(e.currentTarget));
              }}
            >
              <label>
                Coupon code
                <input name="code" required style={inputStyle} />
              </label>
              <label>
                Discount type
                <select name="type" style={inputStyle}>
                  <option value="percent">Percentage</option>
                  <option value="fixed">Fixed amount</option>
                </select>
              </label>
              <label>
                Discount value
                <input
                  name="value"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  style={inputStyle}
                />
              </label>
              <button style={buttonStyle}>Create coupon</button>
            </form>
          </div>

          <div className="admin-panel">
            <h2>Coupons</h2>
            {coupons.map((c) => (
              <div className="admin-row" key={c.id}>
                <b>{c.code}</b>
                <span>
                  {c.type === "percent" ? `${c.value}%` : money(c.value)}
                </span>
                <small>{c.is_active ? "Active" : "Inactive"}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "banners" && (
        <div className="admin-two-col">
          <div className="admin-panel">
            <h2>Add banner</h2>
            <form
              className="admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => addBanner(e.currentTarget));
              }}
            >
              <label>
                Image URL
                <input
                  name="image_url"
                  type="url"
                  required
                  style={inputStyle}
                />
              </label>
              <label>
                Alt text
                <input name="alt" required style={inputStyle} />
              </label>
              <label>
                Link URL
                <input name="link_url" type="url" style={inputStyle} />
              </label>
              <label>
                Sort order
                <input
                  name="sort_order"
                  type="number"
                  defaultValue="0"
                  style={inputStyle}
                />
              </label>
              <button style={buttonStyle}>Add banner</button>
            </form>
          </div>

          <div className="admin-panel">
            <h2>Current banners</h2>
            {banners.map((b) => (
              <div className="admin-row" key={b.id}>
                <div>
                  <b>{b.alt}</b>
                  <small>{b.image_url}</small>
                </div>
                <span>{b.is_active ? "Active" : "Inactive"}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "settings" && (
        <div className="admin-two-col">
          <div className="admin-panel">
            <h2>Store settings (JSON)</h2>
            <p className="muted">
              Only use documented setting keys: payments, tax or store.
            </p>

            <form
              className="admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => saveSetting(e.currentTarget));
              }}
            >
              <label>
                Setting key
                <input
                  name="key"
                  required
                  placeholder="payments"
                  style={inputStyle}
                />
              </label>

              <label>
                JSON value
                <textarea
                  name="value"
                  required
                  rows={5}
                  defaultValue={'{"cod_enabled":false}'}
                  style={inputStyle}
                />
              </label>

              <label className="admin-check">
                <input type="checkbox" name="public" />
                Publicly readable
              </label>

              <button style={buttonStyle}>Save setting</button>
            </form>
          </div>

          <div className="admin-panel">
            <h2>Security reminder</h2>
            <p className="muted">
              Never place Supabase service-role keys, payment secrets or
              private API keys in frontend environment variables. Store
              secrets only in trusted server-side functions or provider
              dashboards.
            </p>
          </div>
        </div>
      )}

      {tab === "staff" && isSuperAdmin && (
        <div className="admin-two-col">
          <div className="admin-panel">
            <h2>Staff Management</h2>
            <p className="muted">
              Enter the email address of an existing registered user.
            </p>

            <form
              className="admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => manageStaff("grant"));
              }}
            >
              <label>
                Staff Email
                <input
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  required
                  placeholder="staff@example.com"
                  style={inputStyle}
                />
              </label>

              <label>
                Staff Role
                <select
                  value={staffRole}
                  onChange={(e) =>
                    setStaffRole(e.target.value as StaffRole)
                  }
                  style={inputStyle}
                >
                  <option value="store_manager">Store Manager</option>
                  <option value="product_manager">Product Manager</option>
                  <option value="order_manager">Order Manager</option>
                </select>
              </label>

              <button style={buttonStyle} disabled={busy}>
                Grant Staff Role
              </button>
            </form>
          </div>

          <div className="admin-panel">
            <h2>Revoke Staff Role</h2>
            <p className="muted">
              Enter the registered email and select the role to remove.
            </p>

            <form
              className="admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => manageStaff("revoke"));
              }}
            >
              <label>
                Staff Email
                <input
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  required
                  placeholder="staff@example.com"
                  style={inputStyle}
                />
              </label>

              <label>
                Staff Role
                <select
                  value={staffRole}
                  onChange={(e) =>
                    setStaffRole(e.target.value as StaffRole)
                  }
                  style={inputStyle}
                >
                  <option value="store_manager">Store Manager</option>
                  <option value="product_manager">Product Manager</option>
                  <option value="order_manager">Order Manager</option>
                </select>
              </label>

              <button style={buttonStyle} disabled={busy}>
                Revoke Staff Role
              </button>
            </form>
          </div>

          <div className="admin-panel">
            <h2>Assigned Staff Roles ({staff.length})</h2>

            {staff.map((s) => (
              <div className="admin-row" key={`${s.user_id}-${s.role}`}>
                <div>
                  <b>{s.role.replace(/_/g, " ")}</b>
                  <small>User ID: {s.user_id}</small>
                </div>
              </div>
            ))}

            {staff.length === 0 && (
              <p className="muted">No staff roles found.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
 
