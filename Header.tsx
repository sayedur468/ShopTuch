
import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { useAuthStore } from "../stores/authStore";
import { useShopStore } from "../stores/shopStore";

export default function Header() {
  const [open, setOpen] = useState(false);

  const user = useAuthStore((s) => s.user);

  const cartCount = useShopStore((s) =>
    s.cart.reduce((total, line) => total + line.quantity, 0)
  );

  const wishCount = useShopStore((s) => s.wishlist.length);

  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <>
      <div className="announcement">
        Complimentary shipping on qualifying orders · Discover the ShopTuch edit
      </div>

      <header className="site-header">
        <button
          type="button"
          className="icon-button mobile-menu"
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
          aria-controls="primary-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>

        <Link className="wordmark" to="/" onClick={close}>
          SHOPTUCH<span>®</span>
        </Link>

        <nav
          id="primary-navigation"
          className={open ? "main-nav is-open" : "main-nav"}
          aria-label="Main navigation"
        >
          <NavLink
            to="/shop?category=Men%27s%20Fashion"
            onClick={close}
          >
            Men
          </NavLink>

          <NavLink
            to="/shop?category=Women%27s%20Fashion"
            onClick={close}
          >
            Women
          </NavLink>

          <NavLink
            to="/shop?category=Baby%20Fashion"
            onClick={close}
          >
            Baby
          </NavLink>

          <NavLink to="/shop" onClick={close}>
            All Collections
          </NavLink>
        </nav>

        <div className="header-actions">
          <Link
            className="icon-button desktop-search"
            to="/shop"
            aria-label="Browse products"
          >
            <Search aria-hidden="true" />
          </Link>

          <Link
            className="icon-button header-wishlist"
            to="/wishlist"
            aria-label={`Wishlist${wishCount > 0 ? `, ${wishCount} items` : ""}`}
          >
            <Heart aria-hidden="true" />
            {wishCount > 0 && <small>{wishCount}</small>}
          </Link>

          <Link
            className="icon-button"
            to={user ? "/account" : "/login"}
            aria-label={user ? "My account" : "Sign in"}
          >
            <UserRound aria-hidden="true" />
          </Link>

          <Link
            className="icon-button cart-header-icon"
            to="/cart"
            aria-label={`Shopping bag${cartCount > 0 ? `, ${cartCount} items` : ""}`}
          >
            <ShoppingBag aria-hidden="true" />
            {cartCount > 0 && <small>{cartCount}</small>}
          </Link>
        </div>
      </header>
    </>
  );
}

