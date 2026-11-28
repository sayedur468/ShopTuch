
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

const ADMIN_ROLES = [
  "super_admin",
  "store_manager",
  "product_manager",
  "order_manager",
];

export default function RequireAuth({
  admin = false,
}: {
  admin?: boolean;
}) {
  const {
    user,
    roles,
    loading,
    initialized,
    rolesLoaded,
  } = useAuthStore();

  const location = useLocation();

  if (loading || !initialized || (user && !rolesLoaded)) {
    return <div className="page-state">Loading your account…</div>;
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (admin && !roles.some((role) => ADMIN_ROLES.includes(role))) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

