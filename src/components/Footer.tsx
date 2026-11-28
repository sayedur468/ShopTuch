export default function Footer() {
  return (
    
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <Link
          className="wordmark footer-mark"
          to="/"
          aria-label="ShopTuch home"
        >
          SHOPTUCH<span>®</span>
        </Link>

        <p>Considered style. Elevated everyday living.</p>
      </div>

      <nav className="footer-links" aria-label="Footer navigation">
        <Link to="/shop">Shop all</Link>
        <Link to="/wishlist">Wishlist</Link>
        <Link to="/account">My account</Link>
        <a href="mailto:hello@shoptuch.com">Contact</a>
      </nav>

      <small>
        © {new Date().getFullYear()} ShopTuch. All rights reserved.
      </small>
    </footer>
  );
}
 className="site-footer">
      <div className="container">
        <p>© {new Date().getFullYear()} ShopTuch. All rights reserved.</p>
      </div>
    </footer>
  );
}
