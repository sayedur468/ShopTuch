
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import OrderHistoryPage from "./OrderHistoryPage";

export default function AccountPage() {
  const { user, profile, roles, signOut } = useAuthStore();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const isStaff = roles.some((role) =>
    ["super_admin", "store_manager", "product_manager", "order_manager"].includes(
      role
    )
  );

  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);
    setError("");

    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Sign out করা যায়নি।"
      );
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <section className="section account-page">
      <p className="eyebrow">YOUR SHOPTUCH</p>

      <h1>My account</h1>

      <div className="account-profile">
        <p>
          <strong>Account name</strong>
        </p>
        <p>{profile?.full_name || "Welcome back"}</p>

        <p>
          <strong>Email address</strong>
        </p>
        <p>{user?.email || "Email unavailable"}</p>
      </div>

      {isStaff && (
        <div className="account-staff">
          <p>
            <strong>Store access:</strong> {roles.join(", ")}
          </p>

          <Link className="text-link" to="/admin">
            Open Admin Dashboard ↗
          </Link>
        </div>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <button
        className="button button-dark"
        type="button"
        onClick={() => void handleSignOut()}
        disabled={signingOut}
      >
        {signingOut ? "Signing out…" : "Sign out"}
      </button>

      <OrderHistoryPage />
    </section>
  );
}

