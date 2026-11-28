
import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { useAuthStore } from "./stores/authStore";
import StoreLayout from "./layouts/StoreLayout";
import RequireAuth from "./components/RequireAuth";
import HomePage from "./pages/HomePage";
import ShopPage from "./pages/ShopPage";
import ProductPage from "./pages/ProductPage";
import CartPage from "./pages/CartPage";
import WishlistPage from "./pages/WishlistPage";
import LoginPage from "./pages/LoginPage";
import AccountPage from "./pages/AccountPage";
import CheckoutPage from "./pages/CheckoutPage";
import NotFoundPage from "./pages/NotFoundPage";
import AdminPage from "./pages/AdminPage";
import InfoPage from "./pages/InfoPage";

export default function App() {
  const initialize = useAuthStore((s) => s.initialize);

  useEffect(() => initialize(), [initialize]);

  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<HomePage />} />
        <Route path="shop" element={<ShopPage />} />
        <Route path="product/:slug" element={<ProductPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="wishlist" element={<WishlistPage />} />
        <Route path="login" element={<LoginPage />} />

        <Route path="about" element={<InfoPage />} />
        <Route path="contact" element={<InfoPage />} />
        <Route path="faq" element={<InfoPage />} />
        <Route path="size-guide" element={<InfoPage />} />
        <Route path="track-order" element={<InfoPage />} />
        <Route path="shipping" element={<InfoPage />} />
        <Route path="returns" element={<InfoPage />} />
        <Route path="exchange" element={<InfoPage />} />
        <Route path="privacy" element={<InfoPage />} />
        <Route path="terms" element={<InfoPage />} />
        <Route path="payment" element={<InfoPage />} />

        <Route element={<RequireAuth />}>
          <Route path="account" element={<AccountPage />} />
        </Route>

        <Route element={<RequireAuth admin />}>
          <Route path="admin" element={<AdminPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
