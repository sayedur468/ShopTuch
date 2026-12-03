
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useShopStore } from "../stores/shopStore";
import { useAuthStore } from "../stores/authStore";

type ShippingMethod = {
  id: string;
  name: string;
  fee: number;
  free_threshold: number | null;
  est_days_min: number | null;
  est_days_max: number | null;
};

type PlacedOrder = {
  order_id: string;
  order_number: string;
  grand_total: number;
  currency: string;
  tracking_token: string;
};

const money = (amount: number, currency = "USD") => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
};

export default function CheckoutPage() {
  const cart = useShopStore((s) => s.cart);
  const clearCart = useShopStore((s) => s.clearCart);
  const user = useAuthStore((s) => s.user);

  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [codEnabled, setCodEnabled] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  const [form, setForm] = useState({
    email: user?.email ?? "",
    fullName: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    countryCode: "US",
    coupon: "",
  });

  const [shippingId, setShippingId] = useState("");

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, line) => sum + Number(line.product.price) * line.quantity,
        0
      ),
    [cart]
  );

  useEffect(() => {
    if (!supabase) {
      setConfigError("Supabase is not configured.");
      setConfigLoading(false);
      return;
    }

    let active = true;

    async function loadCheckoutSettings() {
      setConfigLoading(true);
      setConfigError("");

      try {
        const [shippingResult, paymentResult] = await Promise.all([
          supabase!
            .from("shipping_methods")
            .select("id,name,fee,free_threshold,est_days_min,est_days_max")
            .eq("is_active", true),

          supabase!
            .from("store_settings")
            .select("value")
            .eq("key", "payments")
            .maybeSingle(),
        ]);

        if (shippingResult.error) throw shippingResult.error;
        if (paymentResult.error) throw paymentResult.error;

        if (!active) return;

        const shippingData = (shippingResult.data ?? []) as ShippingMethod[];

        setMethods(shippingData);
        setShippingId(shippingData[0]?.id ?? "");

        const paymentSettings = paymentResult.data?.value as
          | { cod_enabled?: boolean }
          | null;

        setCodEnabled(paymentSettings?.cod_enabled === true);

        if (!shippingData.length) {
          setConfigError("No active shipping method was found.");
        }
      } catch (err) {
        if (!active) return;

        setConfigError(
          err instanceof Error
            ? err.message
            : "Unable to load checkout settings."
        );
      } finally {
        if (active) setConfigLoading(false);
      }
    }

    void loadCheckoutSettings();

    return () => {
      active = false;
    };
  }, []);

  const selected = methods.find((method) => method.id === shippingId);

  const shipping =
    selected &&
    selected.free_threshold !== null &&
    subtotal >= Number(selected.free_threshold)
      ? 0
      : Number(selected?.fee ?? 0);

  const update = (key: keyof typeof form, value: string) => {
    setForm((old) => ({ ...old, [key]: value }));
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    if (loading) return;

    if (!cart.length) {
      setError("Your shopping bag is empty.");
      return;
    }

    if (configLoading) {
      setError("Checkout settings are still loading.");
      return;
    }

    if (configError) {
      setError(configError);
      return;
    }

    if (!codEnabled) {
      setError("Cash on Delivery is not enabled in Admin Settings.");
      return;
    }

    if (!shippingId || !selected) {
      setError("Please select an active shipping method.");
      return;
    }

    if (
      !form.fullName.trim() ||
      !form.phone.trim() ||
      !form.line1.trim() ||
      !form.city.trim()
    ) {
      setError("Please complete your name, phone, address and city.");
      return;
    }

    const countryCode = form.countryCode.trim().toUpperCase();

    if (!/^[A-Z]{2}$/.test(countryCode)) {
      setError("Country code must contain exactly two letters, e.g. US.");
      return;
    }

    if (!user && !form.email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (
      cart.some(
        (line) =>
          !Number.isInteger(line.quantity) ||
          line.quantity < 1 ||
          !line.product.sku
      )
    ) {
      setError("Some shopping bag item details are invalid.");
      return;
    }

    setLoading(true);

    try {
      const variantQuantities = new Map<string, number>();

      for (const line of cart) {
        let variantQuery = supabase
          .from("product_variants")
          .select("id")
          .eq("is_active", true);

        if (line.variantId) {
          variantQuery = variantQuery
            .eq("id", line.variantId)
            .eq("product_id", line.product.id);
        } else {
          variantQuery = variantQuery.eq(
            "sku",
            `${line.product.sku}-ONE`
          );
        }

        const { data: variant, error: variantError } =
          await variantQuery.maybeSingle();

        if (variantError) throw variantError;

        if (!variant) {
          throw new Error(
            `${line.product.name}: The selected product variant is unavailable. Please remove it and add it again.`
          );
        }

        variantQuantities.set(
          variant.id,
          (variantQuantities.get(variant.id) ?? 0) + line.quantity
        );
      }

      const items = Array.from(
        variantQuantities,
        ([variant_id, quantity]) => ({
          variant_id,
          quantity,
        })
      );

      const address = {
        full_name: form.fullName.trim(),
        phone: form.phone.trim(),
        line1: form.line1.trim(),
        line2: form.line2.trim() || null,
        city: form.city.trim(),
        state: form.state.trim() || null,
        postal_code: form.postalCode.trim() || null,
        country_code: countryCode,
      };

      const { data, error: orderError } = await supabase.rpc("place_order", {
        p_items: items,
        p_guest_email: user ? null : form.email.trim(),
        p_shipping_address: address,
        p_billing_address: address,
        p_shipping_method_id: shippingId,
        p_coupon_code: form.coupon.trim() || null,
        p_payment_method: "cod",
      });

      if (orderError) throw orderError;

      const result = Array.isArray(data) ? data[0] : data;

      if (
        !result ||
        !result.order_number ||
        result.grand_total === undefined
      ) {
        throw new Error("Unable to confirm whether the order was created.");
      }

      setPlaced(result as PlacedOrder);
      clearCart();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to place your order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (placed) {
    return (
      <section className="section page-state">
        <p className="eyebrow">ORDER RECEIVED</p>
        <h1>Thank you for your order.</h1>

        <p>
          Your order number is <strong>{placed.order_number}</strong>.
        </p>

        <p>
          Total:{" "}
          <strong>
            {money(Number(placed.grand_total), placed.currency)}
          </strong>{" "}
          · Cash on Delivery
        </p>

        {placed.tracking_token && (
          <>
            <p className="muted">
              Order tracking token: {placed.tracking_token}
            </p>
            <p className="muted">
              Keep your tracking token secure.
            </p>
          </>
        )}

        <Link className="button button-dark" to={user ? "/account" : "/shop"}>
          Continue
        </Link>
      </section>
    );
  }

  if (!cart.length) {
    return (
      <section className="page-state">
        <h1>Your bag is empty.</h1>
        <Link className="button button-dark" to="/shop">
          Shop collection
        </Link>
      </section>
    );
  }

  return (
    <section className="section checkout-page">
      <p className="eyebrow">SECURE CHECKOUT</p>
      <h1>Delivery details</h1>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={submit}>
          {!user && (
            <label>
              Email address
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
              />
            </label>
          )}

          <label>
            Full name
            <input
              required
              autoComplete="name"
              value={form.fullName}
              onChange={(e) => update("fullName", e.target.value)}
            />
          </label>

          <label>
            Phone number
            <input
              required
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
            />
          </label>

          <label>
            Address line 1
            <input
              required
              autoComplete="address-line1"
              value={form.line1}
              onChange={(e) => update("line1", e.target.value)}
            />
          </label>

          <label>
            Address line 2 (optional)
            <input
              autoComplete="address-line2"
              value={form.line2}
              onChange={(e) => update("line2", e.target.value)}
            />
          </label>

          <div className="checkout-fields">
            <label>
              City
              <input
                required
                autoComplete="address-level2"
                value={form.city}
                onChange={(e) => update("city", e.target.value)}
              />
            </label>

            <label>
              State / Province
              <input
                autoComplete="address-level1"
                value={form.state}
                onChange={(e) => update("state", e.target.value)}
              />
            </label>
          </div>

          <div className="checkout-fields">
            <label>
              Postal code
              <input
                autoComplete="postal-code"
                value={form.postalCode}
                onChange={(e) => update("postalCode", e.target.value)}
              />
            </label>

            <label>
              Country code
              <input
                required
                maxLength={2}
                placeholder="US"
                value={form.countryCode}
                onChange={(e) =>
                  update("countryCode", e.target.value.toUpperCase())
                }
              />
            </label>
          </div>

          <label>
            Shipping method
            <select
              required
              value={shippingId}
              onChange={(e) => setShippingId(e.target.value)}
              disabled={configLoading || !methods.length}
            >
              <option value="">Choose shipping</option>

              {methods.map((method) => (
                <option key={method.id} value={method.id}>
                  {method.name} — {money(Number(method.fee))}
                  {method.est_days_min
                    ? ` · ${method.est_days_min}-${method.est_days_max} days`
                    : ""}
                </option>
              ))}
            </select>
          </label>

          <label>
            Coupon code (optional)
            <input
              value={form.coupon}
              onChange={(e) => update("coupon", e.target.value)}
            />
          </label>

          <div className="payment-note">
            <strong>Payment method: Cash on Delivery</strong>
            <p>
              Card payment is not available until the secure Stripe
              integration is configured.
            </p>
          </div>

          {configLoading && (
            <p className="muted">Loading checkout settings...</p>
          )}

          {configError && (
            <p className="form-error" role="alert">
              {configError}
            </p>
          )}

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="button button-dark"
            type="submit"
            disabled={
              loading ||
              configLoading ||
              Boolean(configError) ||
              !codEnabled ||
              !methods.length
            }
          >
            {loading ? "Placing order…" : "Place order"}
          </button>

          {!codEnabled && !configLoading && !configError && (
            <p className="muted">
              COD is not enabled in Store Settings.
            </p>
          )}
        </form>

        <aside className="cart-summary">
          <h2>Order summary</h2>

          {cart.map((line) => (
            <div key={`${line.product.id}-${line.variantId ?? line.size}-${line.color}`}>
              <span>
                {line.product.name} × {line.quantity}
              </span>
              <b>{money(line.product.price * line.quantity)}</b>
            </div>
          ))}

          <div>
            <span>Subtotal</span>
            <b>{money(subtotal)}</b>
          </div>

          <div>
            <span>Shipping</span>
            <b>{money(shipping)}</b>
          </div>

          <div className="summary-total">
            <span>Estimated total*</span>
            <b>{money(subtotal + shipping)}</b>
          </div>

          <p className="muted">
            *Final total, stock, coupon and shipping charges are verified
            securely by the database.
          </p>

          <Link className="text-link" to="/cart">
            Return to bag
          </Link>
        </aside>
      </div>
    </section>
  );
}
