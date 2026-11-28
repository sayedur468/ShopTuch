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
export default function App() {
  const initialize = useAuthStore((s) => s.initialize);
  useEffect(() => initialize(), [initialize]);
  return <Routes><Route element={<StoreLayout/>}><Route index element={<HomePage/>}/><Route path="shop" element={<ShopPage/>}/><Route path="product/:slug" element={<ProductPage/>}/><Route path="cart" element={<CartPage/>}/><Route path="checkout" element={<CheckoutPage/>}/><Route path="wishlist" element={<WishlistPage/>}/><Route path="login" element={<LoginPage/>}/><Route element={<RequireAuth/>}><Route path="account" element={<AccountPage/>}/></Route><Route element={<RequireAuth admin/>}><Route path="admin" element={<AdminPage/>}/></Route><Route path="*" element={<NotFoundPage/>}/></Route></Routes>;
}
