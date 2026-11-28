
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-benefits">
        <div>
          <span>01</span>
          <h4>Considered selection</h4>
          <p>Pieces chosen with intention</p>
        </div>
        <div>
          <span>02</span>
          <h4>Secure shopping</h4>
          <p>A considered checkout experience</p>
        </div>
        <div>
          <span>03</span>
          <h4>Here to help</h4>
          <p>Support when you need it</p>
        </div>
      </div>

      <div className="footer-main">
        <div className="footer-brand">
          <Link className="wordmark footer-mark" to="/">
            SHOPTUCH<span>®</span>
          </Link>
          <p>Considered style. Elevated everyday living.</p>
          <a href="mailto:hello@shoptuch.com">
            hello@shoptuch.com
          </a>
        </div>

        <div className="footer-column">
          <h4>SHOP</h4>
          <Link to="/shop">Shop All</Link>
          <Link to="/shop?category=men">Men</Link>
          <Link to="/shop?category=women">Women</Link>
          <Link to="/shop?category=baby">Baby</Link>
          <Link to="/wishlist">Wishlist</Link>
        </div>

        <div className="footer-column">
          <h4>CLIENT CARE</h4>
          <Link to="/contact">Contact Us</Link>
          <Link to="/faq">FAQs</Link>
          <Link to="/shipping">Shipping & Delivery</Link>
          <Link to="/returns">Returns & Refunds</Link>
          <Link to="/track-order">Track Order</Link>
        </div>

        <div className="footer-column">
          <h4>ABOUT SHOPTUCH</h4>
          <Link to="/about">Our Story</Link>
          <Link to="/account">My Account</Link>
          <Link to="/size-guide">Size Guide</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms & Conditions</Link>
        </div>
      </div>

      <div className="footer-bottom">
        <small>
          © {new Date().getFullYear()} ShopTuch. All rights reserved.
        </small>
        <span>Designed for everyday elegance.</span>
      </div>
    </footer>
  );
}
