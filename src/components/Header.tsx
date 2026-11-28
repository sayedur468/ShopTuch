import { Link } from "react-router-dom";

export default function Header() {
  return (
    <header className="site-header">
      <div className="container">
        <Link to="/" className="logo">
          ShopTuch
        </Link>

        <nav>
          <Link to="/">Home</Link>
          <Link to="/shop">Shop</Link>
          <Link to="/account">Account</Link>
          <Link to="/cart">Cart</Link>
        </nav>
      </div>
    </header>
  );
}
