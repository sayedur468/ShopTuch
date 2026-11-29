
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
        sku: editingProduct.sku.trim().toUpperCase(),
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
  <div className="admin-panel" style={{ gridColumn: "1 / -1" }}>
    <h2>Edit Product</h2>

    <form className="admin-form" onSubmit={saveProductEditor}>
      <label>
        Product Name
        <input
          required
          style={inputStyle}
          value={editingProduct.name}
          onChange={(e) =>
            setEditingProduct({
              ...editingProduct,
              name: e.target.value,
            })
          }
        />
      </label>

      <label>
        URL Slug
        <input
          required
          style={inputStyle}
          value={editingProduct.slug}
          onChange={(e) =>
            setEditingProduct({
              ...editingProduct,
              slug: e.target.value,
            })
          }
        />
      </label>

      <label>
        SKU
        <input
          required
          style={inputStyle}
          value={editingProduct.sku || ""}
          onChange={(e) =>
            setEditingProduct({
              ...editingProduct,
              sku: e.target.value,
            })
          }
        />
      </label>

      <label>
        Regular Price (USD)
        <input
          type="number"
          min="0.01"
          step="0.01"
          required
          style={inputStyle}
          value={editingProduct.regular_price}
          onChange={(e) =>
            setEditingProduct({
              ...editingProduct,
              regular_price: e.target.value,
            })
          }
        />
      </label>

      <label>
        Sale Price (USD)
        <input
          type="number"
          min="0"
          step="0.01"
          style={inputStyle}
          value={editingProduct.sale_price ?? ""}
          onChange={(e) =>
            setEditingProduct({
              ...editingProduct,
              sale_price: e.target.value,
            })
          }
        />
      </label>

      <label>
        Category
        <select
          style={inputStyle}
          value={editingProduct.category_id || ""}
          onChange={(e) =>
            setEditingProduct({
              ...editingProduct,
              category_id: e.target.value,
            })
          }
        >
          <option value="">Uncategorized</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Description
        <textarea
          rows={5}
          style={inputStyle}
          value={editingProduct.description || ""}
          onChange={(e) =>
            setEditingProduct({
              ...editingProduct,
              description: e.target.value,
            })
          }
        />
      </label>

      <label>
        Product Image URL
        <input
          type="url"
          style={inputStyle}
          value={editingProduct.image_url}
          onChange={(e) =>
            setEditingProduct({
              ...editingProduct,
              image_url: e.target.value,
            })
          }
        />
      </label>

      <button style={buttonStyle} disabled={busy}>
        Save Changes
      </button>

      <button
        type="button"
        style={{ ...buttonStyle, background: "#777" }}
        onClick={() => {
          setEditingProduct(null);
          setEditImageId(null);
        }}
      >
        Cancel
      </button>
    </form>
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
