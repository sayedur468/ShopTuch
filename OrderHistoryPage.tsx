
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../stores/authStore";

type Order = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  currency: string;
  grand_total: number;
  created_at: string;
};

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency.trim().toUpperCase(),
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export default function OrderHistoryPage() {
  const user = useAuthStore((s) => s.user);

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      setLoading(true);
      setError("");

      if (!supabase) {
        setError("Supabase সংযুক্ত করা হয়নি।");
        setLoading(false);
        return;
      }

      if (!user) {
        setError("অর্ডার দেখতে Login করুন।");
        setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("orders")
        .select(
          "id,order_number,status,payment_status,payment_method,currency,grand_total,created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(25);

      if (!active) return;

      if (fetchError) {
        setError(fetchError.message);
      } else {
        setOrders((data ?? []) as Order[]);
      }

      setLoading(false);
    }

    void loadOrders();

    return () => {
      active = false;
    };
  }, [user]);

  return (
    <section className="account-orders">
      <div className="account-section-heading">
        <h2>Order history</h2>
        <Link to="/shop">Continue shopping</Link>
      </div>

      {loading ? (
        <p className="muted">Loading orders…</p>
      ) : error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : orders.length === 0 ? (
        <div className="page-state">
          <p className="muted">You have not placed any orders yet.</p>
          <Link className="button button-dark" to="/shop">
            Start shopping
          </Link>
        </div>
      ) : (
        orders.map((order) => (
          <article className="order-history-row" key={order.id}>
            <div>
              <strong>{order.order_number}</strong>
              <p>
                {new Date(order.created_at).toLocaleDateString()} ·{" "}
                {order.payment_method.toUpperCase()}
              </p>
            </div>

            <div>
              <span className="order-status">{order.status}</span>
              <p>{order.payment_status}</p>
            </div>

            <strong>
              {money(Number(order.grand_total), order.currency)}
            </strong>
          </article>
        ))
      )}
    </section>
  );
}

