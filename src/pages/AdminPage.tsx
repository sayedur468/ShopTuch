
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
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

type ProductStatus = "draft" | "active" | "archived";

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

type ProductImageRow = {
  id: string;
  product_id: string;
  url: string;
  alt: string | null;
  sort_order: number;
  media_type: "image" | "video";
  storage_path: string | null;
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

type ProductDraft = {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  regular_price: string;
  sale_price: string;
  cost_per_item: string;
  category_id: string;
  vendor: string;
  product_type: string;
  tags: string[];
  seo_title: string;
  seo_description: string;
  status: ProductStatus;
  image_url: string;
  barcode: string;
  track_quantity: boolean;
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

const emptyProduct: ProductDraft = {
  name: "",
  slug: "",
  sku: "",
  description: "",
  regular_price: "",
  sale_price: "",
  cost_per_item: "",
  category_id: "",
  vendor: "",
  product_type: "",
  tags: [],
  seo_title: "",
  seo_description: "",
  status: "draft",
  image_url: "",
  barcode: "",
  track_quantity: true,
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

  const [products, setProducts] = useState<ProductRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [staff, setStaff] = useState<StaffRow[]>([]);

  const [editingProduct, setEditingProduct] =
    useState<ProductDraft | null>(null);

  const [productImages, setProductImages] =
    useState<ProductImageRow[]>([]);
  const [editImageId, setEditImageId] =
    useState<string | null>(null);
  const [newImageUrl, setNewImageUrl] = useState("");

  const [productVariants, setProductVariants] =
    useState<ProductVariantRow[]>([]);

  const [newVariant, setNewVariant] = useState({
    sku: "",
    size: "",
    color: "",
    price_override: "",
    quantity: "0",
  });

  const [editingVariantId, setEditingVariantId] =
    useState<string | null>(null);

  const [editingVariant, setEditingVariant] = useState({
    sku: "",
    size: "",
    color: "",
    price_override: "",
  });

  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] =
    useState<StaffRole>("store_manager");

  const [newProduct, setNewProduct] =
    useState<ProductDraft>({ ...emptyProduct });

  const [newProductImages, setNewProductImages] =
    useState<string[]>([]);

  const [newProductImageInput, setNewProductImageInput] =
    useState("");

  const [newProductVariants, setNewProductVariants] =
    useState<
      {
        sku: string;
        size: string;
        color: string;
        price: string;
        quantity: string;
      }[]
    >([]);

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

    const tasks: PromiseLike<unknown>[] = [];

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
            setProducts((r.data ?? []) as ProductRow[]);
          })
      );

      tasks.push(
        supabase
          .from("categories")
          .select("id,name,slug,is_active")
          .order("sort_order")
          .then((r) => {
            if (r.error) throw r.error;
            setCategories((r.data ?? []) as CategoryRow[]);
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
            setCoupons((r.data ?? []) as CouponRow[]);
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
            setOrders((r.data ?? []) as OrderRow[]);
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
            setBanners((r.data ?? []) as BannerRow[]);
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
            setStaff((r.data ?? []) as StaffRow[]);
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
  // ==========================================
  // PRODUCT CREATE
  // ==========================================

  const updateNewProduct = (
    field: keyof ProductDraft,
    value: string | boolean
  ) => {
    setNewProduct((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const addNewProductImage = () => {
    const url = newProductImageInput.trim();

    if (!url) return;

    setNewProductImages((current) =>
      current.includes(url) ? current : [...current, url]
    );

    setNewProductImageInput("");
  };

  const removeNewProductImage = (index: number) => {
    setNewProductImages((current) =>
      current.filter((_, imageIndex) => imageIndex !== index)
    );
  };

  const moveNewProductImage = (index: number, direction: -1 | 1) => {
    setNewProductImages((current) => {
      const next = [...current];
      const target = index + direction;

      if (target < 0 || target >= next.length) return current;

      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const addNewProductVariant = () => {
    setNewProductVariants((current) => [
      ...current,
      {
        size: "",
        color: "",
        sku: "",
        price: "",
        quantity: "0",
      },
    ]);
  };

  const updateNewProductVariant = (
    index: number,
    field: string,
    value: string
  ) => {
    setNewProductVariants((current) =>
      current.map((variant, variantIndex) =>
        variantIndex === index
          ? { ...variant, [field]: value }
          : variant
      )
    );
  };

  const removeNewProductVariant = (index: number) => {
    setNewProductVariants((current) =>
      current.filter((_, variantIndex) => variantIndex !== index)
    );
  };

  const createProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!newProduct.name.trim()) {
      setError("Product name is required.");
      return;
    }

    const regularPrice = Number(newProduct.regular_price);
    const salePrice = newProduct.sale_price
      ? Number(newProduct.sale_price)
      : null;

    if (!Number.isFinite(regularPrice) || regularPrice < 0) {
      setError("Please enter a valid regular price.");
      return;
    }

    if (
      salePrice !== null &&
      (!Number.isFinite(salePrice) || salePrice < 0)
    ) {
      setError("Please enter a valid sale price.");
      return;
    }

    if (salePrice !== null && salePrice > regularPrice) {
      setError("Sale price cannot be higher than regular price.");
      return;
    }

    await run(async () => {
      const slug =
        newProduct.slug.trim() ||
        newProduct.name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

      const productPayload = {
        name: newProduct.name.trim(),
        slug,
        sku: newProduct.sku.trim() || null,
        description: newProduct.description || "",
        regular_price: regularPrice,
        sale_price: salePrice,
        category_id: newProduct.category_id || null,
        vendor: newProduct.vendor.trim() || null,
        product_type: newProduct.product_type.trim() || null,
        tags: newProduct.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        seo_title: newProduct.seo_title.trim() || null,
        seo_description: newProduct.seo_description.trim() || null,
        status: newProduct.status,
        is_active: newProduct.status === "active",
      };

      const { data: product, error: productError } = await supabase
        .from("products")
        .insert(productPayload)
        .select("*")
        .single();

      if (productError) throw productError;

      // Save product images
      if (newProductImages.length > 0) {
        const imagePayload = newProductImages.map((url, index) => ({
          product_id: product.id,
          url,
          alt: product.name,
          sort_order: index,
          media_type: "image",
        }));

        const { error: imageError } = await supabase
          .from("product_images")
          .insert(imagePayload);

        if (imageError) throw imageError;
      }

      // Save variants and their inventory
      if (newProductVariants.length > 0) {
        for (const variant of newProductVariants) {
          const { data: savedVariant, error: variantError } = await supabase
            .from("product_variants")
            .insert({
              product_id: product.id,
              sku: variant.sku?.trim() || null,
              size: variant.size?.trim() || null,
              color: variant.color?.trim() || null,
              price_override: variant.price
                ? Number(variant.price)
                : null,
              is_active: true,
            })
            .select("id")
            .single();

          if (variantError) throw variantError;

          const quantity = Math.max(
            0,
            Number.parseInt(variant.quantity || "0", 10) || 0
          );

          const { error: inventoryError } = await supabase
            .from("inventory")
            .upsert(
              {
                variant_id: savedVariant.id,
                quantity,
              },
              { onConflict: "variant_id" }
            );

          if (inventoryError) throw inventoryError;
        }
      }

      setNewProduct({
        ...emptyProduct,
      });
      setNewProductImages([]);
      setNewProductImageInput("");
      setNewProductVariants([]);

      setMessage("Product created successfully.");
      await load();
    });
  };

  // ==========================================
  // PRODUCT STATUS
  // ==========================================

  const toggleProduct = async (product: ProductRow) => {
    await run(async () => {
      const nextStatus = product.is_active ? "draft" : "active";

      const { error: updateError } = await supabase
        .from("products")
        .update({
          is_active: !product.is_active,
          status: nextStatus,
        })
        .eq("id", product.id);

      if (updateError) throw updateError;

      setMessage(
        nextStatus === "active"
          ? "Product published."
          : "Product moved to draft."
      );

      await load();
    });
  };

  // ==========================================
  // OPEN PRODUCT EDITOR
  // ==========================================

  const openProductEditor = async (product: ProductRow) => {
    await run(async () => {
      const { data: fullProduct, error: productError } = await supabase
        .from("products")
        .select(
          "id,name,slug,sku,description,regular_price,sale_price,category_id,vendor,product_type,tags,seo_title,seo_description,status"
        )
        .eq("id", product.id)
        .single();

      if (productError) throw productError;

      const { data: images, error: imageError } = await supabase
        .from("product_images")
        .select("*")
        .eq("product_id", product.id)
        .order("sort_order", { ascending: true });

      if (imageError) throw imageError;

      const { data: variants, error: variantError } = await supabase
        .from("product_variants")
        .select("*,inventory(quantity)")
        .eq("product_id", product.id)
        .order("created_at", { ascending: true });

      if (variantError) throw variantError;

      setEditingProduct({
        ...emptyProduct,
        ...fullProduct,
        regular_price: String(fullProduct.regular_price ?? ""),
        sale_price: String(fullProduct.sale_price ?? ""),
        tags: Array.isArray(fullProduct.tags)
          ? fullProduct.tags.join(", ")
          : fullProduct.tags || "",
        status: fullProduct.status || (product.is_active ? "active" : "draft"),
        image_url: "",
        barcode: "",
        cost_per_item: "",
        track_quantity: true,
      });

      setProductImages(images || []);

      setProductVariants(
        (variants || []).map((variant: any) => ({
          ...variant,
          quantity:
            variant.inventory?.[0]?.quantity ??
            variant.inventory?.quantity ??
            0,
        }))
      );
    });
  };

  // ==========================================
  // SAVE PRODUCT EDITS
  // ==========================================

  const saveProductEditor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!editingProduct) return;

    if (!editingProduct.name.trim()) {
      setError("Product name is required.");
      return;
    }

    const regularPrice = Number(editingProduct.regular_price);
    const salePrice = editingProduct.sale_price
      ? Number(editingProduct.sale_price)
      : null;

    if (!Number.isFinite(regularPrice) || regularPrice < 0) {
      setError("Please enter a valid regular price.");
      return;
    }

    if (
      salePrice !== null &&
      (!Number.isFinite(salePrice) || salePrice < 0)
    ) {
      setError("Please enter a valid sale price.");
      return;
    }

    if (salePrice !== null && salePrice > regularPrice) {
      setError("Sale price cannot be higher than regular price.");
      return;
    }

    await run(async () => {
      const { error: updateError } = await supabase
        .from("products")
        .update({
          name: editingProduct.name.trim(),
          slug: editingProduct.slug.trim(),
          sku: editingProduct.sku.trim() || null,
          description: editingProduct.description || "",
          regular_price: regularPrice,
          sale_price: salePrice,
          category_id: editingProduct.category_id || null,
          vendor: editingProduct.vendor.trim() || null,
          product_type: editingProduct.product_type.trim() || null,
          tags: editingProduct.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          seo_title: editingProduct.seo_title.trim() || null,
          seo_description: editingProduct.seo_description.trim() || null,
          status: editingProduct.status,
          is_active: editingProduct.status === "active",
        })
        .eq("id", editingProduct.id);

      if (updateError) throw updateError;

      setMessage("Product updated successfully.");
      await load();
    });
  };

  // ==========================================
  // PRODUCT IMAGE MANAGEMENT
  // ==========================================

  const addProductImage = async (url: string) => {
    if (!editingProduct?.id || !url.trim()) return;

    await run(async () => {
      const nextOrder = productImages.length;

      const { data, error: imageError } = await supabase
        .from("product_images")
        .insert({
          product_id: editingProduct.id,
          url: url.trim(),
          alt: editingProduct.name,
          sort_order: nextOrder,
          media_type: "image",
        })
        .select("*")
        .single();

      if (imageError) throw imageError;

      setProductImages((current) => [...current, data]);
      setMessage("Image added successfully.");
    });
  };

  const deleteProductImage = async (imageId: string) => {
    await run(async () => {
      const { error: deleteError } = await supabase
        .from("product_images")
        .delete()
        .eq("id", imageId);

      if (deleteError) throw deleteError;

      setProductImages((current) =>
        current.filter((image) => image.id !== imageId)
      );

      setMessage("Image deleted.");
    });
  };

  const moveProductImage = async (
    imageId: string,
    direction: -1 | 1
  ) => {
    const currentIndex = productImages.findIndex(
      (image) => image.id === imageId
    );

    const targetIndex = currentIndex + direction;

    if (
      currentIndex < 0 ||
      targetIndex < 0 ||
      targetIndex >= productImages.length
    ) {
      return;
    }

    const reordered = [...productImages];

    [reordered[currentIndex], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[currentIndex],
    ];

    setProductImages(reordered);

    await run(async () => {
      for (let index = 0; index < reordered.length; index++) {
        const { error: orderError } = await supabase
          .from("product_images")
          .update({ sort_order: index })
          .eq("id", reordered[index].id);

        if (orderError) throw orderError;
      }

      setMessage("Image order updated.");
    });
  };

  // ==========================================
  // PRODUCT VARIANT MANAGEMENT
  // ==========================================

  const addProductVariant = async () => {
    if (!editingProduct?.id) return;

    await run(async () => {
      const { data: variant, error: variantError } = await supabase
        .from("product_variants")
        .insert({
          product_id: editingProduct.id,
          sku: null,
          size: "One Size",
          color: "Default",
          price_override: null,
          is_active: true,
        })
        .select("*")
        .single();

      if (variantError) throw variantError;

      const { error: inventoryError } = await supabase
        .from("inventory")
        .upsert(
          {
            variant_id: variant.id,
            quantity: 0,
          },
          { onConflict: "variant_id" }
        );

      if (inventoryError) throw inventoryError;

      setProductVariants((current) => [
        ...current,
        { ...variant, quantity: 0 },
      ]);

      setMessage("Variant added.");
    });
  };

  const updateVariantStock = async (
    variantId: string,
    quantity: number
  ) => {
    const safeQuantity = Math.max(0, Number(quantity) || 0);

    await run(async () => {
      const { error: inventoryError } = await supabase
        .from("inventory")
        .upsert(
          {
            variant_id: variantId,
            quantity: safeQuantity,
          },
          { onConflict: "variant_id" }
        );

      if (inventoryError) throw inventoryError;

      setProductVariants((current) =>
        current.map((variant) =>
          variant.id === variantId
            ? { ...variant, quantity: safeQuantity }
            : variant
        )
      );

      setMessage("Inventory updated.");
    });
  };

  const toggleVariantStatus = async (
    variantId: string,
    isActive: boolean
  ) => {
    await run(async () => {
      const { error: updateError } = await supabase
        .from("product_variants")
        .update({ is_active: !isActive })
        .eq("id", variantId);

      if (updateError) throw updateError;

      setProductVariants((current) =>
        current.map((variant) =>
          variant.id === variantId
            ? { ...variant, is_active: !isActive }
            : variant
        )
      );

      setMessage("Variant status updated.");
    });
  };

  const startEditingVariant = (variant: ProductVariantRow) => {
    setEditingVariantId(variant.id);
    setEditingVariant({
      sku: variant.sku || "",
      size: variant.size || "",
      color: variant.color || "",
      price_override:
        variant.price_override === null
          ? ""
          : String(variant.price_override),
    });
  };

  const saveVariantEdit = async (variantId: string) => {
    await run(async () => {
      const { error: updateError } = await supabase
        .from("product_variants")
        .update({
          sku: editingVariant.sku.trim() || null,
          size: editingVariant.size.trim() || null,
          color: editingVariant.color.trim() || null,
          price_override: editingVariant.price_override
            ? Number(editingVariant.price_override)
            : null,
        })
        .eq("id", variantId);

      if (updateError) throw updateError;

      setProductVariants((current) =>
        current.map((variant) =>
          variant.id === variantId
            ? {
                ...variant,
                sku: editingVariant.sku.trim() || null,
                size: editingVariant.size.trim() || null,
                color: editingVariant.color.trim() || null,
                price_override: editingVariant.price_override
                  ? Number(editingVariant.price_override)
                  : null,
              }
            : variant
        )
      );

      setEditingVariantId(null);
      setMessage("Variant updated.");
    });
  };

  // ==========================================
  // ORDER MANAGEMENT
  // ==========================================

  const updateOrder = async (
    orderId: string,
    status: string
  ) => {
    await run(async () => {
      const { error: updateError } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", orderId);

      if (updateError) throw updateError;

      setMessage("Order status updated.");
      await load();
    });
  };

  // ==========================================
  // CATEGORY MANAGEMENT
  // ==========================================

  const addCategory = async (
    name: string,
    slug: string,
    description = ""
  ) => {
    if (!name.trim()) {
      setError("Category name is required.");
      return;
    }

    await run(async () => {
      const finalSlug =
        slug.trim() ||
        name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

      const { error: insertError } = await supabase
        .from("categories")
        .insert({
          name: name.trim(),
          slug: finalSlug,
          description,
        });

      if (insertError) throw insertError;

      setMessage("Category added.");
      await load();
    });
  };

  // ==========================================
  // COUPON MANAGEMENT
  // ==========================================

  const addCoupon = async (
    code: string,
    discountType: string,
    discountValue: number
  ) => {
    if (!code.trim()) {
      setError("Coupon code is required.");
      return;
    }

    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      setError("Enter a valid coupon discount.");
      return;
    }

    await run(async () => {
      const { error: insertError } = await supabase
        .from("coupons")
        .insert({
          code: code.trim().toUpperCase(),
          discount_type: discountType,
          discount_value: discountValue,
          is_active: true,
        });

      if (insertError) throw insertError;

      setMessage("Coupon created.");
      await load();
    });
  };

  // ==========================================
  // BANNER MANAGEMENT
  // ==========================================

  const addBanner = async (
    title: string,
    imageUrl: string,
    linkUrl = ""
  ) => {
    if (!imageUrl.trim()) {
      setError("Banner image URL is required.");
      return;
    }

    await run(async () => {
      const { error: insertError } = await supabase
        .from("banners")
        .insert({
          title: title.trim() || null,
          image_url: imageUrl.trim(),
          link_url: linkUrl.trim() || null,
          is_active: true,
        });

      if (insertError) throw insertError;

      setMessage("Banner added.");
      await load();
    });
  };

  // ==========================================
  // SETTINGS MANAGEMENT
  // ==========================================

  const saveSetting = async (
    key: string,
    value: string
  ) => {
    await run(async () => {
      const { error: settingError } = await supabase
        .from("store_settings")
        .upsert(
          {
            key,
            value,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );

      if (settingError) throw settingError;

      setMessage("Setting saved.");
    });
  };

  // ==========================================
  // STAFF MANAGEMENT
  // ==========================================

  const manageStaff = async (
    email: string,
    role: StaffRole
  ) => {
    if (!email.trim()) {
      setError("Staff email is required.");
      return;
    }

    await run(async () => {
      const { error: staffError } = await supabase
        .from("staff")
        .upsert(
          {
            email: email.trim().toLowerCase(),
            role,
          },
          { onConflict: "email" }
        );

      if (staffError) throw staffError;

      setMessage("Staff access updated.");
      await load();
    });
  };
  // ==========================================
  // ADMIN DASHBOARD UI
  // ==========================================

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f6f7f9",
        color: "#172033",
        padding: "20px",
      }}
    >
      <div
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
        }}
      >
        {/* HEADER */}
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: "28px" }}>
              ShopTuch Admin
            </h1>
            <p style={{ margin: "6px 0 0", color: "#64748b" }}>
              Manage your store, products and orders
            </p>
          </div>

          <Link
            to="/"
            style={{
              ...buttonStyle,
              textDecoration: "none",
              background: "#fff",
              color: "#172033",
              border: "1px solid #dbe1e8",
            }}
          >
            View Store
          </Link>
        </header>

        {/* NOTIFICATIONS */}
        {message && (
          <div
            style={{
              padding: "12px 16px",
              marginBottom: "16px",
              background: "#ecfdf5",
              color: "#047857",
              borderRadius: "10px",
            }}
          >
            {message}
          </div>
        )}

        {error && (
          <div
            style={{
              padding: "12px 16px",
              marginBottom: "16px",
              background: "#fef2f2",
              color: "#b91c1c",
              borderRadius: "10px",
            }}
          >
            {error}
          </div>
        )}

        {!isSupabaseConfigured && (
          <div
            style={{
              padding: "14px",
              marginBottom: "18px",
              background: "#fff7ed",
              color: "#9a3412",
              borderRadius: "10px",
            }}
          >
            Supabase is not configured. Connect your Supabase project first.
          </div>
        )}

        {/* NAVIGATION */}
        <nav
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "24px",
          }}
        >
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              style={{
                ...buttonStyle,
                background: tab === item.id ? "#172033" : "#fff",
                color: tab === item.id ? "#fff" : "#334155",
                border:
                  tab === item.id
                    ? "1px solid #172033"
                    : "1px solid #dbe1e8",
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* OVERVIEW */}
        {tab === "overview" && (
          <section>
            <h2 style={{ marginTop: 0 }}>Store Overview</h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "16px",
              }}
            >
              {[
                {
                  label: "Total Products",
                  value: products.length,
                },
                {
                  label: "Active Products",
                  value: products.filter((p) => p.is_active).length,
                },
                {
                  label: "Total Orders",
                  value: orders.length,
                },
                {
                  label: "Categories",
                  value: categories.length,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "14px",
                    padding: "22px",
                  }}
                >
                  <p style={{ margin: 0, color: "#64748b" }}>
                    {item.label}
                  </p>
                  <h2 style={{ margin: "10px 0 0", fontSize: "30px" }}>
                    {item.value}
                  </h2>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PRODUCTS */}
        {tab === "products" && (
          <section>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                marginBottom: "20px",
              }}
            >
              <div>
                <h2 style={{ margin: 0 }}>Products</h2>
                <p style={{ color: "#64748b", margin: "6px 0 0" }}>
                  Create and manage your store products
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setNewProduct({ ...emptyProduct });
                  setNewProductImages([]);
                  setNewProductVariants([]);
                }}
                style={buttonStyle}
              >
                + Add Product
              </button>
            </div>

            {/* CREATE PRODUCT FORM */}
            {!editingProduct && (
              <form
                onSubmit={createProduct}
                style={{
                  background: "#fff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "14px",
                  padding: "20px",
                  marginBottom: "24px",
                }}
              >
                <h3 style={{ marginTop: 0 }}>Product Information</h3>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(240px, 1fr))",
                    gap: "16px",
                  }}
                >
                  <label>
                    <span>Product Name *</span>
                    <input
                      required
                      value={newProduct.name}
                      onChange={(e) =>
                        updateNewProduct("name", e.target.value)
                      }
                      placeholder="Example: Premium Cotton T-Shirt"
                      style={inputStyle}
                    />
                  </label>

                  <label>
                    <span>URL Slug</span>
                    <input
                      value={newProduct.slug}
                      onChange={(e) =>
                        updateNewProduct("slug", e.target.value)
                      }
                      placeholder="premium-cotton-t-shirt"
                      style={inputStyle}
                    />
                  </label>

                  <label>
                    <span>SKU</span>
                    <input
                      value={newProduct.sku}
                      onChange={(e) =>
                        updateNewProduct("sku", e.target.value)
                      }
                      placeholder="ST-TSHIRT-001"
                      style={inputStyle}
                    />
                  </label>

                  <label>
                    <span>Vendor / Brand</span>
                    <input
                      value={newProduct.vendor}
                      onChange={(e) =>
                        updateNewProduct("vendor", e.target.value)
                      }
                      placeholder="ShopTuch"
                      style={inputStyle}
                    />
                  </label>

                  <label>
                    <span>Product Type</span>
                    <input
                      value={newProduct.product_type}
                      onChange={(e) =>
                        updateNewProduct("product_type", e.target.value)
                      }
                      placeholder="T-Shirt, Dress, Shoes..."
                      style={inputStyle}
                    />
                  </label>

                  <label>
                    <span>Category</span>
                    <select
                      value={newProduct.category_id}
                      onChange={(e) =>
                        updateNewProduct("category_id", e.target.value)
                      }
                      style={inputStyle}
                    >
                      <option value="">Select category</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span>Regular Price *</span>
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={newProduct.regular_price}
                      onChange={(e) =>
                        updateNewProduct("regular_price", e.target.value)
                      }
                      placeholder="100"
                      style={inputStyle}
                    />
                  </label>

                  <label>
                    <span>Sale Price</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={newProduct.sale_price}
                      onChange={(e) =>
                        updateNewProduct("sale_price", e.target.value)
                      }
                      placeholder="80"
                      style={inputStyle}
                    />
                  </label>

                  <label>
                    <span>Publishing Status</span>
                    <select
                      value={newProduct.status}
                      onChange={(e) =>
                        updateNewProduct("status", e.target.value)
                      }
                      style={inputStyle}
                    >
                      <option value="draft">Draft</option>
                      <option value="active">Active</option>
                      <option value="archived">Archived</option>
                    </select>
                  </label>
                </div>

                <label style={{ display: "block", marginTop: "16px" }}>
                  <span>Description</span>
                  <textarea
                    rows={5}
                    value={newProduct.description}
                    onChange={(e) =>
                      updateNewProduct("description", e.target.value)
                    }
                    placeholder="Write detailed product description..."
                    style={{
                      ...inputStyle,
                      width: "100%",
                      resize: "vertical",
                    }}
                  />
                </label>

                <label style={{ display: "block", marginTop: "16px" }}>
                  <span>Product Tags (comma separated)</span>
                  <input
                    value={newProduct.tags}
                    onChange={(e) =>
                      updateNewProduct("tags", e.target.value)
                    }
                    placeholder="men, cotton, casual, summer"
                    style={inputStyle}
                  />
                </label>

                {/* SEO */}
                <div
                  style={{
                    marginTop: "24px",
                    padding: "16px",
                    background: "#f8fafc",
                    borderRadius: "12px",
                  }}
                >
                  <h3 style={{ marginTop: 0 }}>Search Engine Listing (SEO)</h3>

                  <label style={{ display: "block", marginBottom: "14px" }}>
                    <span>SEO Title</span>
                    <input
                      value={newProduct.seo_title}
                      onChange={(e) =>
                        updateNewProduct("seo_title", e.target.value)
                      }
                      placeholder="SEO title"
                      style={inputStyle}
                    />
                  </label>

                  <label style={{ display: "block" }}>
                    <span>SEO Meta Description</span>
                    <textarea
                      rows={3}
                      value={newProduct.seo_description}
                      onChange={(e) =>
                        updateNewProduct("seo_description", e.target.value)
                      }
                      placeholder="Write a search engine description..."
                      style={{
                        ...inputStyle,
                        width: "100%",
                      }}
                    />
                  </label>
                </div>

                {/* PRODUCT IMAGES */}
                <div style={{ marginTop: "24px" }}>
                  <h3>Product Media</h3>
                  <p style={{ color: "#64748b" }}>
                    Add multiple product image URLs. The first image will be
                    the primary image.
                  </p>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    <input
                      value={newProductImageInput}
                      onChange={(e) =>
                        setNewProductImageInput(e.target.value)
                      }
                      placeholder="Paste image URL"
                      style={{ ...inputStyle, flex: 1, minWidth: "180px" }}
                    />

                    <button
                      type="button"
                      onClick={addNewProductImage}
                      style={buttonStyle}
                    >
                      Add Image
                    </button>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fill, minmax(120px, 1fr))",
                      gap: "12px",
                      marginTop: "16px",
                    }}
                  >
                    {newProductImages.map((url, index) => (
                      <div
                        key={`${url}-${index}`}
                        style={{
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          padding: "8px",
                        }}
                      >
                        <img
                          src={url}
                          alt={`Product image ${index + 1}`}
                          style={{
                            width: "100%",
                            height: "110px",
                            objectFit: "cover",
                            borderRadius: "6px",
                          }}
                        />

                        <small>
                          {index === 0 ? "Primary Image" : `Image ${index + 1}`}
                        </small>

                        <div
                          style={{
                            display: "flex",
                            gap: "4px",
                            marginTop: "8px",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => moveNewProductImage(index, -1)}
                            style={buttonStyle}
                          >
                            ←
                          </button>

                          <button
                            type="button"
                            onClick={() => moveNewProductImage(index, 1)}
                            style={buttonStyle}
                          >
                            →
                          </button>

                          <button
                            type="button"
                            onClick={() => removeNewProductImage(index)}
                            style={{
                              ...buttonStyle,
                              background: "#fee2e2",
                              color: "#991b1b",
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* VARIANTS */}
                <div style={{ marginTop: "24px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <h3>Variants & Inventory</h3>

                    <button
                      type="button"
                      onClick={addNewProductVariant}
                      style={buttonStyle}
                    >
                      + Add Variant
                    </button>
                  </div>

                  {newProductVariants.map((variant, index) => (
                    <div
                      key={index}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(130px, 1fr))",
                        gap: "10px",
                        padding: "14px",
                        marginTop: "12px",
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px",
                      }}
                    >
                      <input
                        value={variant.size}
                        onChange={(e) =>
                          updateNewProductVariant(
                            index,
                            "size",
                            e.target.value
                          )
                        }
                        placeholder="Size (S, M, L)"
                        style={inputStyle}
                      />

                      <input
                        value={variant.color}
                        onChange={(e) =>
                          updateNewProductVariant(
                            index,
                            "color",
                            e.target.value
                          )
                        }
                        placeholder="Color"
                        style={inputStyle}
                      />

                      <input
                        value={variant.sku}
                        onChange={(e) =>
                          updateNewProductVariant(
                            index,
                            "sku",
                            e.target.value
                          )
                        }
                        placeholder="Variant SKU"
                        style={inputStyle}
                      />

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={variant.price}
                        onChange={(e) =>
                          updateNewProductVariant(
                            index,
                            "price",
                            e.target.value
                          )
                        }
                        placeholder="Price override"
                        style={inputStyle}
                      />

                      <input
                        type="number"
                        min="0"
                        value={variant.quantity}
                        onChange={(e) =>
                          updateNewProductVariant(
                            index,
                            "quantity",
                            e.target.value
                          )
                        }
                        placeholder="Stock quantity"
                        style={inputStyle}
                      />

                      <button
                        type="button"
                        onClick={() => removeNewProductVariant(index)}
                        style={{
                          ...buttonStyle,
                          background: "#fee2e2",
                          color: "#991b1b",
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px",
                    flexWrap: "wrap",
                    marginTop: "28px",
                  }}
                >
                  <button
                    type="submit"
                    disabled={busy}
                    style={{
                      ...buttonStyle,
                      opacity: busy ? 0.6 : 1,
                    }}
                  >
                    {busy
                      ? "Saving..."
                      : newProduct.status === "active"
                        ? "Save & Publish Product"
                        : "Save Product"}
                  </button>
                </div>
              </form>
            )}

            {/* PRODUCT LIST */}
            <div
              style={{
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "20px",
              }}
            >
              <h3 style={{ marginTop: 0 }}>Product Catalogue</h3>

              {products.length === 0 ? (
                <p style={{ color: "#64748b" }}>
                  No products found. Add your first product above.
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      minWidth: "650px",
                    }}
                  >
                    <thead>
                      <tr style={{ textAlign: "left" }}>
                        <th style={{ padding: "12px" }}>Product</th>
                        <th style={{ padding: "12px" }}>SKU</th>
                        <th style={{ padding: "12px" }}>Price</th>
                        <th style={{ padding: "12px" }}>Status</th>
                        <th style={{ padding: "12px" }}>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {products.map((product) => (
                        <tr
                          key={product.id}
                          style={{
                            borderTop: "1px solid #e2e8f0",
                          }}
                        >
                          <td style={{ padding: "12px" }}>
                            <strong>{product.name}</strong>
                            <div
                              style={{
                                fontSize: "12px",
                                color: "#64748b",
                              }}
                            >
                              /{product.slug}
                            </div>
                          </td>

                          <td style={{ padding: "12px" }}>
                            {product.sku || "—"}
                          </td>

                          <td style={{ padding: "12px" }}>
                            {money(product.sale_price ?? product.regular_price)}
                            {product.sale_price !== null && (
                              <del
                                style={{
                                  display: "block",
                                  color: "#94a3b8",
                                  fontSize: "12px",
                                }}
                              >
                                {money(product.regular_price)}
                              </del>
                            )}
                          </td>

                          <td style={{ padding: "12px" }}>
                            <span
                              style={{
                                padding: "5px 9px",
                                borderRadius: "20px",
                                background: product.is_active
                                  ? "#dcfce7"
                                  : "#f1f5f9",
                                color: product.is_active
                                  ? "#166534"
                                  : "#475569",
                                fontSize: "12px",
                              }}
                            >
                              {product.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td style={{ padding: "12px" }}>
                            <div
                              style={{
                                display: "flex",
                                gap: "6px",
                                flexWrap: "wrap",
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => openProductEditor(product)}
                                style={buttonStyle}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => toggleProduct(product)}
                                style={{
                                  ...buttonStyle,
                                  background: product.is_active
                                    ? "#fee2e2"
                                    : "#dcfce7",
                                  color: product.is_active
                                    ? "#991b1b"
                                    : "#166534",
                                }}
                              >
                                {product.is_active ? "Deactivate" : "Publish"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* PRODUCT EDITOR */}
        {tab === "products" && editingProduct && (
          <section
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "20px",
              marginTop: "24px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div>
                <h2 style={{ margin: 0 }}>Edit Product</h2>
                <p style={{ color: "#64748b" }}>
                  Update product information, media and variants
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                style={{
                  ...buttonStyle,
                  background: "#f1f5f9",
                  color: "#334155",
                }}
              >
                Close Editor
              </button>
            </div>

            <form onSubmit={saveProductEditor}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "14px",
                  marginTop: "20px",
                }}
              >
                <label>
                  Product Name
                  <input
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        name: e.target.value,
                      })
                    }
                    style={inputStyle}
                  />
                </label>

                <label>
                  URL Slug
                  <input
                    value={editingProduct.slug}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        slug: e.target.value,
                      })
                    }
                    style={inputStyle}
                  />
                </label>

                <label>
                  SKU
                  <input
                    value={editingProduct.sku}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        sku: e.target.value,
                      })
                    }
                    style={inputStyle}
                  />
                </label>

                <label>
                  Vendor / Brand
                  <input
                    value={editingProduct.vendor}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        vendor: e.target.value,
                      })
                    }
                    style={inputStyle}
                  />
                </label>

                <label>
                  Product Type
                  <input
                    value={editingProduct.product_type}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        product_type: e.target.value,
                      })
                    }
                    style={inputStyle}
                  />
                </label>

                <label>
                  Category
                  <select
                    value={editingProduct.category_id}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category_id: e.target.value,
                      })
                    }
                    style={inputStyle}
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Regular Price
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingProduct.regular_price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        regular_price: e.target.value,
                      })
                    }
                    style={inputStyle}
                  />
                </label>

                <label>
                  Sale Price
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingProduct.sale_price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        sale_price: e.target.value,
                      })
                    }
                    style={inputStyle}
                  />
                </label>

                <label>
                  Status
                  <select
                    value={editingProduct.status}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        status: e.target.value as ProductStatus,
                      })
                    }
                    style={inputStyle}
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
              </div>

              <label style={{ display: "block", marginTop: "16px" }}>
                Description
                <textarea
                  rows={5}
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      description: e.target.value,
                    })
                  }
                  style={{
                    ...inputStyle,
                    width: "100%",
                  }}
                />
              </label>

              <label style={{ display: "block", marginTop: "16px" }}>
                Tags
                <input
                  value={editingProduct.tags}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      tags: e.target.value,
                    })
                  }
                  placeholder="men, cotton, casual"
                  style={inputStyle}
                />
              </label>

              <h3 style={{ marginTop: "24px" }}>SEO Settings</h3>

              <label style={{ display: "block" }}>
                SEO Title
                <input
                  value={editingProduct.seo_title}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      seo_title: e.target.value,
                    })
                  }
                  style={inputStyle}
                />
              </label>

              <label style={{ display: "block", marginTop: "12px" }}>
                SEO Description
                <textarea
                  rows={3}
                  value={editingProduct.seo_description}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      seo_description: e.target.value,
                    })
                  }
                  style={{
                    ...inputStyle,
                    width: "100%",
                  }}
                />
              </label>

              <button
                type="submit"
                disabled={busy}
                style={{
                  ...buttonStyle,
                  marginTop: "18px",
                  opacity: busy ? 0.6 : 1,
                }}
              >
                {busy ? "Saving..." : "Save Product Changes"}
              </button>
            </form>

            {/* PRODUCT GALLERY */}
            <div
              style={{
                borderTop: "1px solid #e2e8f0",
                marginTop: "28px",
                paddingTop: "20px",
              }}
            >
              <h3>Product Gallery</h3>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                }}
              >
                <input
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Paste image URL"
                  style={{ ...inputStyle, flex: 1, minWidth: "180px" }}
                />

                <button
                  type="button"
                  onClick={async () => {
                    await addProductImage(newImageUrl);
                    setNewImageUrl("");
                  }}
                  style={buttonStyle}
                >
                  Add Image
                </button>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fill, minmax(130px, 1fr))",
                  gap: "12px",
                  marginTop: "16px",
                }}
              >
                {productImages.map((image, index) => (
                  <div
                    key={image.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "8px",
                    }}
                  >
                    {image.media_type === "video" ? (
                      <video
                        src={image.url}
                        controls
                        style={{
                          width: "100%",
                          height: "110px",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <img
                        src={image.url}
                        alt={image.alt || editingProduct.name}
                        style={{
                          width: "100%",
                          height: "110px",
                          objectFit: "cover",
                          borderRadius: "6px",
                        }}
                      />
                    )}

                    <small>
                      {index === 0 ? "Primary Image" : `Image ${index + 1}`}
                    </small>

                    <div
                      style={{
                        display: "flex",
                        gap: "5px",
                        marginTop: "8px",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => moveProductImage(image.id, -1)}
                        style={buttonStyle}
                      >
                        ←
                      </button>

                      <button
                        type="button"
                        onClick={() => moveProductImage(image.id, 1)}
                        style={buttonStyle}
                      >
                        →
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteProductImage(image.id)}
                        style={{
                          ...buttonStyle,
                          background: "#fee2e2",
                          color: "#991b1b",
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* VARIANT EDITOR */}
            <div
              style={{
                borderTop: "1px solid #e2e8f0",
                marginTop: "28px",
                paddingTop: "20px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <h3>Variants & Inventory</h3>

                <button
                  type="button"
                  onClick={addProductVariant}
                  style={buttonStyle}
                >
                  + Add Variant
                </button>
              </div>

              {productVariants.length === 0 && (
                <p style={{ color: "#64748b" }}>
                  No variants found. Add a variant to manage stock.
                </p>
              )}

              {productVariants.map((variant) => (
                <div
                  key={variant.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "14px",
                    marginTop: "12px",
                  }}
                >
                  {editingVariantId === variant.id ? (
                    <>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(130px, 1fr))",
                          gap: "10px",
                        }}
                      >
                        <input
                          value={editingVariant.sku}
                          onChange={(e) =>
                            setEditingVariant({
                              ...editingVariant,
                              sku: e.target.value,
                            })
                          }
                          placeholder="SKU"
                          style={inputStyle}
                        />

                        <input
                          value={editingVariant.size}
                          onChange={(e) =>
                            setEditingVariant({
                              ...editingVariant,
                              size: e.target.value,
                            })
                          }
                          placeholder="Size"
                          style={inputStyle}
                        />

                        <input
                          value={editingVariant.color}
                          onChange={(e) =>
                            setEditingVariant({
                              ...editingVariant,
                              color: e.target.value,
                            })
                          }
                          placeholder="Color"
                          style={inputStyle}
                        />

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editingVariant.price_override}
                          onChange={(e) =>
                            setEditingVariant({
                              ...editingVariant,
                              price_override: e.target.value,
                            })
                          }
                          placeholder="Price override"
                          style={inputStyle}
                        />
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          marginTop: "10px",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => saveVariantEdit(variant.id)}
                          style={buttonStyle}
                        >
                          Save Variant
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingVariantId(null)}
                          style={{
                            ...buttonStyle,
                            background: "#f1f5f9",
                            color: "#334155",
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: "10px",
                        }}
                      >
                        <div>
                          <strong>
                            {variant.size || "One Size"} /{" "}
                            {variant.color || "Default"}
                          </strong>
                          <div
                            style={{
                              color: "#64748b",
                              fontSize: "13px",
                              marginTop: "4px",
                            }}
                          >
                            SKU: {variant.sku || "—"} · Price:{" "}
                            {variant.price_override !== null
                              ? money(variant.price_override)
                              : "Product price"}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => startEditingVariant(variant)}
                          style={buttonStyle}
                        >
                          Edit
                        </button>
                      </div>
                    </>
                  )}

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      flexWrap: "wrap",
                      marginTop: "14px",
                    }}
                  >
                    <label>
                      Stock Quantity
                      <input
                        type="number"
                        min="0"
                        value={variant.quantity ?? 0}
                        onChange={(e) => {
                          const value = Number(e.target.value);

                          setProductVariants((current) =>
                            current.map((item) =>
                              item.id === variant.id
                                ? { ...item, quantity: value }
                                : item
                            )
                          );
                        }}
                        onBlur={(e) =>
                          updateVariantStock(
                            variant.id,
                            Number(e.target.value)
                          )
                        }
                        style={{
                          ...inputStyle,
                          width: "120px",
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        toggleVariantStatus(
                          variant.id,
                          variant.is_active
                        )
                      }
                      style={{
                        ...buttonStyle,
                        background: variant.is_active
                          ? "#fee2e2"
                          : "#dcfce7",
                        color: variant.is_active ? "#991b1b" : "#166534",
                      }}
                    >
                      {variant.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ORDERS */}
        {tab === "orders" && (
          <section
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "20px",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Orders</h2>

            {orders.length === 0 ? (
              <p>No orders found.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    minWidth: "650px",
                    borderCollapse: "collapse",
                  }}
                >
                  <thead>
                    <tr style={{ textAlign: "left" }}>
                      <th style={{ padding: "12px" }}>Order</th>
                      <th style={{ padding: "12px" }}>Customer</th>
                      <th style={{ padding: "12px" }}>Total</th>
                      <th style={{ padding: "12px" }}>Status</th>
                      <th style={{ padding: "12px" }}>Update</th>
                    </tr>
                  </thead>

                  <tbody>
                    {orders.map((order: any) => (
                      <tr
                        key={order.id}
                        style={{ borderTop: "1px solid #e2e8f0" }}
                      >
                        <td style={{ padding: "12px" }}>
                          {order.order_number || order.id}
                        </td>
                        <td style={{ padding: "12px" }}>
                          {order.customer_name ||
                            order.email ||
                            "Customer"}
                        </td>
                        <td style={{ padding: "12px" }}>
                          {money(order.total_amount ?? order.total ?? 0)}
                        </td>
                        <td style={{ padding: "12px" }}>
                          {order.status}
                        </td>
                        <td style={{ padding: "12px" }}>
                          <select
                            value={order.status}
                            onChange={(e) =>
                              updateOrder(order.id, e.target.value)
                            }
                            style={inputStyle}
                          >
                            {[
                              "pending",
                              "confirmed",
                              "processing",
                              "shipped",
                              "delivered",
                              "cancelled",
                              "refunded",
                            ].map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* CATEGORIES */}
        {tab === "categories" && (
          <section
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "20px",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Categories</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const data = new FormData(form);

                addCategory(
                  String(data.get("name") || ""),
                  String(data.get("slug") || ""),
                  String(data.get("description") || "")
                );

                form.reset();
              }}
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "10px",
                marginBottom: "20px",
              }}
            >
              <input
                name="name"
                required
                placeholder="Category name"
                style={inputStyle}
              />
              <input
                name="slug"
                placeholder="Category slug"
                style={inputStyle}
              />
              <input
                name="description"
                placeholder="Description"
                style={inputStyle}
              />
              <button type="submit" style={buttonStyle}>
                Add Category
              </button>
            </form>

            {categories.map((category) => (
              <div
                key={category.id}
                style={{
                  padding: "14px 0",
                  borderTop: "1px solid #e2e8f0",
                }}
              >
                <strong>{category.name}</strong>
                <div style={{ color: "#64748b", fontSize: "13px" }}>
                  {category.slug}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* COUPONS */}
        {tab === "coupons" && (
          <section
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "20px",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Coupons</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const data = new FormData(form);

                addCoupon(
                  String(data.get("code") || ""),
                  String(data.get("discount_type") || "percentage"),
                  Number(data.get("discount_value") || 0)
                );

                form.reset();
              }}
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(160px, 1fr))",
                gap: "10px",
                marginBottom: "20px",
              }}
            >
              <input
                name="code"
                required
                placeholder="Coupon code"
                style={inputStyle}
              />

              <select
                name="discount_type"
                style={inputStyle}
              >
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed Amount</option>
              </select>

              <input
                name="discount_value"
                required
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Discount value"
                style={inputStyle}
              />

              <button type="submit" style={buttonStyle}>
                Create Coupon
              </button>
            </form>

            {coupons.map((coupon: any) => (
              <div
                key={coupon.id}
                style={{
                  padding: "14px 0",
                  borderTop: "1px solid #e2e8f0",
                }}
              >
                <strong>{coupon.code}</strong>
                <span style={{ color: "#64748b", marginLeft: "10px" }}>
                  {coupon.discount_value} {coupon.discount_type}
                </span>
              </div>
            ))}
          </section>
        )}

        {/* BANNERS */}
        {tab === "banners" && (
          <section
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "20px",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Banners</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const data = new FormData(form);

                addBanner(
                  String(data.get("title") || ""),
                  String(data.get("image_url") || ""),
                  String(data.get("link_url") || "")
                );

                form.reset();
              }}
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "10px",
                marginBottom: "20px",
              }}
            >
              <input
                name="title"
                placeholder="Banner title"
                style={inputStyle}
              />
              <input
                name="image_url"
                required
                placeholder="Banner image URL"
                style={inputStyle}
              />
              <input
                name="link_url"
                placeholder="Banner link URL"
                style={inputStyle}
              />
              <button type="submit" style={buttonStyle}>
                Add Banner
              </button>
            </form>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fill, minmax(220px, 1fr))",
                gap: "14px",
              }}
            >
              {banners.map((banner: any) => (
                <div
                  key={banner.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "10px",
                  }}
                >
                  <img
                    src={banner.image_url}
                    alt={banner.title || "Store banner"}
                    style={{
                      width: "100%",
                      height: "130px",
                      objectFit: "cover",
                      borderRadius: "6px",
                    }}
                  />
                  <strong>{banner.title || "Untitled Banner"}</strong>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SETTINGS */}
        {tab === "settings" && (
          <section
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "20px",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Store Settings</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const data = new FormData(form);

                saveSetting(
                  String(data.get("key") || ""),
                  String(data.get("value") || "")
                );

                form.reset();
              }}
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "10px",
              }}
            >
              <input
                name="key"
                required
                placeholder="Setting key"
                style={inputStyle}
              />
              <input
                name="value"
                required
                placeholder="Setting value"
                style={inputStyle}
              />
              <button type="submit" style={buttonStyle}>
                Save Setting
              </button>
            </form>
          </section>
        )}

        {/* STAFF */}
        {tab === "staff" && (
          <section
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "20px",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Staff Management</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                manageStaff(staffEmail, staffRole);
              }}
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "10px",
                marginBottom: "20px",
              }}
            >
              <input
                type="email"
                required
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="Staff email"
                style={inputStyle}
              />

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

              <button type="submit" style={buttonStyle}>
                Save Staff Access
              </button>
            </form>

            {staff.map((member: any) => (
              <div
                key={member.id}
                style={{
                  padding: "14px 0",
                  borderTop: "1px solid #e2e8f0",
                }}
              >
                <strong>{member.email}</strong>
                <div style={{ color: "#64748b", fontSize: "13px" }}>
                  {member.role}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* FOOTER */}
        <footer
          style={{
            textAlign: "center",
            color: "#94a3b8",
            fontSize: "13px",
            padding: "30px 10px",
          }}
        >
          ShopTuch Admin Dashboard
        </footer>
      </div>
    </div>
  );
}
