import { Link, useLocation } from "react-router-dom";
import { Home, Search, ShoppingBag, Heart, User } from "lucide-react";

const links = [
  { to: "/", label: "Home", Icon: Home },
  { to: "/shop", label: "Shop", Icon: Search },
  { to: "/cart", label: "Bag", Icon: ShoppingBag },
  { to: "/wishlist", label: "Wishlist", Icon: Heart },
  { to: "/account", label: "Account", Icon: User },
];
export default function MobileNav() {
  const location = useLocation();
  return <nav aria-label="Mobile navigation" className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t bg-white/95 py-2 text-neutral-700 backdrop-blur md:hidden">
    {links.map(({ to, label, Icon }) => <Link key={to} to={to} className={`flex flex-col items-center gap-1 text-[10px] ${location.pathname === to ? "text-black" : "text-neutral-500"}`}><Icon size={19} /><span>{label}</span></Link>)}
  </nav>;
}
